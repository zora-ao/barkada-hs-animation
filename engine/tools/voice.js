// Narration with word-level timing: free Microsoft Edge voices (default), or ElevenLabs (voice.engine = 'elevenlabs', costs credits).
// Writes audio/vo.wav and timeline.json { totalDuration, fps, totalFrames, beats, words, captions }.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const clean = (s) => String(s).replace(/\[[^\]]*\]/g, ' ').replace(/[—–]/g, ', ').replace(/\s+/g, ' ').trim();
const bare = (s) => s.toLowerCase().replace(/[^a-z0-9À-ɏ']/g, '');

function probe(file) {
  return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }));
}

async function speak(text, voice, rate, pitch, dir) {
  for (let attempt = 1; ; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
      const r = await tts.toFile(dir, text, { rate, pitch });
      const meta = JSON.parse(fs.readFileSync(r.metadataFilePath, 'utf8')).Metadata || [];
      const bounds = meta.filter((m) => m.Type === 'WordBoundary').map((m) => ({ text: m.Data.text.Text, start: m.Data.Offset / 1e7, end: (m.Data.Offset + m.Data.Duration) / 1e7 }));
      return { mp3: r.audioFilePath, bounds };
    } catch (e) {
      if (attempt >= 3) throw new Error(`Edge TTS failed after 3 tries: ${e.message || e}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    } finally { tts.close(); }
  }
}

// ElevenLabs: voice { engine: 'elevenlabs', voiceId, model, language, settings }. Every take is cached in audio/eleven,
// so re-running the voice step costs nothing unless the words or settings change.
async function speakEleven(text, v, cacheDir) {
  const body = { text, model_id: v.model || 'eleven_multilingual_v2', voice_settings: v.settings || { stability: 0.4, similarity_boost: 0.75, style: 0.35, speed: 1.05 } };
  if (v.language) body.language_code = v.language;
  const key = crypto.createHash('sha1').update(v.voiceId + JSON.stringify(body)).digest('hex').slice(0, 12);
  const mp3 = path.join(cacheDir, key + '.mp3'), json = path.join(cacheDir, key + '.json');
  if (!fs.existsSync(json)) {
    const env = path.join(__dirname, '..', '.env'), apiKey = process.env.ELEVENLABS_API_KEY || (fs.existsSync(env) && (fs.readFileSync(env, 'utf8').match(/^ELEVENLABS_API_KEY=["']?([^"'\r\n]+)/m) || [])[1]);
    if (!apiKey) throw new Error('ELEVENLABS_API_KEY is missing from engine/.env');
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voiceId}/with-timestamps?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': apiKey.trim(), 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const d = await r.json(); fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(mp3, Buffer.from(d.audio_base64, 'base64')); fs.writeFileSync(json, JSON.stringify(d.alignment)); console.log(`  ElevenLabs: ${text.length} characters used`);
  }
  const a = JSON.parse(fs.readFileSync(json, 'utf8')), words = []; let w = null, tag = false;
  a.characters.forEach((c, i) => {
    if (c === '[') tag = true;
    if (!tag && /\S/.test(c)) { if (!w) words.push(w = { text: '', start: a.character_start_times_seconds[i] }); w.text += c; w.end = a.character_end_times_seconds[i]; } else w = null;
    if (c === ']') tag = false;
  });
  return { mp3, words, dur: Math.min(probe(mp3), words.at(-1).end + 0.12) };
}

// Make a take snappier without paying for a new one: pauses longer than maxPause are shortened, then tempo speeds it up (pitch stays).
function tighten(p, maxPause, tempo, out) {
  if (!maxPause && (!tempo || tempo === 1)) return p;
  const run = (af) => require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', p.mp3, '-af', af, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const peak = +(run('volumedetect').match(/max_volume: (-?[\d.]+)/) || [0, -3])[1], cuts = [], mp = maxPause || 9;
  for (const m of (run(`silencedetect=n=${peak - 24}dB:d=${Math.min(.12, mp)}`) + `silence_end: ${p.dur + 9} |`).matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) { const a = Math.max(0, +m[1]), b = Math.min(p.dur, +m[2]); if (a < .06) cuts.push([0, Math.max(0, b - .05)]); else if (b - a > mp) cuts.push([a + mp * .6, b - mp * .4]); }
  const gone = cuts.filter(([a, b]) => b > a), at = (t) => (t - gone.reduce((n, [a, b]) => n + Math.max(0, Math.min(t, b) - a), 0)) / (tempo || 1), keep = gone.length ? `aselect='not(${gone.map(([a, b]) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`).join('+')})',asetpts=N/SR/TB,` : '';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-t', String(p.dur), '-i', p.mp3, '-af', `asetnsamples=64,${keep}atempo=${tempo || 1}`, '-ar', '48000', '-ac', '1', out]);
  return { mp3: out, words: p.words.map((w) => ({ ...w, start: at(w.start), end: Math.max(at(w.end), at(w.start) + .06) })), dur: Math.min(at(p.dur), probe(out)) };
}

// Give each spoken word back its punctuation from the script text.
function attachPunctuation(bounds, text) {
  const tokens = text.split(' ');
  let ti = 0;
  return bounds.map((b) => {
    const target = bare(b.text);
    for (let k = ti; k < Math.min(tokens.length, ti + 4); k++) {
      if (bare(tokens[k]) === target || bare(tokens[k]).startsWith(target)) { ti = k + 1; return { ...b, word: tokens[k] }; }
    }
    return { ...b, word: b.text };
  });
}

function groupCaptions(words) {
  const caps = [];
  for (let i = 0; i < words.length;) {
    const a = words[i], b = words[i + 1];
    const pair = b && !/[.!?,:;]$/.test(a.word) && a.beat === b.beat && a.word.length + b.word.length <= 13;
    if (pair) { caps.push({ t0: a.start, t1: b.end, text: `${a.word} ${b.word}` }); i += 2; }
    else { caps.push({ t0: a.start, t1: a.end, text: a.word }); i += 1; }
  }
  for (let i = 0; i < caps.length - 1; i++) if (caps[i + 1].t0 - caps[i].t1 < 0.24) caps[i].t1 = caps[i + 1].t0;
  return caps.map((c) => ({ ...c, text: c.text.replace(/[,;:]$/, '') }));
}

async function makeVoice(storyDir, story) {
  const v = story.voice || {};
  const voice = v.name || 'en-US-ChristopherNeural', rate = v.rate || '+6%', pitch = v.pitch || '+0Hz';
  const gap = v.gapSec ?? 0.2, lead = 0.2, tail = v.tailSec ?? 1.0, fps = story.format?.fps || 30;
  const audioDir = path.join(storyDir, 'audio'); fs.mkdirSync(audioDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-vo-'));
  const parts = [];
  for (const [i, beat] of story.beats.entries()) {
    const text = clean(beat.narration || '');
    if (!text) throw new Error(`Beat ${beat.beat_id || i + 1} has no narration.`);
    if (v.engine === 'elevenlabs') { // beat.say = how to pronounce it, narration = what the captions show
      const p = tighten(await speakEleven(Object.entries(v.pronounce || {}).reduce((x, [from, to]) => x.replace(new RegExp(`(?<![\\w'])${from}(?![\\w'])`, 'gi'), to), beat.say || text), v, path.join(audioDir, 'eleven')), beat.maxPause ?? v.maxPause, beat.tempo ?? v.tempo, path.join(tmp, `t${i}.wav`)), shown = text.split(' ');
      parts.push({ id: beat.beat_id || `B${i + 1}`, mp3: p.mp3, gain: beat.gainDb || 0, dur: Math.min(p.dur, beat.maxSec || 1e9), words: p.words.map((w, k) => ({ ...w, word: shown.length === p.words.length ? shown[k] : w.text })) });
      console.log(`  voice ${parts.at(-1).id}: ${p.dur.toFixed(2)}s, ${p.words.length} words`); continue;
    }
    const dir = path.join(tmp, String(i)); fs.mkdirSync(dir);
    const { mp3, bounds } = await speak(text, voice, beat.rate || rate, pitch, dir);
    const dur = probe(mp3);
    parts.push({ id: beat.beat_id || `B${i + 1}`, mp3, dur, words: attachPunctuation(bounds, text) });
    console.log(`  voice ${parts.at(-1).id}: ${dur.toFixed(2)}s, ${bounds.length} words`);
  }
  // Join beats with short silences into one mono 48 kHz wav.
  const inputs = [], filters = [`anullsrc=r=48000:cl=mono,atrim=0:${lead}[s0]`], refs = ['[s0]'];
  const beats = [], words = [];
  let t = lead;
  parts.forEach((p, i) => {
    inputs.push('-i', p.mp3);
    filters.push(`[${i}:a]atrim=0:${p.dur}${p.gain ? `,volume=${p.gain}dB` : ''},aresample=48000,aformat=channel_layouts=mono[b${i}]`); refs.push(`[b${i}]`);
    beats.push({ id: p.id, start: +t.toFixed(3), end: +(t + p.dur).toFixed(3), dur: +p.dur.toFixed(3) });
    for (const w of p.words) words.push({ word: w.word, start: +(t + w.start).toFixed(3), end: +(t + w.end).toFixed(3), beat: p.id });
    t += p.dur;
    if (i < parts.length - 1) { const g = story.beats[i].gapAfter ?? gap; filters.push(`anullsrc=r=48000:cl=mono,atrim=0:${g}[g${i}]`); refs.push(`[g${i}]`); t += g; }
  });
  filters.push(`anullsrc=r=48000:cl=mono,atrim=0:${tail}[tail]`); refs.push('[tail]');
  filters.push(`${refs.join('')}concat=n=${refs.length}:v=0:a=1[vo]`);
  const voWav = path.join(audioDir, 'vo.wav');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filters.join(';'), '-map', '[vo]', '-ar', '48000', '-ac', '1', voWav]);
  fs.rmSync(tmp, { recursive: true, force: true });
  if (v.engine === 'elevenlabs') { // its timestamps count the pause before a word as part of the word: move the start to the real sound
    const log = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', voWav, '-af', 'silencedetect=n=-30dB:d=0.12', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const ends = [...log.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => [+m[1] - +m[2], +m[1]]);
    for (const w of words) for (const [a, b] of ends) if (b > w.start && b < w.end - 0.06 && a < w.start + 0.12) w.start = +b.toFixed(3);
  }
  const totalDuration = probe(voWav);
  const timeline = { voice: v.engine === 'elevenlabs' ? `elevenlabs:${v.voiceId}` : voice, totalDuration: +totalDuration.toFixed(3), fps, totalFrames: Math.round(totalDuration * fps), beats, words, captions: groupCaptions(words.filter((w) => !story.beats.some((b, i) => b.noCaption && w.beat === (b.beat_id || `B${i + 1}`)))) }; // noCaption: the scene shows this line as a big title
  fs.writeFileSync(path.join(storyDir, 'timeline.json'), JSON.stringify(timeline, null, 2));
  return timeline;
}

async function listVoices(filter = /^(fil-PH|en-(US|PH|GB|AU))/) {
  const tts = new MsEdgeTTS();
  try { return (await tts.getVoices()).filter((v) => filter.test(v.Locale)).map((v) => `${v.ShortName} (${v.Gender})`); } finally { tts.close(); }
}

module.exports = { makeVoice, listVoices, probe };

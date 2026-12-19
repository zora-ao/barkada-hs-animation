// Free procedural sound: comedy SFX, a simple music bed, and the final mix.
// Everything is deterministic (no Math.random), so re-renders sound identical.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SR = 48000;
const noise = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

// Each SFX returns a Float32Array of mono samples at gain ~1.0.
const SFX = {
  whoosh(len = 0.32) { const n = Math.floor(SR * len), b = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const t = i / SR, u = t / len; const env = Math.sin(Math.PI * u) ** 2; lp += (noise(i) - lp) * (0.05 + 0.25 * u); b[i] = (lp * 1.6 + Math.sin(2 * Math.PI * (180 + 900 * u) * t) * 0.15) * env; } return b; },
  pop() { const n = Math.floor(SR * 0.12), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; b[i] = Math.sin(2 * Math.PI * (900 - 4000 * t) * t) * Math.exp(-t * 40); } return b; },
  click() { const n = Math.floor(SR * 0.05), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; b[i] = (noise(i) * 0.6 + Math.sin(2 * Math.PI * 2400 * t) * 0.4) * Math.exp(-t * 160); } return b; },
  thud() { const n = Math.floor(SR * 0.35), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; b[i] = (Math.sin(2 * Math.PI * (110 - 120 * t) * t) + noise(i) * 0.25 * Math.exp(-t * 60)) * Math.exp(-t * 11); } return b; },
  boing() { const n = Math.floor(SR * 0.5), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; const f = 220 + 160 * Math.sin(2 * Math.PI * 9 * t) * Math.exp(-t * 3); b[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5); } return b; },
  chime() { const n = Math.floor(SR * 1.2), b = new Float32Array(n); const fs_ = [1046.5, 1318.5, 1568, 2093]; for (let i = 0; i < n; i++) { const t = i / SR; let v = 0; fs_.forEach((f, k) => { const st = k * 0.07; if (t > st) v += Math.sin(2 * Math.PI * f * (t - st)) * Math.exp(-(t - st) * 4) * 0.3; }); b[i] = v; } return b; },
  sting() { const n = Math.floor(SR * 0.7), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; const env = Math.min(1, t / 0.01) * Math.exp(-t * 3.2); b[i] = (Math.sign(Math.sin(2 * Math.PI * 233 * t)) * 0.25 + Math.sin(2 * Math.PI * 277 * t) * 0.4 + Math.sin(2 * Math.PI * 349 * t) * 0.35) * env; } return b; },
  tick() { const n = Math.floor(SR * 0.03), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = Math.sin(2 * Math.PI * 3200 * i / SR) * Math.exp(-i / SR * 220); return b; },
  sparkle() { const n = Math.floor(SR * 0.8), b = new Float32Array(n); for (let k = 0; k < 7; k++) { const st = Math.floor(k * 0.08 * SR), f = 1800 + ((k * 571) % 1400); for (let i = 0; i + st < n; i++) { const t = i / SR; b[st + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 18) * 0.35; } } return b; },
  cheer(len = 1.5) { const n = Math.floor(SR * len), b = new Float32Array(n); let a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { const t = i / SR; a1 += (noise(i) - a1) * .22; a2 += (a1 - a2) * .05; let v = (a1 - a2) * 1.1; for (let k = 0; k < 7; k++) { const f = 330 + k * 83 + 60 * Math.sin(t * (3 + k * .7) + k) + 120 * Math.min(1, t * 3); v += Math.sin(2 * Math.PI * f * t + k) * .045 * (1 + Math.sin(t * (11 + k * 2) + k * 2)); } b[i] = v * Math.min(1, t / .06) * Math.exp(-Math.max(0, t - .35) * 2.6); } return b; },
  scratch() { const n = Math.floor(SR * .42), b = new Float32Array(n); let lp = 0, ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = t < .16 ? 500 + 4200 * t / .16 : 4700 * Math.exp(-(t - .16) * 13) + 120; ph += f / SR; lp += (noise(i) - lp) * Math.min(.9, f / 5200); b[i] = (lp * .75 + Math.sin(2 * Math.PI * ph) * .28) * Math.min(1, t / .008) * Math.min(1, (.42 - t) / .1); } return b; },
  crickets(len = 1.7) { const n = Math.floor(SR * len), b = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, c = t % .62, p = c < .24 ? Math.max(0, Math.sin(2 * Math.PI * c / .06)) : 0; b[i] = Math.sin(2 * Math.PI * 4300 * t) * p * .5 * Math.min(1, (len - t) / .2); } return b; },
  footsteps() { const n = Math.floor(SR * 1.0), b = new Float32Array(n); for (let k = 0; k < 4; k++) { const st = Math.floor(k * 0.25 * SR); for (let i = 0; i < SR * 0.07; i++) { const t = i / SR; b[st + i] += (noise(st + i) * 0.4 + Math.sin(2 * Math.PI * (130 - t * 500) * t) * 0.6) * Math.exp(-t * 48); } } return b; }
};

// Gentle looping music bed: plucked chords + soft bass, ~100 BPM. mood: 'bright' | 'warm' | 'tense'
function musicBed(seconds, mood = 'bright') {
  const prog = { bright: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]], warm: [[220, 277.2, 329.6], [185, 220, 277.2], [146.8, 185, 220], [164.8, 207.7, 246.9]], tense: [[220, 261.6, 311.1], [207.7, 246.9, 311.1], [196, 233.1, 293.7], [207.7, 246.9, 311.1]] }[mood] || [];
  const n = Math.floor(SR * seconds), b = new Float32Array(n), beat = 60 / 100;
  const pluck = (st, f, amp, decay) => { const s = Math.floor(st * SR); for (let i = 0; i < SR * 0.9 && s + i < n; i++) { const t = i / SR; b[s + i] += (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t * decay) * amp; } };
  for (let bar = 0; bar * 4 * beat < seconds; bar++) {
    const ch = prog[bar % prog.length], t0 = bar * 4 * beat;
    pluck(t0, ch[0] / 2, 0.35, 3);
    pluck(t0 + 2 * beat, ch[0] / 2, 0.28, 3);
    for (let s = 0; s < 8; s++) pluck(t0 + s * beat / 2, ch[[0, 1, 2, 1][s % 4]] * (s % 4 === 2 ? 2 : 1), 0.12, 7);
  }
  for (let i = 0; i < Math.min(n, SR); i++) b[i] *= i / SR; // fade in
  for (let i = 0; i < Math.min(n, SR * 2); i++) b[n - 1 - i] *= i / (SR * 2); // fade out
  return b;
}

// Party beat, 132 BPM: kick, clap, off-beat hat, bouncing bass and a cheerful lead.
function partyBed(seconds) {
  const n = Math.floor(SR * seconds), b = new Float32Array(n), beat = 60 / 132, bass = [55, 55, 65.4, 73.4], lead = [440, 523.3, 659.3, 523.3, 587.3, 523.3, 440, 392];
  const add = (st, len, f) => { const s = Math.floor(st * SR); for (let i = 0; i < len * SR && s + i < n; i++) b[s + i] += f(i / SR, i); };
  for (let k = 0; k * beat < seconds; k++) { const t0 = k * beat, r = bass[Math.floor(k / 4) % 4];
    add(t0, .26, (t) => Math.sin(2 * Math.PI * (48 * t + 5.2 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 11) * .75);
    if (k % 2) add(t0, .14, (t, i) => noise(i + k) * Math.exp(-t * 34) * .26);
    add(t0 + beat / 2, .06, (t, i) => (noise(i) - noise(i + 1)) * Math.exp(-t * 70) * .16);
    for (const h of [.5, .75]) add(t0 + beat * h, .16, (t) => Math.tanh(Math.sin(2 * Math.PI * r * 2 * t) * 2) * Math.exp(-t * 9) * .24);
    for (const h of [0, .5]) { const f = lead[(k * 2 + (h ? 1 : 0)) % 8] * (Math.floor(k / 8) % 2 ? 1.122 : 1); add(t0 + beat * h, .2, (t) => (Math.sin(2 * Math.PI * f * t) + .4 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t * 13) * .15); } }
  return b;
}
// music.sections: [{ at: seconds, mood: 'party' | 'tense' | 'bright' | 'warm' | 'none', gain, fade }], each lasting until the next one
function sectionBed(total, sections) {
  const n = Math.ceil(total * SR), out = new Float32Array(n);
  sections.forEach((s, k) => { const end = sections[k + 1] ? sections[k + 1].at : total, len = end - s.at; if (s.mood === 'none' || len <= 0) return; const src = s.mood === 'party' ? partyBed(len) : musicBed(len + 3, s.mood), st = Math.floor(s.at * SR), m = Math.floor(len * SR), f = (s.fade ?? .02) * SR, g = s.gain ?? 1; for (let i = 0; i < m && st + i < n; i++) out[st + i] += src[i] * g * Math.min(1, (m - i) / f); });
  return out;
}

function writeWav(file, mono) {
  const out = Buffer.alloc(44 + mono.length * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + mono.length * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(mono.length * 2, 40);
  for (let i = 0; i < mono.length; i++) out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mono[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, out);
}

// Resolve a cue's time: { at: 3.2 } seconds, or { beat: "B2", offset: 0.4 }, or { word: "Rule", nth: 1, offset: 0 }.
function cueTime(cue, tl) {
  if (typeof cue.at === 'number') return cue.at;
  if (cue.beat) { const b = tl.beats.find((x) => x.id === cue.beat); if (!b) throw new Error(`SFX cue: unknown beat ${cue.beat}`); return b.start + (cue.offset || 0); }
  if (cue.word) { const hits = tl.words.filter((w) => w.word.toLowerCase().replace(/[^a-z0-9']/g, '') === cue.word.toLowerCase()); const w = hits[(cue.nth || 1) - 1]; if (!w) throw new Error(`SFX cue: word "${cue.word}" #${cue.nth || 1} not found`); return w.start + (cue.offset || 0); }
  throw new Error('SFX cue needs at, beat or word: ' + JSON.stringify(cue));
}

function makeMix(storyDir, story, tl) {
  const audioDir = path.join(storyDir, 'audio'); fs.mkdirSync(audioDir, { recursive: true });
  const total = tl.totalDuration, n = Math.ceil(total * SR);
  const fx = new Float32Array(n);
  for (const cue of story.sfx || []) {
    const make = SFX[cue.type]; if (!make) throw new Error(`Unknown SFX "${cue.type}". Options: ${Object.keys(SFX).join(', ')}`);
    const s = make(), st = Math.floor(cueTime(cue, tl) * SR), g = cue.gain ?? 0.18;
    for (let i = 0; i < s.length && st + i < n; i++) if (st + i >= 0) fx[st + i] += s[i] * g;
  }
  const fxWav = path.join(audioDir, 'sfx.wav'); writeWav(fxWav, fx);
  const m = story.music || { mood: 'bright' };
  let musicWav = null;
  if (m.file) musicWav = path.resolve(storyDir, m.file);
  else if (m.sections) { musicWav = path.join(audioDir, 'music_bed.wav'); writeWav(musicWav, sectionBed(total, m.sections)); }
  else if (m.mood !== 'none') { musicWav = path.join(audioDir, 'music_bed.wav'); writeWav(musicWav, musicBed(total, m.mood)); }
  const vol = m.volume ?? 0.16;
  const out = path.join(audioDir, 'mix.wav');
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(audioDir, 'vo.wav'), '-i', fxWav];
  let graph;
  if (musicWav) {
    args.push('-stream_loop', '-1', '-i', musicWav);
    // Duck the music under the voice so narration stays clear.
    graph = `[0:a]asplit[v][vk];[2:a]aresample=48000,aformat=channel_layouts=mono,volume=${vol},atrim=0:${total}[m];` +
      '[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[md];' +
      '[v][1:a][md]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]';
  } else graph = '[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]';
  args.push('-filter_complex', graph, '-map', '[a]', '-ar', '48000', '-ac', '2', '-t', String(total), out);
  execFileSync('ffmpeg', args);
  return out;
}

module.exports = { SFX, makeMix, musicBed, writeWav };

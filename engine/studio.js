#!/usr/bin/env node
// Content Studio animation engine. One tool for every Pinoy story.
//
//   node engine/studio.js new    <slug>                 create stories/pinoy/<slug> from the template
//   node engine/studio.js voice  <story>                Edge TTS narration -> audio/vo.wav + timeline.json
//   node engine/studio.js mix    <story>                voice + SFX cues + music bed -> audio/mix.wav
//   node engine/studio.js stills <story> <clip> [f..]   diagnostic PNG stills -> qa/
//   node engine/studio.js clip   <story> <clip|all>     render clip video(s) + 6-frame QA sheet -> clips/out/
//   node engine/studio.js master <story>                join clips + mix + burned captions -> output/<slug>_9x16.mp4 + 12-frame strip
//   node engine/studio.js run    <story>                voice, mix, every clip, master
//   node engine/studio.js voices                        list the free Filipino and English voices
//
// <story> is a folder holding story.json, e.g. stories/pinoy/karaoke-2
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { ROOT, openScene } = require('./tools/browser');
const { makeVoice, listVoices, probe } = require('./tools/voice');
const { makeMix } = require('./tools/audio');

const [, , cmd, storyArg, ...rest] = process.argv;
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });

function loadStory(arg) {
  if (!arg) throw new Error('Give the story folder, e.g. stories/pinoy/my-story');
  const dir = path.resolve(ROOT, arg);
  const file = path.join(dir, 'story.json');
  if (!fs.existsSync(file)) throw new Error(`No story.json in ${dir}`);
  return { dir, story: JSON.parse(fs.readFileSync(file, 'utf8')), slug: path.basename(dir) };
}
function loadTimeline(dir) {
  const f = path.join(dir, 'timeline.json');
  if (!fs.existsSync(f)) throw new Error('No timeline.json yet. Run the voice step first.');
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

// Clip windows come from beats: a clip starts where its first beat's narration starts
// (the first clip starts at 0) and ends where the next clip starts (the last ends with the audio).
function clipWindows(story, tl) {
  const fps = tl.fps;
  const starts = story.clips.map((c, i) => {
    if (i === 0) return 0;
    const b = tl.beats.find((x) => x.id === c.beats[0]);
    if (!b) throw new Error(`Clip ${c.id}: unknown beat ${c.beats[0]}`);
    return Math.round((b.start - 0.1) * fps);
  });
  return story.clips.map((c, i) => {
    const f0 = starts[i], f1 = i < starts.length - 1 ? starts[i + 1] : tl.totalFrames;
    if (f1 <= f0) throw new Error(`Clip ${c.id} has no frames: check the beat order.`);
    return { ...c, startFrame: f0, frames: f1 - f0, start: f0 / fps, end: f1 / fps };
  });
}
function sceneUrl(dir, clip) {
  const rel = path.relative(ROOT, path.resolve(dir, clip.scene)).replace(/\\/g, '/');
  const storyRel = path.relative(ROOT, dir).replace(/\\/g, '/');
  return `${rel}?story=${encodeURIComponent(storyRel)}&clip=${clip.id}&startFrame=${clip.startFrame}&frames=${clip.frames}`;
}

async function renderClip(dir, clip, fps) {
  const outDir = path.join(dir, 'clips', 'out'); fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${clip.id}.mp4`);
  const page = await openScene(sceneUrl(dir, clip));
  // Frames are piped straight into ffmpeg: no frame folders on disk.
  const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => enc.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg failed encoding ' + clip.id)))));
  const t0 = Date.now();
  try {
    for (let f = 0; f < clip.frames; f++) {
      const b64 = await page.evaluate(`window.renderFrame(${f})`);
      if (!b64) throw new Error(`Frame ${f} of ${clip.id} failed: ${await page.evaluate('window.__err || "no image"')}`);
      if (!enc.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => enc.stdin.once('drain', r));
      if ((f + 1) % 60 === 0 || f === clip.frames - 1) process.stdout.write(`\r  ${clip.id}: ${f + 1}/${clip.frames} frames (${((Date.now() - t0) / 1000).toFixed(0)}s)   `);
    }
  } finally { enc.stdin.end(); page.close(); }
  await done; process.stdout.write('\n');
  const sheet = path.join(dir, 'qa', `${clip.id}_sheet.jpg`); fs.mkdirSync(path.dirname(sheet), { recursive: true });
  const picks = [0.06, 0.24, 0.44, 0.62, 0.8, 0.94].map((u) => `eq(n\\,${Math.floor(u * (clip.frames - 1))})`).join('+');
  ff(['-i', out, '-vf', `select=${picks},scale=360:-1,tile=3x2`, '-frames:v', '1', '-q:v', '3', sheet]);
  console.log(`  -> ${path.relative(ROOT, out)}  QA: ${path.relative(ROOT, sheet)}`);
}

async function stills(dir, clip, frames) {
  const page = await openScene(sceneUrl(dir, clip));
  const outDir = path.join(dir, 'qa'); fs.mkdirSync(outDir, { recursive: true });
  try {
    for (const f of frames) {
      const b64 = await page.evaluate(`(window.renderFramePNG || window.renderFrame)(${f})`);
      const p = path.join(outDir, `${clip.id}_f${String(f).padStart(4, '0')}.png`);
      fs.writeFileSync(p, Buffer.from(b64, 'base64')); console.log('  still', path.relative(ROOT, p));
    }
  } finally { page.close(); }
}

// Burned captions: 1-3 words, bold white, thick black outline, centred around 74% height.
function writeAss(dir, story, tl) {
  const st = story.captions || {};
  const ts = (s) => { const cs = Math.max(0, Math.round(s * 100)); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };
  const esc = (t) => t.replace(/[{}\\]/g, '').replace(/[—–]/g, ' ');
  const lines = [
    '[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 0', '',
    '[V4+ Styles]', 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Cap,${st.font || 'Arial Black'},${st.size || 92},&H00FFFFFF,&H00FFFFFF,&H00111111,&H64000000,1,0,0,0,100,100,0,0,1,${st.outline || 9},3,5,60,60,0`, '',
    '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'];
  const y = Math.round(1920 * (st.y ?? 0.74));
  for (const c of tl.captions) lines.push(`Dialogue: 0,${ts(c.t0)},${ts(c.t1)},Cap,,0,0,0,,{\\pos(540,${y})\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}${esc(c.text)}`);
  const f = path.join(dir, 'captions.ass'); fs.writeFileSync(f, lines.join('\n'));
  return f;
}

function master(dir, story, tl, slug) {
  const wins = clipWindows(story, tl);
  const list = path.join(dir, 'clips', 'out', 'concat.txt');
  const missing = wins.filter((c) => !fs.existsSync(path.join(dir, 'clips', 'out', `${c.id}.mp4`)));
  if (missing.length) throw new Error('Render these clips first: ' + missing.map((c) => c.id).join(', '));
  fs.writeFileSync(list, wins.map((c) => `file '${c.id}.mp4'`).join('\n'));
  const mix = path.join(dir, 'audio', 'mix.wav');
  if (!fs.existsSync(mix)) throw new Error('No audio/mix.wav yet. Run the mix step first.');
  writeAss(dir, story, tl);
  const outDir = path.join(dir, 'output'); fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${slug}_9x16.mp4`);
  // Run from the story folder so the subtitle filter gets a simple relative path (Windows-safe).
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'clips/out/concat.txt', '-i', 'audio/mix.wav',
    '-vf', story.captions?.off ? 'null' : 'ass=captions.ass', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', path.relative(dir, out)], { cwd: dir, stdio: 'inherit' });
  const dur = probe(out), strip = path.join(dir, 'qa', `${slug}_master_strip.jpg`);
  fs.mkdirSync(path.dirname(strip), { recursive: true });
  const n = Math.round(dur * tl.fps), picks = [...Array(12)].map((_, i) => `eq(n\\,${Math.floor(((i + 0.5) / 12) * (n - 1))})`).join('+');
  ff(['-i', out, '-vf', `select=${picks},scale=270:-1,tile=6x2`, '-frames:v', '1', '-q:v', '3', strip]);
  const mb = (fs.statSync(out).size / 1e6).toFixed(1);
  console.log(`\nMASTER ${path.relative(ROOT, out)}  ${dur.toFixed(2)}s  ${mb} MB\nSTRIP  ${path.relative(ROOT, strip)}`);
  if (Math.abs(dur - tl.totalDuration) > 0.25) console.warn(`WARNING: master is ${dur.toFixed(2)}s but narration is ${tl.totalDuration}s`);
}

function newStory(slug) {
  if (!/^[a-z0-9-]+$/.test(slug || '')) throw new Error('Use a lowercase slug with dashes, e.g. pinoy-fiesta');
  const dir = path.join(ROOT, 'stories', 'pinoy', slug);
  if (fs.existsSync(dir)) throw new Error(`${dir} already exists`);
  const tpl = path.join(__dirname, 'templates');
  fs.mkdirSync(path.join(dir, 'clips'), { recursive: true });
  const story = JSON.parse(fs.readFileSync(path.join(tpl, 'story.json'), 'utf8')); story.project = slug;
  fs.writeFileSync(path.join(dir, 'story.json'), JSON.stringify(story, null, 2));
  fs.copyFileSync(path.join(tpl, 'scene.html'), path.join(dir, 'clips', 'scene.html')); // one scene file, shared by every clip
  console.log(`Created ${path.relative(ROOT, dir)} with story.json and clips/scene.html.`);
}

(async () => {
  if (cmd === 'voices') return console.log((await listVoices()).join('\n'));
  if (cmd === 'new') return newStory(storyArg);
  const { dir, story, slug } = loadStory(storyArg);
  const fps = story.format?.fps || 30;
  if (cmd === 'voice' || cmd === 'run') { console.log('Voice…'); const tl = await makeVoice(dir, story); console.log(`  ${tl.totalDuration}s, ${tl.captions.length} captions`); }
  if (cmd === 'mix' || cmd === 'run') { console.log('Mix…'); console.log('  ' + path.relative(ROOT, makeMix(dir, story, loadTimeline(dir)))); }
  if (cmd === 'clip' || cmd === 'run') {
    const wins = clipWindows(story, loadTimeline(dir));
    const want = cmd === 'run' || rest[0] === 'all' ? wins : wins.filter((c) => c.id === rest[0]);
    if (!want.length) throw new Error(`Unknown clip "${rest[0]}". Clips: ${wins.map((c) => c.id).join(', ')}`);
    for (const c of want) { console.log(`Clip ${c.id} (${c.start.toFixed(2)}s to ${c.end.toFixed(2)}s)`); await renderClip(dir, c, fps); }
  }
  if (cmd === 'stills') {
    const c = clipWindows(story, loadTimeline(dir)).find((x) => x.id === rest[0]);
    if (!c) throw new Error('Name a clip, e.g. stills <story> clip01 30 90');
    const fr = rest.slice(1).map(Number).filter((n) => n >= 0 && n < c.frames);
    await stills(dir, c, fr.length ? fr : [Math.floor(c.frames * 0.2), Math.floor(c.frames * 0.7)]);
  }
  if (cmd === 'master' || cmd === 'run') master(dir, story, loadTimeline(dir), slug);
  if (!['voice', 'mix', 'clip', 'stills', 'master', 'run'].includes(cmd)) console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 14).join('\n'));
})().catch((e) => { console.error('\nERROR: ' + (e.message || e)); process.exit(1); });

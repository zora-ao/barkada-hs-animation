// Loudness per beat. Voice should sit near -13 LUFS, music at least 7 below it while somebody talks.
//   node engine/tools/levels.js <story>          show the numbers
//   node engine/tools/levels.js <story> --fix    set gainDb on every beat so all voices are equally loud (ElevenLabs stories)
const fs = require('fs'), path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), [, , story, fix] = process.argv;
if (!story) { console.error('Give the story folder'); process.exit(1); }
const dir = path.resolve(ROOT, story), file = path.join(dir, 'story.json'), read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const lufs = (f, b) => { const p = path.join(dir, 'audio', f); if (!fs.existsSync(p)) return null; const e = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(b.start), '-t', String(Math.max(b.dur, .5)), '-i', p, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; return +[...e.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1]; };
if (fix === '--fix') for (let n = 0; n < 2; n++) {
  const s = read('story.json'), tl = read('timeline.json');
  for (const b of s.beats) { const x = tl.beats.find((y) => y.id === b.beat_id), d = -13 - lufs('vo.wav', x); b.gainDb = +((b.gainDb || 0) + Math.max(-12, Math.min(12, d))).toFixed(1); }
  fs.writeFileSync(file, JSON.stringify(s, null, 2)); execFileSync('node', [path.join(ROOT, 'engine/studio.js'), 'voice', story], { stdio: 'ignore' });
}
for (const b of read('timeline.json').beats) console.log(b.id, 'voice', lufs('vo.wav', b), 'music', lufs('music_bed.wav', b), 'mix', lufs('mix.wav', b));

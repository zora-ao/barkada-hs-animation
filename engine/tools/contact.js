// Contact sheet: many moments of a story in one picture, the fastest way to check a scene.
//   node engine/tools/contact.js <story> [out.jpg] [seconds ...]     no seconds = one picture per camera stop
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, openScene } = require('./browser');
(async () => {
  const [, , story, ...rest] = process.argv; if (!story) throw new Error('Give the story folder, e.g. stories/pinoy/exchange-gift');
  const dir = path.resolve(ROOT, story), rel = path.relative(ROOT, dir).replace(/\\/g, '/'), tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  const out = rest[0] && Number.isNaN(+rest[0]) ? path.resolve(rest.shift()) : path.join(dir, 'qa', 'contact.jpg'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-sheet-'));
  const page = await openScene(`${rel}/clips/scene.html?story=${rel}&startFrame=0&frames=${tl.totalFrames}`);
  try {
    let times = rest.map(Number); if (!times.length) times = JSON.parse(await page.evaluate('JSON.stringify(window.SHOT_CAMS || [])')).map((t) => Math.min(tl.totalDuration - .05, t + .12));
    for (const [i, t] of times.entries()) {
      const b = await page.evaluate(`window.renderFrame(${Math.round(t * tl.fps)})`); if (!b) throw new Error(`No picture at ${t}s: ${await page.evaluate('window.__err')}`);
      fs.writeFileSync(path.join(tmp, String(i).padStart(3, '0') + '.jpg'), Buffer.from(b, 'base64'));
    }
    const cols = Math.min(8, times.length);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, '%03d.jpg'), '-vf', `scale=300:-1,tile=${cols}x${Math.ceil(times.length / cols)}`, '-frames:v', '1', out]);
    console.log(`${times.length} pictures -> ${path.relative(ROOT, out)}`);
  } finally { page.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  setTimeout(() => process.exit(0), 1800);
})().catch((e) => { console.error('ERROR: ' + e.message); process.exit(1); });

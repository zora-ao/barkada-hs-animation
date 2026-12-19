// Thumbnail from a scene page that has window.renderThumb(), e.g. stories/pinoy/exchange-gift/clips/thumb.html
//   node engine/tools/thumb.js <story> [out.png]
const fs = require('fs'), path = require('path');
const { ROOT, openScene } = require('./browser');
(async () => {
  const [, , story, o] = process.argv; if (!story) throw new Error('Give the story folder');
  const dir = path.resolve(ROOT, story), rel = path.relative(ROOT, dir).replace(/\\/g, '/'), out = path.resolve(o || path.join(dir, 'output', 'thumbnail.png')); fs.mkdirSync(path.dirname(out), { recursive: true });
  const page = await openScene(`${rel}/clips/thumb.html?story=${rel}&startFrame=0&frames=60`);
  fs.writeFileSync(out, Buffer.from(await page.evaluate('window.renderThumb()'), 'base64')); page.close(); console.log(out);
  setTimeout(() => process.exit(0), 1800);
})().catch((e) => { console.error('ERROR: ' + e.message); process.exit(1); });

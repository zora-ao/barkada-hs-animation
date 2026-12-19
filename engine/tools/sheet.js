// Saves the barkada character sheets: node engine/tools/sheet.js <outDir> [cast faces poses]
const fs = require('fs');
const path = require('path');
const { openScene } = require('./browser');
(async () => {
  const [, , out = 'engine/style-lab/barkada', ...modes] = process.argv;
  fs.mkdirSync(out, { recursive: true });
  for (const mode of modes.length ? modes : ['cast', 'faces', 'poses']) {
    const page = await openScene('engine/style-lab/barkada_sheet.html?mode=' + mode);
    const f = path.join(out, `${mode}.png`);
    fs.writeFileSync(f, Buffer.from(await page.evaluate('window.renderFramePNG()'), 'base64'));
    page.close(); console.log(f);
  }
  setTimeout(() => process.exit(0), 1800); // let the temp browser profile get cleaned up
})().catch((e) => { console.error(e.message); process.exit(1); });

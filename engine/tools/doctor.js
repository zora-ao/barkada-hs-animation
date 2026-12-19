// Checks that this computer has everything: node engine/tools/doctor.js
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
let bad = 0; const say = (ok, name, help, must = true) => { console.log(`${ok ? ' OK ' : must ? 'FIX ' : 'NOTE'}  ${name}${ok ? '' : '  ->  ' + help}`); if (!ok && must) bad++; };
say(+process.versions.node.split('.')[0] >= 22, `Node.js ${process.version} (22 or newer)`, 'install the LTS version from nodejs.org');
for (const x of ['ffmpeg', 'ffprobe']) say(spawnSync(x, ['-version']).status === 0, x, 'winget install Gyan.FFmpeg   then open a new terminal');
const filters = spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8' }).stdout || ''; say(/ ass /.test(filters), 'ffmpeg can burn captions (libass)', 'install the full ffmpeg build');
const eng = path.resolve(__dirname, '..'), deps = ['three', 'msedge-tts'].every((m) => fs.existsSync(path.join(eng, 'node_modules', m))); say(deps, 'npm packages', 'run: npm ci --prefix engine');
const env = path.join(eng, '.env'), key = fs.existsSync(env) && /^ELEVENLABS_API_KEY=["']?[^"'\s]+/m.test(fs.readFileSync(env, 'utf8')); say(key || process.env.ELEVENLABS_API_KEY, 'ElevenLabs key', 'only needed for NEW ElevenLabs lines: put it in engine/.env', false);
if (process.platform === 'win32') for (const [f, n] of [['ariblk.ttf', 'Arial Black'], ['comic.ttf', 'Comic Sans MS']]) say(fs.existsSync(path.join(process.env.WINDIR || 'C:/Windows', 'Fonts', f)), 'font ' + n, 'text will use another font', false);
else say(false, 'fonts Arial Black and Comic Sans MS', 'install them, or the text will look different', false);
(async () => {
  let gl = ''; try { const { openScene } = require('./browser'); const p = await openScene('engine/style-lab/doctor.html'); gl = await p.evaluate('window.GL'); p.close(); } catch (e) { gl = ''; say(false, 'Chrome or Edge with 3D', e.message + ' (install Chrome, or set CHROME_PATH)'); }
  if (gl) say(true, `browser 3D: ${gl}`); if (/swiftshader|basic render/i.test(gl)) say(false, 'graphics card', 'the browser draws with the processor only: it works, but rendering will be slow', false);
  console.log(bad ? `\n${bad} thing(s) to fix.` : '\nEverything is ready.'); setTimeout(() => process.exit(bad ? 1 : 0), 1500);
})();

// Headless Chrome + local file server + DevTools protocol helpers.
// Serves the whole ContentStudio folder, so scenes can import "/engine/lib/...".
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

function findChrome() {
  const c = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  for (const p of c) if (p && fs.existsSync(p)) return p;
  throw new Error('Chrome not found. Set the CHROME_PATH environment variable.');
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const full = path.join(ROOT, url);
      if (!full.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        fs.createReadStream(full).pipe(res);
      } else { res.writeHead(404); res.end('Not found: ' + url); }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function waitForTarget(port) {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Could not connect to headless Chrome.');
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 1; const pending = new Map();
    ws.onopen = () => resolve({
      ws,
      send(method, params = {}) {
        return new Promise((res, rej) => { const n = id++; pending.set(n, { res, rej }); ws.send(JSON.stringify({ id: n, method, params })); });
      }
    });
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    };
    ws.onerror = reject;
  });
}

// Opens a scene page and resolves to { evaluate(expr), close() } once window.__ready is true.
async function openScene(relUrl, { width = 1080, height = 1920 } = {}) {
  const { server, port } = await startServer();
  const cdpPort = 9300 + Math.floor(Math.random() * 500);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-chrome-'));
  const chrome = spawn(findChrome(), ['--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist',
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  const clean = () => { try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 }); } catch {} }; process.once('exit', clean); // the browser needs a moment to let go of its files
  const close = () => { try { chrome.kill(); } catch {} server.close(); setTimeout(clean, 1200); };
  try {
    const cdp = await connect(await waitForTarget(cdpPort));
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const sep = relUrl.includes('?') ? '&' : '?';
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/${relUrl}${sep}w=${width}&h=${height}` });
    const evaluate = async (expression) => {
      const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result?.value;
    };
    for (let i = 0; ; i++) {
      if (await evaluate('Boolean(window.__ready)')) break;
      const err = await evaluate('window.__err || ""');
      if (err) throw new Error('Scene error: ' + err);
      if (i > 400) throw new Error('Scene never set window.__ready (60 s).');
      await new Promise((r) => setTimeout(r, 150));
    }
    return { evaluate, close: () => { try { cdp.ws.close(); } catch {} close(); } };
  } catch (e) { close(); throw e; }
}

module.exports = { ROOT, openScene };

// Opens the game in a headless browser. Drawing is off except when a picture or measurement needs it.
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', mp3: 'audio/mpeg', png: 'image/png', jpg: 'image/jpeg' };
module.exports = async (dir = path.join(__dirname, '../game'), { width = 844, height = 390, scale = 1 } = {}) => {
  const server = http.createServer((q, r) => { try { const u = q.url.split('?')[0], f = u === '/' ? '/index.html' : u; let d = fs.readFileSync(dir + f); r.setHeader('content-type', TYPES[f.split('.').pop()] || 'application/octet-stream'); if (f.includes('three')) d += ';{const W=THREE.WebGLRenderer;THREE.WebGLRenderer=function(o){const r=window.R=new W(o),f=r.render;r.render=(...a)=>{if(!window.__nodraw)f.apply(r,a)};return r}}'; r.end(d); } catch { r.statusCode = 404; r.end(); } });
  await new Promise(ok => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, isMobile: true })).newPage();
  page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text().slice(0, 1500)));
  await page.addInitScript(() => { try { localStorage.setItem('sendit-tilt-told', 'true'); if (!window.name) localStorage.getItem('sendit-first') ?? localStorage.setItem('sendit-first', 'done'); } catch {} const r = requestAnimationFrame; const mk = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { return window.__tap = mk.call(this); }; window.requestAnimationFrame = f => window.__hold ? 0 : r(f); });
  await page.goto(`http://localhost:${server.address().port}`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sendIt, null, { timeout: 60000 });
  return { page, errors, close: async () => { await browser.close(); server.close(); } };
};

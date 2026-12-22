// Makes the icons and the picture for link previews in src/site/. The icons come from favicon.svg, the preview and the ship come from the game itself.
// Run it after a change of the ship or the parrot: npx tsx tools/images.ts. With --icons it makes only the icons.
// It needs Playwright with Chromium. That is not in package.json, because nothing else uses it: npm install --no-save playwright
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { settings } from '../src/server/settings.ts';
import { startServer } from '../src/server/server.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = fileURLToPath(new URL('../src/site/', import.meta.url)), PORT = Number(process.env.PORT) || 8399;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const parrot = (await readFile(SITE + 'favicon.svg')).toString('base64');

async function picture(html: string, w: number, h: number, options = {}): Promise<Buffer> {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<body style="margin:0">${html}`); const b = await p.screenshot(options); await p.close(); return b;
}
const bird = (size: number) => picture(`<img src="data:image/svg+xml;base64,${parrot}" width="${size}" height="${size}" style="display:block">`, size, size, { omitBackground: true });
/** The parrot in front of the paper sky. part: so much of the width is the parrot. */
const tile = (size: number, part: number) => picture(`<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block;background:#16264e">
  <g style="filter:drop-shadow(-.6px 1.2px 1.4px rgba(8,8,34,.5))">${[[62, '#1c2f5c'], [51, '#28508a'], [40, '#3f82a8'], [29, '#7cbcc4']].map(([r, c]) => `<circle cx="50" cy="50" r="${r}" fill="${c}"/>`).join('')}</g>
  <image href="data:image/svg+xml;base64,${parrot}" x="${50 - part * 50}" y="${50 - part * 50}" width="${part * 100}" height="${part * 100}"/></svg>`, size, size);

/** An .ico file is a small table and then the PNG files. */
function ico(sizes: number[], pngs: Buffer[]): Buffer {
  const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
  sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i]!.length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i]!.length; });
  return Buffer.concat([head, ...pngs]);
}

/** The ship with the crew on deck, as the TV shows it in the lobby, with a title in place of the QR code. */
async function preview(): Promise<Buffer> {
  const box = await startServer({ ...settings({}, ['--local']), port: PORT }), p = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  // Software rendering is slow. Each frame counts as one second here, so the light is on after a few frames and the TV does not lower the quality.
  await p.addInitScript('{ let t = 0; const next = requestAnimationFrame.bind(window); window.frames_ = 0; window.requestAnimationFrame = f => next(() => { window.frames_++; f(t += 1010); }); }');
  await p.goto(`${box.address}/tv`); await p.waitForSelector('#qr svg');
  await p.evaluate(`for (const id of ['bot', 'bot', 'bot', 'bot', 'test', 'test', 'test']) document.getElementById(id).click()`);
  await p.waitForFunction((n: number) => document.querySelectorAll('#crew li').length === 7 && ((window as any).from_ ??= (window as any).frames_) + n < (window as any).frames_, 4, { timeout: 120_000, polling: 200 });
  await p.evaluate(`document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>body>:not(#stage,.note){display:none!important}.note{position:fixed;left:38px;line-height:1}</style>
    <div class="paper note" style="top:28px;padding:14px 26px 22px;transform:rotate(-1.4deg)"><h1 style="font-size:82px">Piratenpack</h1><p style="font-size:30px;margin-top:10px">Das Partyspiel für euren<br>Fernseher und eure Handys</p></div>
    <div class="paper note" style="bottom:44px;padding:14px 28px 20px;transform:rotate(1deg);--sheet:#ffd670;font-size:52px">Komm an Bord!</div>`)})`);
  const big = await p.screenshot(); await box.close();
  return picture(`<img src="data:image/png;base64,${big.toString('base64')}" width="1200" height="630" style="display:block">`, 1200, 630, { type: 'jpeg', quality: 84 });
}

/** The ship with the crew and without the sea, for the start page. It is the 3D ship of the game, cut out at the waterline. */
async function ship(): Promise<Buffer> {
  const code = `import * as THREE from 'three'; import { ReefStage } from './src/games/reef-slalom/stage.ts';
    const W = 1500, H = 1200, cam = new THREE.PerspectiveCamera(38, W / H, .3, 170), stage = new ReefStage(cam, new Proxy({}, { get: () => () => 0 })), crew = [];
    const view = dt => ({ clock: 0, phase: 'lobby', at: 0, world: { time: 0, distance: 0, speed: 0, boats: [], obstacles: [] }, boats: [], waiting: [], crew, winner: null });
    for (let i = 0; i < 8; i++) { crew.push({ id: 'p' + i, name: 'x', color: i, here: true, bot: false, test: false, ms: null, ms95: null }); for (let j = 0; j < 40; j++) stage.update(view(), .05); }
    stage.scene.fog = null; stage.sea.visible = stage.sky.visible = false; const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    cam.position.set(1.5, 4.6, 24); cam.fov = 42; cam.lookAt(1.5, 5.6, 0); cam.updateProjectionMatrix(); gl.localClippingEnabled = true; gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .5)]; gl.render(stage.scene, cam);
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.drawImage(gl.domElement, 0, 0); const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); window.picture = o.toDataURL('image/webp', .82);`;
  const js = (await build({ stdin: { contents: code, resolveDir: fileURLToPath(new URL('..', import.meta.url)), loader: 'js' }, bundle: true, format: 'iife', write: false })).outputFiles[0]!.text, p = await browser.newPage();
  p.on('pageerror', (e: Error) => { throw e; }); await p.setContent('<body>'); await p.addScriptTag({ content: js }); const url = await p.evaluate('window.picture') as string; await p.close(); return Buffer.from(url.split(',')[1]!, 'base64');
}

const sizes = [16, 32, 48];
const files: [string, Buffer][] = [['favicon.ico', ico(sizes, await Promise.all(sizes.map(bird)))], ['apple-touch-icon.png', await tile(180, .74)], ['icon-192.png', await tile(192, .74)], ['icon-512.png', await tile(512, .74)], ['icon-maskable.png', await tile(512, .56)]];
if (!process.argv.includes('--icons')) files.push(['ship.webp', await ship()], ['preview.jpg', await preview()]);
for (const [name, content] of files) { await writeFile(SITE + name, content); console.log(name, content.length); }
await browser.close(); process.exit(0);

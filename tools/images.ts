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
/** The parrot in front of the moon. part: so much of the width is the parrot. */
const tile = (size: number, part: number) => picture(`<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block;background:#1d2338">
  <defs><radialGradient id="g"><stop offset=".45" stop-color="#d98a3c" stop-opacity=".75"/><stop offset="1" stop-color="#d98a3c" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="62" fill="url(#g)"/><circle cx="50" cy="50" r="36" fill="#f0cf8a"/>
  <image href="data:image/svg+xml;base64,${parrot}" x="${50 - part * 50}" y="${50 - part * 50}" width="${part * 100}" height="${part * 100}"/></svg>`, size, size);

/** An .ico file is a small table and then the PNG files. */
function ico(sizes: number[], pngs: Buffer[]): Buffer {
  const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
  sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i]!.length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i]!.length; });
  return Buffer.concat([head, ...pngs]);
}

/** The start page with its ship at sea, with a title in place of the buttons. */
async function preview(): Promise<Buffer> {
  const box = await startServer({ ...settings({}, ['--local']), port: PORT }), p = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await p.goto(box.address); await p.waitForTimeout(2500);
  await p.evaluate(`document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>body>:not(#view,.note){display:none!important}.note{position:fixed;left:44px;gap:0;justify-items:start;line-height:1.1;text-align:left;background:rgba(20,16,25,.94);color:#f1e8d8;border-bottom:4px solid #d98a3c;border-radius:8px}</style>
    <div class="note" style="top:40px;padding:14px 30px 22px"><div style="font-size:84px">Piratenpack</div><div style="font-size:30px;margin:6px 0 0">Das Partyspiel für euren<br>Fernseher und eure Handys</div></div>
    <div class="note" style="bottom:48px;padding:14px 32px 18px;background:#8f5a24;font-size:50px">Komm an Bord!</div>`)})`);
  const big = await p.screenshot(); await box.close();
  return picture(`<img src="data:image/png;base64,${big.toString('base64')}" width="1200" height="630" style="display:block">`, 1200, 630, { type: 'jpeg', quality: 84 });
}

/** The ship with the crew and without the sea, for the start page. It is the 3D ship of the game, cut out at the waterline. */
async function ship(): Promise<Buffer> {
  const code = `import * as THREE from 'three'; import { COLORS } from './src/shared/protocol.ts'; import { Parrot, Pirate, openPaintbox } from './src/stage/cardboard.ts'; import { lookName, needParts } from './src/stage/crew.ts'; import { AFTERDECK, DECK, buildShip } from './src/stage/ship.ts';
    openPaintbox(); const W = 1500, H = 1200, cam = new THREE.PerspectiveCamera(42, W / H, .3, 170), scene = new THREE.Scene(), ship = buildShip(), sun = new THREE.DirectionalLight(0xfff0d8, 2.4), n = 7; scene.add(ship, new THREE.HemisphereLight(0xeaf4f2, 0x3f6f90, 1.9), sun);
    sun.position.set(-9, 20, 16); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -8, near: 1, far: 60 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.001; sun.shadow.normalBias = .06;
    const stand = (p, x, y, z, more) => { p.pose(1.2, [[0, x, y, z], [1, x, y, z]], more); scene.add(p.G); };
    for (let i = 0; i < n; i++) { const look = lookName(i % COLORS.length); needParts(look); stand(new Pirate(look, i + 1, 1.15), -2.3 + i * 1.12, DECK, i % 2 ? .95 : .3, { dir: i % 2 ? 1 : -1, look: i % 3 - 1, cheer: i === 2 || i === 5 }); }
    needParts('captain'); stand(new Pirate('captain', 0), -4.7, AFTERDECK, .5, { dir: 1 });
    const bird = new Parrot(1.4); bird.redraw(); bird.G.position.set(-7.35, 4.55, .9); scene.add(bird.G);
    const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    cam.position.set(1.5, 4.6, 24); cam.lookAt(1.5, 5.6, 0); gl.localClippingEnabled = true; gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .5)]; gl.render(scene, cam);
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.drawImage(gl.domElement, 0, 0); const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); window.picture = o.toDataURL('image/webp', .82);`;
  const js = (await build({ stdin: { contents: code, resolveDir: fileURLToPath(new URL('..', import.meta.url)), loader: 'js' }, bundle: true, format: 'iife', write: false })).outputFiles[0]!.text, p = await browser.newPage();
  p.on('pageerror', (e: Error) => { throw e; }); await p.setContent('<body>'); await p.addScriptTag({ content: js }); const url = await p.evaluate('window.picture') as string; await p.close(); return Buffer.from(url.split(',')[1]!, 'base64');
}

const sizes = [16, 32, 48];
const files: [string, Buffer][] = [['favicon.ico', ico(sizes, await Promise.all(sizes.map(bird)))], ['apple-touch-icon.png', await tile(180, .74)], ['icon-192.png', await tile(192, .74)], ['icon-512.png', await tile(512, .74)], ['icon-maskable.png', await tile(512, .56)]];
const save = async (name: string, content: Buffer): Promise<void> => { await writeFile(SITE + name, content); console.log(name, content.length); };
for (const [name, content] of files) await save(name, content);
// The preview shows the ship, so the ship comes first.
if (!process.argv.includes('--icons')) { await save('ship.webp', await ship()); await save('preview.jpg', await preview()); }
await browser.close(); process.exit(0);

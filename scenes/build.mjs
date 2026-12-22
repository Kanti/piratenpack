// Builds each scene as one HTML file in scenes/out. The parts of a scene are one module, in the order of their numbers.
// The paint box and the models come from src/stage, so the scenes and the game always look the same.
import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), out = join(here, 'out');
// The game needs these voices too, so they are there.
const VOICES = { 'reef-crossing': '../src/games/reef-slalom/voices' };

async function scene(name) {
  const folder = join(here, name), parts = (await readdir(folder)).filter(f => /^\d+_.*\.js$/.test(f)).sort();
  const from = join(here, VOICES[name] ?? `${name}/voices`), voices = {}; for (const f of (await readdir(from)).sort()) voices[f.replace('.mp3', '')] = `data:audio/mpeg;base64,${(await readFile(join(from, f))).toString('base64')}`;
  const contents = (await Promise.all(parts.map(f => readFile(join(folder, f), 'utf8')))).join('\n');
  const code = (await build({ stdin: { contents, resolveDir: folder, sourcefile: `${name}.js` }, bundle: true, format: 'esm', target: 'es2022', external: ['three'], charset: 'utf8', write: false })).outputFiles[0].text;
  const page = `${await readFile(join(folder, 'head.html'), 'utf8')}<script>window.VOICES=${JSON.stringify(voices)};</script>\n<script type="module">\n${code}</script>\n</body>\n</html>\n`;
  await writeFile(join(out, `${name}.html`), page); console.log(`scenes/out/${name}.html  ${Math.round(page.length / 1024)} KB`);
}

await mkdir(out, { recursive: true });
for (const d of await readdir(here, { withFileTypes: true })) if (d.isDirectory() && existsSync(join(here, d.name, 'head.html'))) await scene(d.name);

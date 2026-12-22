// Builds each scene as one HTML file in scenes/out. The parts run in the order of their numbers.
import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), out = join(here, 'out');
const parts = async folder => (await readdir(join(here, folder))).filter(f => /^\d+_.*\.js$/.test(f)).map(f => ({ f, path: join(here, folder, f) }));

async function scene(name) {
  const folder = join(here, name), all = [...await parts('shared'), ...await parts(name)].sort((a, b) => a.f.localeCompare(b.f));
  const voices = {}; for (const f of (await readdir(join(folder, 'voices'))).sort()) voices[f.replace('.mp3', '')] = `data:audio/mpeg;base64,${(await readFile(join(folder, 'voices', f))).toString('base64')}`;
  const core = existsSync(join(folder, 'core.ts')) ? (await build({ entryPoints: [join(folder, 'core.ts')], bundle: true, format: 'iife', globalName: 'CORE', write: false })).outputFiles[0].text : '';
  const code = (await Promise.all(all.map(p => readFile(p.path, 'utf8')))).join('\n');
  const page = `${await readFile(join(folder, 'head.html'), 'utf8')}<script>window.VOICES=${JSON.stringify(voices)};</script>\n<script type="module">\nimport * as THREE from "three";\n${core}${code}</script>\n</body>\n</html>\n`;
  await writeFile(join(out, `${name}.html`), page); console.log(`scenes/out/${name}.html  ${Math.round(page.length / 1024)} KB`);
}

await mkdir(out, { recursive: true });
for (const d of await readdir(here, { withFileTypes: true })) if (d.isDirectory() && existsSync(join(here, d.name, 'head.html'))) await scene(d.name);

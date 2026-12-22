// Baut jede Szene zu einer einzelnen HTML-Datei in szenen/aus. Die Teile laufen in der Reihenfolge ihrer Nummern.
import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const hier = fileURLToPath(new URL('.', import.meta.url)), aus = join(hier, 'aus');
const teile = async ordner => (await readdir(join(hier, ordner))).filter(f => /^\d+_.*\.js$/.test(f)).map(f => ({ f, pfad: join(hier, ordner, f) }));

async function szene(name) {
  const ordner = join(hier, name), alle = [...await teile('gemeinsam'), ...await teile(name)].sort((a, b) => a.f.localeCompare(b.f));
  const stimmen = {}; for (const f of (await readdir(join(ordner, 'stimmen'))).sort()) stimmen[f.replace('.mp3', '')] = `data:audio/mpeg;base64,${(await readFile(join(ordner, 'stimmen', f))).toString('base64')}`;
  const kern = existsSync(join(ordner, 'kern.ts')) ? (await build({ entryPoints: [join(ordner, 'kern.ts')], bundle: true, format: 'iife', globalName: 'KERN', write: false })).outputFiles[0].text : '';
  const code = (await Promise.all(alle.map(t => readFile(t.pfad, 'utf8')))).join('\n');
  const seite = `${await readFile(join(ordner, 'head.html'), 'utf8')}<script>window.STIMMEN=${JSON.stringify(stimmen)};</script>\n<script type="module">\nimport * as THREE from "three";\n${kern}${code}</script>\n</body>\n</html>\n`;
  await writeFile(join(aus, `${name}.html`), seite); console.log(`szenen/aus/${name}.html  ${Math.round(seite.length / 1024)} KB`);
}

await mkdir(aus, { recursive: true });
for (const d of await readdir(hier, { withFileTypes: true })) if (d.isDirectory() && existsSync(join(hier, d.name, 'head.html'))) await szene(d.name);

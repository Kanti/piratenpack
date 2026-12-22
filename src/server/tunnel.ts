// Startet cloudflared als Kindprozess. Die Verbindung geht vom Laptop nach außen, am Router ist nichts offen.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter } from 'node:path';
import { bin, install } from 'cloudflared';

export interface Tunnel { adresse: string; zu(): void }

/**
 * Ein installiertes cloudflared hat Vorrang. Sonst holt das npm-Paket das offizielle Programm beim ersten Start von GitHub.
 * Das Programm startet immer direkt, nie über die Hülle des npm-Pakets: Unter Windows beendet kill() nur die Hülle, und der Tunnel bliebe offen.
 */
export async function programm(): Promise<{ befehl: string; pfad?: string }> {
  if (process.env.CLOUDFLARED_BIN) return { befehl: process.env.CLOUDFLARED_BIN };
  // npm stellt node_modules/.bin voran. Dort liegt nur die Hülle, nicht das installierte Programm.
  const pfad = (process.env.PATH ?? '').split(delimiter).filter(p => !p.includes('node_modules')).join(delimiter);
  if (spawnSync('cloudflared', ['--version'], { stdio: 'ignore', env: { ...process.env, PATH: pfad } }).status === 0) return { befehl: 'cloudflared', pfad };
  if (!existsSync(bin)) { console.log('  cloudflared fehlt noch. Das npm-Paket lädt es jetzt einmalig von GitHub …'); await install(bin); }
  return { befehl: bin };
}

export async function starteTunnel(o: { port: number; feste: string | null; token?: string; beiAbbruch: (grund: string) => void; wartezeit?: number }): Promise<Tunnel> {
  const p = await programm();
  const args = o.feste ? ['tunnel', '--no-autoupdate', 'run'] : ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${o.port}`];
  // Das Token geht über die Umgebung, nicht über die Befehlszeile. Dort könnte es jeder Prozess mitlesen.
  const kind: ChildProcess = spawn(p.befehl, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, ...(p.pfad ? { PATH: p.pfad } : {}), ...(o.token ? { TUNNEL_TOKEN: o.token } : {}) } });

  // Endet das Programm, darf kein Tunnel offen bleiben, auch keiner, der noch wartet.
  const mit = () => { kind.kill(); }; process.once('exit', mit); kind.once('exit', () => process.off('exit', mit));

  return new Promise((ok, fehler) => {
    let adresse = o.feste, steht = false, fertig = false, zu = false, ende = '';
    const frist = setTimeout(() => { if (!fertig) { fertig = true; zu = true; kind.kill(); fehler(new Error(`Der Tunnel kam nicht zustande.\n${ende}`)); } }, o.wartezeit ?? 120_000);
    const pruefe = () => { if (adresse && steht && !fertig) { fertig = true; clearTimeout(frist); ok({ adresse, zu() { zu = true; kind.kill(); } }); } };
    const lies = (b: Buffer) => {
      const s = b.toString(); ende = (ende + s).slice(-1500);
      adresse ??= /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(s)?.[0] ?? null;
      if (/Registered tunnel connection/i.test(s)) steht = true;
      pruefe();
    };
    kind.stdout?.on('data', lies); kind.stderr?.on('data', lies);
    kind.on('error', e => { if (!fertig) { fertig = true; clearTimeout(frist); fehler(e); } });
    kind.on('exit', code => {
      if (!fertig) { fertig = true; clearTimeout(frist); fehler(new Error(`cloudflared hat sich beendet (Code ${code}).\n${ende}`)); }
      else if (!zu) o.beiAbbruch(`cloudflared hat sich beendet (Code ${code}).`);
    });
  });
}

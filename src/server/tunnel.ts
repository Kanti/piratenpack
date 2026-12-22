// Starts cloudflared as a child process. The connection goes out from the laptop, nothing is open at the router.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter } from 'node:path';
import { bin, install } from 'cloudflared';

export interface Tunnel { address: string; close(): void }

/**
 * An installed cloudflared has priority. If there is none, the npm package gets the official program from GitHub on the first start.
 * The program always starts directly, never through the wrapper of the npm package: On Windows, kill() stops only the wrapper, and the tunnel would stay open.
 */
export async function program(): Promise<{ command: string; path?: string }> {
  if (process.env.CLOUDFLARED_BIN) return { command: process.env.CLOUDFLARED_BIN };
  // npm puts node_modules/.bin first. That folder has only the wrapper, not the installed program.
  const path = (process.env.PATH ?? '').split(delimiter).filter(p => !p.includes('node_modules')).join(delimiter);
  if (spawnSync('cloudflared', ['--version'], { stdio: 'ignore', env: { ...process.env, PATH: path } }).status === 0) return { command: 'cloudflared', path };
  if (!existsSync(bin)) { console.log('  cloudflared fehlt noch. Das npm-Paket lädt es jetzt einmalig von GitHub …'); await install(bin); }
  return { command: bin };
}

export async function startTunnel(o: { port: number; namedAddress: string | null; token?: string; onDrop: (reason: string) => void; timeoutMs?: number }): Promise<Tunnel> {
  const p = await program();
  const args = o.namedAddress ? ['tunnel', '--no-autoupdate', 'run'] : ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${o.port}`];
  // The token goes through the environment, not the command line. There each process could read it.
  const child: ChildProcess = spawn(p.command, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, ...(p.path ? { PATH: p.path } : {}), ...(o.token ? { TUNNEL_TOKEN: o.token } : {}) } });

  // When the program ends, no tunnel can stay open, also not one that still waits.
  const killChild = () => { child.kill(); }; process.once('exit', killChild); child.once('exit', () => process.off('exit', killChild));

  return new Promise((ok, fail) => {
    let address = o.namedAddress, up = false, settled = false, closed = false, tail = '';
    const deadline = setTimeout(() => { if (!settled) { settled = true; closed = true; child.kill(); fail(new Error(`Der Tunnel kam nicht zustande.\n${tail}`)); } }, o.timeoutMs ?? 120_000);
    const check = () => { if (address && up && !settled) { settled = true; clearTimeout(deadline); ok({ address, close() { closed = true; child.kill(); } }); } };
    const read = (b: Buffer) => {
      const s = b.toString(); tail = (tail + s).slice(-1500);
      address ??= /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(s)?.[0] ?? null;
      if (/Registered tunnel connection/i.test(s)) up = true;
      check();
    };
    child.stdout?.on('data', read); child.stderr?.on('data', read);
    child.on('error', e => { if (!settled) { settled = true; clearTimeout(deadline); fail(e); } });
    child.on('exit', code => {
      if (!settled) { settled = true; clearTimeout(deadline); fail(new Error(`cloudflared hat sich beendet (Code ${code}).\n${tail}`)); }
      else if (!closed) o.onDrop(`cloudflared hat sich beendet (Code ${code}).`);
    });
  });
}

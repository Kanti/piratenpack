// ./start.sh live and live.cmd: keeps the game up to date. This process holds the tunnel and looks at the repo. The game runs as its child.
// When there are new commits, only the child restarts, never during a race. Address, QR codes and keys stay the same.
import { execFile, fork, spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openUrl } from './browser.ts';
import { settings, randomKey } from './settings.ts';
import { watchTunnel } from './tunnel-watch.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), MAIN = fileURLToPath(new URL('./main.ts', import.meta.url));
const INTERVAL = Math.max(2, Number(process.env.PARTYBOX_LIVE_SECONDS) || 15) * 1000;
/** These files belong to this process. A new version of them needs a restart by hand. */
const SELF = /^src\/server\/(live|tunnel-watch|tunnel|reachable)\.ts$/;
const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));
const clock = () => new Date().toLocaleTimeString('de');

function git(...args: string[]): Promise<string> {
  return new Promise((ok, reject) => execFile('git', args, { cwd: ROOT, timeout: 60_000, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }, (f, stdout, stderr) => f ? reject(new Error((stderr || f.message).trim().split('\n').at(-1))) : ok(stdout.trim())));
}
const npm = () => new Promise<void>((ok, reject) => spawn('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' }).on('error', reject).on('exit', c => c ? reject(new Error('npm install ist fehlgeschlagen.')) : ok()));

/** Gets new commits. Returns the current commit and, if something is stuck, the reason. */
async function pull(): Promise<{ head: string; reason: string }> {
  let reason = '';
  try { await git('fetch', '--quiet'); if (Number(await git('rev-list', '--count', 'HEAD..@{u}')) > 0) await git('merge', '--ff-only', '--quiet', '@{u}'); }
  catch (f) { reason = (f as Error).message; }
  return { head: await git('rev-parse', 'HEAD'), reason };
}

export async function live(): Promise<void> {
  const e = settings(process.env, process.argv.slice(2).filter(a => a !== '--live'));
  try { await git('rev-parse', '--abbrev-ref', '@{u}'); } catch { throw new Error('Der Live-Start braucht den Ordner so, wie git clone ihn anlegt. Hier fehlt Git oder der Bezug zu GitHub.'); }
  // The same keys for each restart: Thus TV and phones stay valid.
  const childEnv = { ...process.env, PARTYBOX_CHILD: '1', PARTYBOX_PASSWORD: e.hostKey, PARTYBOX_ROOM: `${randomKey(4)}.${randomKey()}` };
  let child: ChildProcess | null = null, address: string | null = null, hint = 'Der Tunnel wird aufgebaut …', ended = false;
  const send = () => { if (child?.connected) child.send({ t: 'address', a: address, h: hint }); };

  const startChild = () => new Promise<boolean>(ok => {
    const k = child = fork(MAIN, process.argv.slice(2).filter(a => a !== '--live'), { cwd: ROOT, env: childEnv, windowsHide: true }); let ready = false;
    k.on('message', (m: { t?: string }) => { if (m.t === 'ready') { ready = true; send(); ok(true); } else if (m.t === 'end') end(); });
    k.on('exit', () => { if (child === k) child = null; if (!ready) ok(false); });
  });
  const stopChild = async () => { const k = child; if (!k) return; const gone = new Promise(ok => k.once('exit', ok)); k.send({ t: 'leave' }); await gone; };

  let head = (await pull()).head; const firstStart = await startChild();
  if (!firstStart) throw new Error('Das Spiel startet nicht. Die Meldung steht weiter oben.');
  const watch = e.tunnel === 'off' ? null : watchTunnel(e, e.port, (a, h) => { address = a; hint = h; send(); });
  const end = () => { if (ended) return; ended = true; watch?.close(); setTimeout(() => process.exit(0), child ? 1800 : 100); };
  process.on('SIGINT', end); process.on('SIGTERM', () => { child?.kill(); end(); }); process.on('SIGHUP', end);
  const tv = `http://localhost:${e.port}/tv#g=${encodeURIComponent(e.hostKey)}`;
  console.log(`\n  🏴‍☠️  Piratenpack live\n\n  Das Spiel hält sich selbst aktuell. Alle ${INTERVAL / 1000} Sekunden schaue ich ins Repo. Lass dieses Fenster offen.\n  TV-Ansicht (nur auf diesem Laptop öffnen): ${tv}\n\n  ${clock()}  Es läuft ${await git('log', '-1', '--format=%h %s')}\n`);
  if (!process.env.PARTYBOX_NO_BROWSER) openUrl(tv);

  let stuck = '', crashes = 0;
  for (; !ended;) {
    await pause(INTERVAL); if (ended) return;
    const fresh = await pull().catch(f => ({ head, reason: (f as Error).message }));
    if (fresh.reason !== stuck) { stuck = fresh.reason; console.log(stuck ? `  ${clock()}  Neue Fassungen kommen gerade nicht an: ${stuck}` : `  ${clock()}  Neue Fassungen kommen wieder an.`); }
    if (fresh.head === head) { if (!child && crashes++ < 3) { console.log(`  ${clock()}  Das Spiel ist abgestürzt und startet neu.`); await startChild(); } continue; }
    const files = (await git('diff', '--name-only', head, fresh.head).catch(() => 'src/')).split('\n'); head = fresh.head; crashes = 0;
    const what = await git('log', '-1', '--format=%h %s'), matters = files.some(d => d.startsWith('src/') || d.startsWith('package'));
    if (!matters) { console.log(`  ${clock()}  Neu: ${what}. Das Spiel selbst hat sich nicht geändert.`); continue; }
    console.log(`  ${clock()}  Neu: ${what}. Das Spiel startet neu, sobald kein Rennen läuft …`);
    await stopChild(); if (ended) return;
    if (files.some(d => d === 'package-lock.json')) await npm().catch(f => console.log(`  ${(f as Error).message}`));
    console.log(await startChild() ? `  ${clock()}  Es läuft ${what}` : `  ${clock()}  Diese Fassung startet nicht. Ich warte auf die nächste.`);
    if (!child) crashes = 9;
    if (files.some(d => SELF.test(d))) console.log('  Auch das Fenster hier hat eine neue Fassung. Sie wirkt, wenn du das nächste Mal startest.');
  }
}

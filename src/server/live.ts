// ./start.sh live and live.cmd: keeps the game up to date. This process holds the tunnel and looks at the repo. The game runs as its child.
// When there are new commits, only the child restarts, never during a race. Address, QR codes and keys stay the same.
// On the server the container runs the same command. There it follows the branch exactly and goes back when a version does not start.
import { execFile, fork, spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openUrl } from './browser.ts';
import { settings, randomKey } from './settings.ts';
import { watchTunnel } from './tunnel-watch.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), MAIN = fileURLToPath(new URL('./main.ts', import.meta.url));
const INTERVAL = Math.max(2, Number(process.env.PARTYBOX_LIVE_SECONDS) || 15) * 1000;
/** These files belong to this process. A new version of them needs a restart of this process. */
const SELF = /^src\/server\/(live|tunnel-watch|tunnel|reachable)\.ts$/;
const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));
const say = (text: string) => console.log(`  ${new Date().toLocaleTimeString('de')}  ${text}`);

function git(...args: string[]): Promise<string> {
  return new Promise((ok, reject) => execFile('git', args, { cwd: ROOT, timeout: 60_000, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }, (f, stdout, stderr) => f ? reject(new Error((stderr || f.message).trim().split('\n').at(-1))) : ok(stdout.trim())));
}
const npm = () => new Promise<void>((ok, reject) => spawn('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' }).on('error', reject).on('exit', c => c ? reject(new Error('npm install ist fehlgeschlagen.')) : ok()));
const changed = async (a: string, b: string) => (await git('diff', '--name-only', a, b).catch(() => 'src/\npackage-lock.json')).split('\n');

/** Gets new commits. Returns the current commit and, if something is stuck, the reason. */
async function pull(head: string, exact: boolean): Promise<{ head: string; reason: string }> {
  try {
    await git('fetch', '--quiet');
    if (exact) { const next = await git('rev-parse', '@{u}'); if (next !== head) await git('reset', '--hard', '--quiet', next); return { head: next, reason: '' }; }
    if (Number(await git('rev-list', '--count', 'HEAD..@{u}')) > 0) await git('merge', '--ff-only', '--quiet', '@{u}');
  } catch (f) { return { head: exact ? head : await git('rev-parse', 'HEAD'), reason: (f as Error).message }; }
  return { head: await git('rev-parse', 'HEAD'), reason: '' };
}

export async function live(): Promise<void> {
  const args = process.argv.slice(2).filter(a => a !== '--live'), e = settings(process.env, args), server = e.mode === 'server';
  try { await git('rev-parse', '--abbrev-ref', '@{u}'); } catch { throw new Error('Der Live-Start braucht den Ordner so, wie git clone ihn anlegt. Hier fehlt Git oder der Bezug zu GitHub.'); }
  // The same keys for each restart: Thus TV and phones stay valid.
  let rooms = server ? '' : `${randomKey(4)}.${randomKey()}`;
  let child: ChildProcess | null = null, address: string | null = null, hint = 'Der Tunnel wird aufgebaut …', ended = false;
  const send = () => { if (!server && child?.connected) child.send({ t: 'address', a: address, h: hint }); };

  const startChild = () => new Promise<boolean>(ok => {
    const k = child = fork(MAIN, args, { cwd: ROOT, env: { ...process.env, PARTYBOX_CHILD: '1', PARTYBOX_PASSWORD: e.hostKey, PARTYBOX_ROOMS: rooms }, windowsHide: true }); let ready = false;
    const deadline = setTimeout(() => k.kill(), 60_000);
    k.on('message', (m: { t?: string; rooms?: string }) => { if (m.t === 'ready') { ready = true; clearTimeout(deadline); send(); ok(true); } else if (m.t === 'rooms') rooms = m.rooms ?? ''; else if (m.t === 'end') end(); });
    k.on('exit', () => { clearTimeout(deadline); if (child === k) child = null; if (!ready) ok(false); });
  });
  const stopChild = async () => { const k = child; if (!k) return; const gone = new Promise(ok => k.once('exit', ok)); k.send({ t: 'leave' }); await gone; };
  const install = async (files: string[]) => { if (files.includes('package-lock.json')) await npm().catch(f => console.log(`  ${(f as Error).message}`)); };

  const before = await git('rev-parse', 'HEAD'); let head = (await pull(before, server)).head;
  if (head !== before) await install(await changed(before, head));
  if (!await startChild()) throw new Error('Das Spiel startet nicht. Die Meldung steht weiter oben.');
  const watch = e.tunnel === 'off' ? null : watchTunnel(e, e.port, (a, h) => { address = a; hint = h; send(); });
  const end = () => { if (ended) return; ended = true; watch?.close(); setTimeout(() => process.exit(0), child ? 1800 : 100); };
  process.on('SIGINT', end); process.on('SIGTERM', () => { child?.kill(); end(); }); process.on('SIGHUP', end);
  const tv = server ? `${e.address}/tv` : `http://localhost:${e.port}/tv#g=${encodeURIComponent(e.hostKey)}`;
  console.log(`\n  🏴‍☠️  Piratenpack live\n\n  Das Spiel hält sich selbst aktuell. Alle ${INTERVAL / 1000} Sekunden schaue ich ins Repo.${server ? '' : ' Lass dieses Fenster offen.'}\n  TV-Ansicht${server ? '' : ' (nur auf diesem Laptop öffnen)'}: ${tv}\n`);
  say(`Es läuft ${await git('log', '-1', '--format=%h %s')}\n`);
  if (!server && !process.env.PARTYBOX_NO_BROWSER) openUrl(tv);

  // head: the last commit that we saw. good: the last commit that started. disk: the commit that the folder has now.
  let stuck = '', crashes = 0, stale = false, good = head, disk = head;
  for (; !ended;) {
    await pause(INTERVAL); if (ended) return;
    // The container starts this process again. This waits until no party is open, because the room keys are only in this process.
    if (server && stale && !rooms) { say('Auch der Live-Start hat eine neue Fassung und startet neu.'); await stopChild(); process.exit(0); }
    const fresh = await pull(head, server).catch(f => ({ head, reason: (f as Error).message }));
    if (fresh.reason !== stuck) { stuck = fresh.reason; say(stuck ? `Neue Fassungen kommen gerade nicht an: ${stuck}` : 'Neue Fassungen kommen wieder an.'); }
    if (fresh.head === head) {
      if (!child && crashes++ < 3) { say('Das Spiel ist abgestürzt und startet neu.'); await startChild(); }
      else if (!child && server) throw new Error('Das Spiel stürzt immer wieder ab.');   // The container starts this process again.
      continue;
    }
    const files = await changed(disk, fresh.head); head = disk = fresh.head; crashes = 0;
    const what = await git('log', '-1', '--format=%h %s');
    if (!files.some(d => d.startsWith('src/') || d.startsWith('package'))) { say(`Neu: ${what}. Das Spiel selbst hat sich nicht geändert.`); continue; }
    say(`Neu: ${what}. Das Spiel startet neu, sobald kein Rennen läuft …`);
    await stopChild(); if (ended) return;
    await install(files);
    if (await startChild()) { good = head; say(`Es läuft ${what}`); }
    else if (server) { say('Diese Fassung startet nicht. Ich nehme wieder die letzte, die lief.'); await git('reset', '--hard', '--quiet', good); disk = good; await install(files); await startChild(); }
    else { say('Diese Fassung startet nicht. Ich warte auf die nächste.'); crashes = 9; }
    if (files.some(d => SELF.test(d))) { stale = true; if (!server) console.log('  Auch das Fenster hier hat eine neue Fassung. Sie wirkt, wenn du das nächste Mal startest.'); }
  }
}

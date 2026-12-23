import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
type M = Record<string, any>;
const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));
const freePort = () => new Promise<number>(ok => { const s = createServer().listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); });

test('On the server a push goes live by itself, the party continues, and a broken version changes nothing', { timeout: 60_000, skip: process.platform === 'win32' }, async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'piratenpack-')), origin = join(tmp, 'origin.git'), dev = join(tmp, 'dev'), app = join(tmp, 'app'), port = await freePort();
  const git = (cwd: string, ...a: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...a], { cwd, stdio: 'pipe' });
  const push = (file: string, change: (s: string) => string) => { const f = join(dev, file); writeFileSync(f, change(readFileSync(f, 'utf8'))); git(dev, 'commit', '-qam', `Change ${file}`); git(dev, 'push', '-q'); };
  git(tmp, 'init', '-q', '--bare', origin); git(tmp, 'clone', '-q', origin, dev);
  for (const f of ['src', 'package.json', 'package-lock.json', 'tsconfig.json', '.gitignore']) cpSync(join(ROOT, f), join(dev, f), { recursive: true });
  git(dev, 'add', '-A'); git(dev, 'commit', '-qm', 'First'); git(dev, 'push', '-q', '-u', 'origin', 'HEAD:main'); git(tmp, 'clone', '-q', origin, app); symlinkSync(join(ROOT, 'node_modules'), join(app, 'node_modules'));

  let log = '';
  const start = () => { const live = spawn(process.execPath, ['--import', 'tsx', 'src/server/main.ts', '--live'], { cwd: app, env: { ...process.env, PORT: String(port), PARTYBOX_MODE: 'server', PARTYBOX_ADDRESS: 'https://party.example.de', PARTYBOX_LIVE_SECONDS: '2' } }); live.stdout.on('data', b => { log += b; }); live.stderr.on('data', b => { log += b; }); return live; }; let live = start();
  const logs = async (text: string, n = 1) => { for (let i = 0; i < 120; i++) { if (log.split(text).length > n) return; await pause(100); } throw new Error(`Missing in the log: ${text}\n${log}`); };
  /** Sends one message and gives the first answers by type. */
  const ask = async (m: M, ...types: string[]): Promise<M[]> => {
    const w = new WebSocket(`ws://localhost:${port}/ws`, { origin: `http://localhost:${port}` }), all: M[] = []; w.on('message', b => all.push(JSON.parse(String(b)))); w.on('open', () => w.send(JSON.stringify(m))); w.on('error', () => { });
    for (let i = 0; i < 50; i++) { const found = types.map(t => all.find(q => q.t === t)); if (found.every(Boolean)) { w.close(); return found as M[]; } await pause(50); } throw new Error(`No answer: ${JSON.stringify(all)}`);
  };
  try {
    await logs('Es läuft');
    const [room] = await ask({ t: 'tv' }, 'room'), q = new URLSearchParams(room!.address.split('#')[1]), hello = { t: 'hello', room: q.get('r'), key: q.get('k'), device: 'a'.repeat(32), name: 'Anna' };
    const [, first] = await ask(hello, 'welcome', 'version');
    assert.ok(![q.get('k')!, room!.host].some(s => log.includes(s)), 'The keys are not in the log');

    push('src/phone/index.html', s => s.replace('<body', '<!-- new --><body')); await logs('Es läuft', 2);
    const [, second] = await ask(hello, 'welcome', 'version'); assert.notEqual(second!.f, first!.f);
    const [again] = await ask({ t: 'tv', room: room!.code, host: room!.host }, 'room'); assert.equal(again!.address, room!.address);

    push('src/server/room.ts', s => `throw new Error('broken');\n${s}`); await logs('Diese Fassung startet nicht');
    for (let i = 0; i < 50 && !await fetch(`http://localhost:${port}/health`).then(r => r.ok, () => false); i++) await pause(100);
    const [, third] = await ask(hello, 'welcome', 'version'); assert.equal(third!.f, second!.f);

    push('src/server/room.ts', s => s.replace("throw new Error('broken');", '// fixed')); await logs('Es läuft', 3); await ask(hello, 'welcome');

    // An evening runs. The update waits for its end, and when the whole container starts again, the evening is still there.
    const player = new WebSocket(`ws://localhost:${port}/ws`, { origin: `http://localhost:${port}` }); player.on('error', () => { }); await new Promise(ok => player.once('open', ok)); player.send(JSON.stringify(hello)); await pause(200);
    const w = new WebSocket(`ws://localhost:${port}/ws`, { origin: `http://localhost:${port}` }); w.on('error', () => { }); await new Promise(ok => w.once('open', ok)); w.send(JSON.stringify({ t: 'tv', room: room!.code, host: room!.host })); await pause(200); w.send(JSON.stringify({ t: 'go', from: 'wheel' })); await pause(300);
    push('src/phone/index.html', s => s.replace('<body', '<!-- newer --><body')); await logs('sobald kein Abend läuft', 4); await pause(1000); assert.equal(w.readyState, 1, 'The evening goes on'); assert.ok(readdirSync(join(app, 'data')).some(f => f.startsWith('party-')));
    const gone = new Promise(ok => live.once('exit', ok)); live.kill('SIGTERM'); await gone; player.terminate(); w.terminate(); live = start(); await logs('Es läuft', 4); const [phase] = await ask({ t: 'tv', room: room!.code, host: room!.host }, 'phase'); assert.equal(phase!.phase, 'lobby'); assert.match(log, /eine Party geht weiter/); await ask(hello, 'welcome');
  } finally { live.kill('SIGTERM'); await new Promise(ok => live.once('exit', ok)); rmSync(tmp, { recursive: true, force: true }); }
});

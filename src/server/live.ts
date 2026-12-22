// ./start.sh live und live.cmd: hält das Spiel aktuell. Dieser Prozess hält den Tunnel und schaut ins Repo, das Spiel selbst läuft als Kind.
// Gibt es neue Commits, startet nur das Kind neu, nie mitten in einem Rennen. Adresse, QR-Codes und Schlüssel bleiben gleich.
import { execFile, fork, spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { oeffne } from './browser.ts';
import { einstellungen, schluessel } from './einstellungen.ts';
import { bewacheTunnel } from './tunnelwache.ts';

const WURZEL = fileURLToPath(new URL('../../', import.meta.url)), MAIN = fileURLToPath(new URL('./main.ts', import.meta.url));
const TAKT = Math.max(2, Number(process.env.PARTYBOX_LIVE_SEKUNDEN) || 15) * 1000;
/** Diese Dateien gehören zu diesem Prozess selbst. Eine neue Fassung wirkt erst, wenn man es neu startet. */
const SELBST = /^src\/server\/(live|tunnelwache|tunnel|erreichbar)\.ts$/;
const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));
const uhr = () => new Date().toLocaleTimeString('de');

function git(...args: string[]): Promise<string> {
  return new Promise((ok, nein) => execFile('git', args, { cwd: WURZEL, timeout: 60_000, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }, (f, aus, fehler) => f ? nein(new Error((fehler || f.message).trim().split('\n').at(-1))) : ok(aus.trim())));
}
const npm = () => new Promise<void>((ok, nein) => spawn('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: WURZEL, stdio: 'inherit', shell: process.platform === 'win32' }).on('error', nein).on('exit', c => c ? nein(new Error('npm install ist fehlgeschlagen.')) : ok()));

/** Holt neue Commits. Liefert den aktuellen Stand und, wenn etwas klemmt, den Grund. */
async function hole(): Promise<{ stand: string; grund: string }> {
  let grund = '';
  try { await git('fetch', '--quiet'); if (Number(await git('rev-list', '--count', 'HEAD..@{u}')) > 0) await git('merge', '--ff-only', '--quiet', '@{u}'); }
  catch (f) { grund = (f as Error).message; }
  return { stand: await git('rev-parse', 'HEAD'), grund };
}

export async function live(): Promise<void> {
  const e = einstellungen(process.env, process.argv.slice(2).filter(a => a !== '--live'));
  try { await git('rev-parse', '--abbrev-ref', '@{u}'); } catch { throw new Error('Der Live-Start braucht den Ordner so, wie git clone ihn anlegt. Hier fehlt Git oder der Bezug zu GitHub.'); }
  // Dieselben Schlüssel für jeden Neustart: So bleiben Fernseher und Handys gültig.
  const umgebung = { ...process.env, PARTYBOX_KIND: '1', PARTYBOX_PASSWORT: e.gastgeberSchluessel, PARTYBOX_RAUM: `${schluessel(4)}.${schluessel()}` };
  let kind: ChildProcess | null = null, adresse: string | null = null, hinweis = 'Der Tunnel wird aufgebaut …', amEnde = false;
  const sende = () => { if (kind?.connected) kind.send({ t: 'adresse', a: adresse, h: hinweis }); };

  const starte = () => new Promise<boolean>(ok => {
    const k = kind = fork(MAIN, process.argv.slice(2).filter(a => a !== '--live'), { cwd: WURZEL, env: umgebung, windowsHide: true }); let bereit = false;
    k.on('message', (m: { t?: string }) => { if (m.t === 'bereit') { bereit = true; sende(); ok(true); } else if (m.t === 'ende') ende(); });
    k.on('exit', () => { if (kind === k) kind = null; if (!bereit) ok(false); });
  });
  const beende = async () => { const k = kind; if (!k) return; const weg = new Promise(ok => k.once('exit', ok)); k.send({ t: 'geh' }); await weg; };

  let stand = (await hole()).stand; const erster = await starte();
  if (!erster) throw new Error('Das Spiel startet nicht. Die Meldung steht weiter oben.');
  const wache = e.tunnel === 'aus' ? null : bewacheTunnel(e, e.port, (a, h) => { adresse = a; hinweis = h; sende(); });
  const ende = () => { if (amEnde) return; amEnde = true; wache?.zu(); setTimeout(() => process.exit(0), kind ? 1800 : 100); };
  process.on('SIGINT', ende); process.on('SIGTERM', () => { kind?.kill(); ende(); }); process.on('SIGHUP', ende);
  const tv = `http://localhost:${e.port}/tv#g=${encodeURIComponent(e.gastgeberSchluessel)}`;
  console.log(`\n  🏴‍☠️  Piratenpack live\n\n  Das Spiel hält sich selbst aktuell. Alle ${TAKT / 1000} Sekunden schaue ich ins Repo. Lass dieses Fenster offen.\n  TV-Ansicht (nur auf diesem Laptop öffnen): ${tv}\n\n  ${uhr()}  Es läuft ${await git('log', '-1', '--format=%h %s')}\n`);
  if (!process.env.PARTYBOX_KEIN_BROWSER) oeffne(tv);

  let klemmt = '', abstuerze = 0;
  for (; !amEnde;) {
    await pause(TAKT); if (amEnde) return;
    const neu = await hole().catch(f => ({ stand, grund: (f as Error).message }));
    if (neu.grund !== klemmt) { klemmt = neu.grund; console.log(klemmt ? `  ${uhr()}  Neue Fassungen kommen gerade nicht an: ${klemmt}` : `  ${uhr()}  Neue Fassungen kommen wieder an.`); }
    if (neu.stand === stand) { if (!kind && abstuerze++ < 3) { console.log(`  ${uhr()}  Das Spiel ist abgestürzt und startet neu.`); await starte(); } continue; }
    const dateien = (await git('diff', '--name-only', stand, neu.stand).catch(() => 'src/')).split('\n'); stand = neu.stand; abstuerze = 0;
    const was = await git('log', '-1', '--format=%h %s'), betrifft = dateien.some(d => d.startsWith('src/') || d.startsWith('package'));
    if (!betrifft) { console.log(`  ${uhr()}  Neu: ${was}. Das Spiel selbst hat sich nicht geändert.`); continue; }
    console.log(`  ${uhr()}  Neu: ${was}. Das Spiel startet neu, sobald kein Rennen läuft …`);
    await beende(); if (amEnde) return;
    if (dateien.some(d => d === 'package-lock.json')) await npm().catch(f => console.log(`  ${(f as Error).message}`));
    console.log(await starte() ? `  ${uhr()}  Es läuft ${was}` : `  ${uhr()}  Diese Fassung startet nicht. Ich warte auf die nächste.`);
    if (!kind) abstuerze = 9;
    if (dateien.some(d => SELBST.test(d))) console.log('  Auch das Fenster hier hat eine neue Fassung. Sie wirkt, wenn du das nächste Mal startest.');
  }
}

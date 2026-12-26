import { existsSync, statSync } from 'node:fs';
import { openUrl } from './browser.ts';
import { settings, writeRooms } from './settings.ts';
import { inRace, startControl } from './control.ts';
import { startServer, type Partybox } from './server.ts';
import { note } from './logbook.ts';
import { LiveVoice } from './voice/voice.ts';
import type { Phase } from '../shared/protocol.ts';
import { wslHidden } from './wifi.ts';

const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));

/** Two simulated phones and two practice boats run two races through the real entrance. The result goes to measurements.txt. */
async function selfTest(box: Partybox): Promise<void> {
  console.log('  Selbsttest: Lass das TV-Fenster offen und sichtbar. Er dauert etwa fünf Minuten.\n');
  const waitFor = async (what: string, f: () => boolean, s: number) => { for (let i = 0; i < s * 5; i++) { if (f()) return; await pause(200); } throw new Error(`Selbsttest abgebrochen: ${what}`); };
  const room = () => [...box.rooms.values()].find(r => r.tv);
  await waitFor('Die TV-Ansicht ist nicht offen.', () => !!room(), 240);
  const r = room()!, a = box.address, phones = () => r.infos().filter(s => s.test && s.here);
  for (let i = 0; i < 2; i++) { r.addTestPhone(a); r.addBot(); await pause(400); }
  await waitFor('Die Testhandys kommen nicht herein.', () => phones().length === 2, 30);
  await waitFor('Es kommen keine Messwerte an. Ist das TV-Fenster sichtbar?', () => phones().every(s => s.ms !== null), 60);
  /** Skips all other chapters until this one */
  const until = async (goal: Phase) => { for (let i = 0; i < 200 && r.state !== goal; i++) { if (r.state === 'show' || r.state === 'yard') r.skip(null); await pause(700); } if (r.state !== goal) throw new Error(`Selbsttest abgebrochen: „${goal}“ kommt nicht.`); };
  for (let round = 0; round < 2; round++) { r.go(null); await pause(2000); r.skip(null); await until('film'); await waitFor('Das Rennen endet nicht.', () => r.state === 'ending', 280); await until('tavern'); await pause(1000); }
  note('Selbsttest fertig.'); console.log('  Selbsttest fertig. Die Werte stehen in measurements.txt.\n');
}

/** In the live start the game is a child process. The parent gets new versions and then asks for a restart. */
function asChild(box: Partybox): void {
  // The parent keeps the room keys. Thus each party continues after a restart.
  box.onRooms = () => process.send?.({ t: 'rooms', rooms: writeRooms(box.rooms.values()) });
  process.on('message', (m: { t?: string }) => {
    // Leave without a goodbye: Phones and TV think that this is a short failure and connect again.
    if (m.t === 'leave') { const leave = () => { if (inRace(box)) setTimeout(leave, 400); else process.exit(0); }; leave(); }
  });
  process.on('disconnect', () => process.exit(0));
}

/** Is this folder only in the container? A volume is another device than the root of the container. */
function inContainer(dir: string): boolean { try { return existsSync('/.dockerenv') && statSync(dir).dev === statSync('/').dev; } catch { return false; } }

async function main(): Promise<void> {
  if (process.argv.includes('--live')) return (await import('./live.ts')).live();
  // A live start from before the English names cannot talk to this version.
  if (process.env.PARTYBOX_KIND) throw new Error('Der Live-Start selbst hat eine neue Fassung. Beende ihn mit Strg+C und starte ihn neu.');
  const e = settings(), voice = e.voiceDir ? new LiveVoice(e.voiceDir, text => console.log(`  ${text}`)) : null, box = await startServer(e, voice); void voice?.start();
  process.on('exit', () => box.save());   // An update, a crash, or the end of the container
  if (e.mode === 'server' || box.rooms.size) console.log(`  Spielstand: ${e.dataDir ?? 'nur im Arbeitsspeicher'}${box.rooms.size ? `, ${box.rooms.size === 1 ? 'eine Party geht' : `${box.rooms.size} Partys gehen`} weiter` : ''}`);
  if (e.dataDir && inContainer(e.dataDir)) console.log('  Achtung: Dieser Ordner liegt im Container und verschwindet mit ihm. Häng dort ein Volume ein, sonst übersteht kein Abend einen neuen Container.');
  const parent = process.env.PARTYBOX_CHILD === '1' && !!process.send;
  let ended = false;
  const end = async () => { if (ended) return; ended = true; await Promise.race([box.close(), new Promise(ok => setTimeout(ok, 1500))]); process.exit(0); };
  process.on('SIGINT', end); process.on('SIGTERM', end); process.on('SIGHUP', end); // SIGHUP comes on Windows when somebody closes the window
  let races = 0;
  if (e.mode === 'laptop') {
    note(`Start. ${process.platform}, Node ${process.versions.node}, WLAN: ${box.wifi ? `bereit über „${box.wifi.name}“` : e.wifi ? 'kein Netz gefunden' : 'aus'}`);
    box.onResult = (players, list, picture) => { races++; if (picture) note(`Rennen ${races}: TV zeichnet ${picture.fps} Bilder pro Sekunde mit ${picture.lines} Zeilen, ${list.length} Boote`); for (const s of players) if (!s.bot && s.ms !== null) note(`Rennen ${races}: ${s.test ? s.name : 'echtes Handy'}, Median ${s.ms} ms, 95 % unter ${s.ms95} ms, Platz ${list.find(p => p.id === s.id)?.place ?? '-'} von ${list.length}`); };
    if (process.argv.includes('--self-test')) selfTest(box).catch(f => { note((f as Error).message); console.error(`\n  ${(f as Error).message}\n`); });
  }
  if (parent) asChild(box);
  if (e.controlPort) await startControl(box, e.controlPort);

  if (parent) { process.send!({ t: 'ready' }); return; }
  if (e.mode === 'server') { console.log(`Piratenpack läuft auf Port ${box.port}. Lobby starten: ${e.address}`); return; }

  const tv = `http://localhost:${box.port}/tv`;
  console.log(`\n  🏴‍☠️  Piratenpack\n\n  TV-Ansicht auf diesem Laptop: ${tv}\n  Beenden mit Strg+C.\n`);
  if (box.wifi) console.log(`  Handys kommen über das WLAN herein: ${box.address}\n  Fragt Windows nach der Firewall, dann erlaube den Zugriff.\n`);
  else if (e.wifi && wslHidden()) console.log('  Die WSL ist im WLAN nicht zu sehen, darum kommen keine Handys herein. In der README steht unter „WSL“, wie du das änderst.\n');
  else if (e.wifi) console.log('  Kein WLAN gefunden, darum kommen keine Handys herein. Eine feste IP geht mit PARTYBOX_WIFI=192.168.x.y.\n');
  if (!process.env.PARTYBOX_NO_BROWSER) openUrl(tv);
}

main().catch(f => { console.error(`\n  ${(f as Error).message}\n`); process.exit(1); });

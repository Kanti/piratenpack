import { openUrl } from './browser.ts';
import { settings } from './settings.ts';
import { startServer, type Partybox } from './server.ts';
import { note } from './logbook.ts';
import { wslHidden } from './wifi.ts';
import { watchTunnel } from './tunnel-watch.ts';

const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));

/** Two simulated phones and two practice boats run two races through the real tunnel. The result goes to measurements.txt. */
async function selfTest(box: Partybox): Promise<void> {
  console.log('  Selbsttest: Lass das TV-Fenster offen und sichtbar. Er dauert etwa drei Minuten, dazu kommt die Wartezeit auf die Adresse.\n');
  const waitFor = async (what: string, f: () => boolean, s: number) => { for (let i = 0; i < s * 5; i++) { if (f()) return; await pause(200); } throw new Error(`Selbsttest abgebrochen: ${what}`); };
  const room = () => [...box.rooms.values()].find(r => r.tv);
  await waitFor('Die TV-Ansicht ist nicht offen.', () => !!room(), 240);
  await waitFor('Die Tunnel-Adresse wurde nicht erreichbar.', () => !!box.address, 2400);
  const r = room()!, a = box.address!, phones = () => r.infos().filter(s => s.test && s.here);
  for (let i = 0; i < 2; i++) { r.addTestPhone(a); r.addBot(); await pause(400); }
  await waitFor('Die Testhandys kommen nicht durch den Tunnel.', () => phones().length === 2, 30);
  await waitFor('Es kommen keine Messwerte an. Ist das TV-Fenster sichtbar?', () => phones().every(s => s.ms !== null), 60);
  for (let round = 0; round < 2; round++) { r.go(null); await pause(1000); await waitFor('Das Rennen endet nicht.', () => r.state === 'result', 240); await pause(4000); }
  note('Selbsttest fertig.'); console.log('  Selbsttest fertig. Die Werte stehen in measurements.txt.\n');
}

/** In the live start the game is a child process. The parent holds the tunnel, gets new versions and then asks for a restart. */
function asChild(box: Partybox): void {
  // The parent keeps the room keys. Thus each party continues after a restart.
  box.onRooms = () => process.send?.({ t: 'rooms', rooms: [...box.rooms.values()].map(r => `${r.code}.${r.key}`).join(',') });
  const inRace = () => [...box.rooms.values()].some(r => r.state === 'countdown' || r.state === 'race');
  process.on('message', (m: { t?: string; a?: string | null; h?: string }) => {
    if (m.t === 'address') box.setAddress(m.a ?? null, m.h ?? '');
    // Leave without a goodbye: Phones and TV think that this is a short failure and connect again.
    else if (m.t === 'leave') { const leave = () => { if (inRace()) setTimeout(leave, 400); else process.exit(0); }; leave(); }
  });
  process.on('disconnect', () => process.exit(0));
}

async function main(): Promise<void> {
  if (process.argv.includes('--live')) return (await import('./live.ts')).live();
  // A live start from before the English names cannot talk to this version.
  if (process.env.PARTYBOX_KIND) throw new Error('Der Live-Start selbst hat eine neue Fassung. Beende ihn mit Strg+C und starte ihn neu.');
  const e = settings(), box = await startServer(e);
  const parent = process.env.PARTYBOX_CHILD === '1' && !!process.send;
  let watch: { close(): void } | null = null, ended = false;
  const end = async () => { if (ended) return; ended = true; watch?.close(); await Promise.race([box.close(), new Promise(ok => setTimeout(ok, 1500))]); process.exit(0); };
  process.on('SIGINT', end); process.on('SIGTERM', end); process.on('SIGHUP', end); // SIGHUP comes on Windows when somebody closes the window
  let races = 0;
  if (e.mode === 'laptop') {
    note(`Start. ${process.platform}, Node ${process.versions.node}, Tunnel: ${e.tunnel}, WLAN: ${box.wifi ? `bereit über „${box.wifi.name}“` : e.wifi ? 'kein Netz gefunden' : 'aus'}`);
    box.onResult = (players, list) => { races++; for (const s of players) if (!s.bot && s.ms !== null) note(`Rennen ${races}: ${s.test ? s.name : 'echtes Handy'}${s.via ? ` über ${s.via === 'wifi' ? 'WLAN' : 'Tunnel'}` : ''}, Median ${s.ms} ms, 95 % unter ${s.ms95} ms, Platz ${list.find(p => p.id === s.id)?.place ?? '-'} von ${list.length}`); };
    if (process.argv.includes('--self-test')) selfTest(box).catch(f => { note((f as Error).message); console.error(`\n  ${(f as Error).message}\n`); });
  }
  box.onEnd = () => { console.log('\n  Party beendet. Der Tunnel ist zu, die Adresse ist tot.'); process.send?.({ t: 'end' }); void end(); };
  if (parent) asChild(box);

  if (parent) { process.send!({ t: 'ready' }); return; }
  if (e.mode === 'server') { console.log(`Piratenpack läuft auf Port ${box.port}. TV-Ansicht: ${e.address}/tv`); return; }

  const tv = `http://localhost:${box.port}/tv#g=${encodeURIComponent(e.hostKey)}`;
  console.log(`\n  🏴‍☠️  Piratenpack: Riff-Slalom\n\n  TV-Ansicht (nur auf diesem Laptop öffnen, der Link enthält den Gastgeber-Schlüssel):\n  ${tv}\n`);
  if (box.wifi) console.log(`  Im WLAN geht es sofort: Der linke QR-Code führt zu ${box.wifi.address}\n  Fragt Windows nach der Firewall, dann erlaube den Zugriff. Sonst kommt kein Handy über das WLAN herein.\n`);
  else if (e.wifi && wslHidden()) console.log('  Die WSL ist im WLAN nicht zu sehen, darum gibt es nur den QR-Code über Cloudflare. In der README steht unter „WSL“, wie du das änderst.\n');
  else if (e.wifi) console.log('  Kein WLAN gefunden. Es bleibt beim Weg über Cloudflare. Eine feste IP geht mit PARTYBOX_WIFI=192.168.x.y.\n');
  if (!process.env.PARTYBOX_NO_BROWSER) openUrl(tv);
  if (e.tunnel === 'off') { console.log('  Ohne Tunnel: Handys kommen so nicht dazu. Öffne den Link vom QR-Code im selben Browser und lenke mit den Pfeiltasten.\n'); return; }

  watch = watchTunnel(e, box.port, (a, h) => box.setAddress(a, h));
}

main().catch(f => { console.error(`\n  ${(f as Error).message}\n`); process.exit(1); });

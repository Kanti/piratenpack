import { oeffne } from './browser.ts';
import { einstellungen } from './einstellungen.ts';
import { starteServer, type Partybox } from './server.ts';
import { notiere } from './protokollbuch.ts';
import { wslVersteckt } from './wlan.ts';
import { bewacheTunnel } from './tunnelwache.ts';

const pause = (ms: number) => new Promise(ok => setTimeout(ok, ms));

/** Zwei simulierte Handys und zwei Übungsboote fahren zwei Rennen durch den echten Tunnel. Danach steht das Ergebnis in messwerte.txt. */
async function selbsttest(box: Partybox): Promise<void> {
  console.log('  Selbsttest: Lass das TV-Fenster offen und sichtbar. Er dauert etwa drei Minuten, dazu kommt die Wartezeit auf die Adresse.\n');
  const warte = async (was: string, f: () => boolean, s: number) => { for (let i = 0; i < s * 5; i++) { if (f()) return; await pause(200); } throw new Error(`Selbsttest abgebrochen: ${was}`); };
  const raum = () => [...box.raeume.values()].find(r => r.tv);
  await warte('Die TV-Ansicht ist nicht offen.', () => !!raum(), 240);
  await warte('Die Tunnel-Adresse wurde nicht erreichbar.', () => !!box.adresse, 2400);
  const r = raum()!, a = box.adresse!, handys = () => r.infos().filter(s => s.test && s.da);
  for (let i = 0; i < 2; i++) { r.testhandyDazu(a); r.botDazu(); await pause(400); }
  await warte('Die Testhandys kommen nicht durch den Tunnel.', () => handys().length === 2, 30);
  await warte('Es kommen keine Messwerte an. Ist das TV-Fenster sichtbar?', () => handys().every(s => s.ms !== null), 60);
  for (let runde = 0; runde < 2; runde++) { r.los(null); await pause(1000); await warte('Das Rennen endet nicht.', () => r.stand === 'ergebnis', 240); await pause(4000); }
  notiere('Selbsttest fertig.'); console.log('  Selbsttest fertig. Die Werte stehen in messwerte.txt.\n');
}

/** Im Live-Start läuft das Spiel als Kind. Der Vater hält den Tunnel, holt neue Fassungen und bittet dann um einen Neustart. */
function alsKind(box: Partybox): void {
  const faehrt = () => [...box.raeume.values()].some(r => r.stand === 'countdown' || r.stand === 'spiel');
  process.on('message', (m: { t?: string; a?: string | null; h?: string }) => {
    if (m.t === 'adresse') box.adresseSetzen(m.a ?? null, m.h ?? '');
    // Ohne Abschied: Die Handys und der Fernseher halten das für eine kurze Störung und verbinden sich gleich wieder.
    else if (m.t === 'geh') { const geh = () => { if (faehrt()) setTimeout(geh, 400); else process.exit(0); }; geh(); }
  });
  process.on('disconnect', () => process.exit(0));
}

async function main(): Promise<void> {
  if (process.argv.includes('--live')) return (await import('./live.ts')).live();
  const e = einstellungen(), box = await starteServer(e);
  const vater = process.env.PARTYBOX_KIND === '1' && !!process.send;
  let wache: { zu(): void } | null = null, amEnde = false;
  const ende = async () => { if (amEnde) return; amEnde = true; wache?.zu(); await Promise.race([box.zu(), new Promise(ok => setTimeout(ok, 1500))]); process.exit(0); };
  process.on('SIGINT', ende); process.on('SIGTERM', ende); process.on('SIGHUP', ende); // SIGHUP kommt unter Windows, wenn jemand das Fenster schließt
  let rennen = 0;
  if (e.modus === 'laptop') {
    notiere(`Start. ${process.platform}, Node ${process.versions.node}, Tunnel: ${e.tunnel}, WLAN: ${box.wlan ? `bereit über „${box.wlan.name}“` : e.wlan ? 'kein Netz gefunden' : 'aus'}`);
    box.beiErgebnis = (spieler, liste) => { rennen++; for (const s of spieler) if (!s.bot && s.ms !== null) notiere(`Rennen ${rennen}: ${s.test ? s.name : 'echtes Handy'}${s.weg ? ` über ${s.weg}` : ''}, Median ${s.ms} ms, 95 % unter ${s.ms95} ms, Platz ${liste.find(p => p.id === s.id)?.platz ?? '-'} von ${liste.length}`); };
    if (process.argv.includes('--selbsttest')) selbsttest(box).catch(f => { notiere((f as Error).message); console.error(`\n  ${(f as Error).message}\n`); });
  }
  box.beimEnde = () => { console.log('\n  Party beendet. Der Tunnel ist zu, die Adresse ist tot.'); process.send?.({ t: 'ende' }); void ende(); };
  if (vater) alsKind(box);

  if (vater) { process.send!({ t: 'bereit' }); return; }
  if (e.modus === 'server') { console.log(`Piratenpack läuft auf Port ${box.port}. TV-Ansicht: ${e.adresse}/tv`); return; }

  const tv = `http://localhost:${box.port}/tv#g=${encodeURIComponent(e.gastgeberSchluessel)}`;
  console.log(`\n  🏴‍☠️  Piratenpack: Riff-Slalom\n\n  TV-Ansicht (nur auf diesem Laptop öffnen, der Link enthält den Gastgeber-Schlüssel):\n  ${tv}\n`);
  if (box.wlan) console.log(`  Im WLAN geht es sofort: Der linke QR-Code führt zu ${box.wlan.adresse}\n  Fragt Windows nach der Firewall, dann erlaube den Zugriff. Sonst kommt kein Handy über das WLAN herein.\n`);
  else if (e.wlan && wslVersteckt()) console.log('  Die WSL ist im WLAN nicht zu sehen, darum gibt es nur den QR-Code über Cloudflare. In der README steht unter „WSL“, wie du das änderst.\n');
  else if (e.wlan) console.log('  Kein WLAN gefunden. Es bleibt beim Weg über Cloudflare. Eine feste IP geht mit PARTYBOX_WLAN=192.168.x.y.\n');
  if (!process.env.PARTYBOX_KEIN_BROWSER) oeffne(tv);
  if (e.tunnel === 'aus') { console.log('  Ohne Tunnel: Handys kommen so nicht dazu. Öffne den Link vom QR-Code im selben Browser und lenke mit den Pfeiltasten.\n'); return; }

  wache = bewacheTunnel(e, box.port, (a, h) => box.adresseSetzen(a, h));
}

main().catch(f => { console.error(`\n  ${(f as Error).message}\n`); process.exit(1); });

import { spawn } from 'node:child_process';
import { einstellungen } from './einstellungen.ts';
import { starteServer, type Partybox } from './server.ts';
import { notiere } from './protokollbuch.ts';
import { erreichbar, findeLeitung, hierBekannt } from './erreichbar.ts';
import { starteTunnel, type Tunnel } from './tunnel.ts';

function oeffne(url: string): void {
  const [b, a] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url.replace(/&/g, '^&')]] : ['xdg-open', [url]];
  spawn(b as string, a as string[], { stdio: 'ignore', detached: true }).on('error', () => { }).unref();
}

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

async function main(): Promise<void> {
  const e = einstellungen(), box = await starteServer(e);
  let tunnel: Tunnel | null = null, amEnde = false;
  const ende = async () => { if (amEnde) return; amEnde = true; tunnel?.zu(); await Promise.race([box.zu(), new Promise(ok => setTimeout(ok, 1500))]); process.exit(0); };
  process.on('SIGINT', ende); process.on('SIGTERM', ende); process.on('SIGHUP', ende); // SIGHUP kommt unter Windows, wenn jemand das Fenster schließt
  let rennen = 0;
  if (e.modus === 'laptop') {
    notiere(`Start. ${process.platform}, Node ${process.versions.node}, Tunnel: ${e.tunnel}, WLAN: ${box.wlan ? `bereit über „${box.wlan.name}“` : e.wlan ? 'kein Netz gefunden' : 'aus'}`);
    box.beiErgebnis = (spieler, liste) => { rennen++; for (const s of spieler) if (!s.bot && s.ms !== null) notiere(`Rennen ${rennen}: ${s.test ? s.name : 'echtes Handy'}${s.weg ? ` über ${s.weg}` : ''}, Median ${s.ms} ms, 95 % unter ${s.ms95} ms, Platz ${liste.find(p => p.id === s.id)?.platz ?? '-'} von ${liste.length}`); };
    if (process.argv.includes('--selbsttest')) selbsttest(box).catch(f => { notiere((f as Error).message); console.error(`\n  ${(f as Error).message}\n`); });
  }
  box.beimEnde = () => { console.log('\n  Party beendet. Der Tunnel ist zu, die Adresse ist tot.'); void ende(); };

  if (e.modus === 'server') { console.log(`Piratenpack läuft auf Port ${box.port}. TV-Ansicht: ${e.adresse}/tv`); return; }

  const tv = `http://localhost:${box.port}/tv#g=${e.gastgeberSchluessel}`;
  console.log(`\n  🏴‍☠️  Piratenpack: Riff-Slalom\n\n  TV-Ansicht (nur auf diesem Laptop öffnen, der Link enthält den Gastgeber-Schlüssel):\n  ${tv}\n`);
  if (box.wlan) console.log(`  Im WLAN geht es sofort: Der linke QR-Code führt zu ${box.wlan.adresse}\n  Fragt Windows nach der Firewall, dann erlaube den Zugriff. Sonst kommt kein Handy über das WLAN herein.\n`);
  else if (e.wlan) console.log('  Kein WLAN gefunden. Es bleibt beim Weg über Cloudflare. Eine feste IP geht mit PARTYBOX_WLAN=192.168.x.y.\n');
  if (!process.env.PARTYBOX_KEIN_BROWSER) oeffne(tv);
  if (e.tunnel === 'aus') { console.log('  Ohne Tunnel: Handys kommen so nicht dazu. Öffne den Link vom QR-Code im selben Browser und lenke mit den Pfeiltasten.\n'); return; }

  const aufbauen = async (versuch = 1): Promise<void> => {
    try {
      box.adresseSetzen(null, versuch > 1 ? 'Der Tunnel war weg und wird neu aufgebaut …' : 'Der Tunnel wird aufgebaut …');
      const ab = performance.now(), fest = e.tunnel === 'fest'; let gemeldet = -1;
      const fund = await findeLeitung<Tunnel>({
        oeffne: async weg => {
          const t: Tunnel = await starteTunnel({
            port: box.port, feste: fest ? e.adresse : null, token: process.env.TUNNEL_TOKEN,
            beiAbbruch: g => { weg(g); if (amEnde || tunnel !== t) return; tunnel = null; notiere(g); console.log(`  ${g} Neuer Versuch …`); void aufbauen(2); },
          });
          notiere(`Der Tunnel steht nach ${((performance.now() - ab) / 1000).toFixed(1)} s.`);
          if (!fest) console.log('  Der Tunnel steht. Jetzt muss Cloudflare noch die Adresse freigeben …');
          return t;
        },
        pruefe: a => fest ? Promise.resolve(true) : erreichbar(a), amEnde: () => amEnde,
        melde: sek => {
          const min = Math.floor(sek / 60); if (sek < 8 || min === gemeldet) return; gemeldet = min;
          box.adresseSetzen(null, `Cloudflare gibt die Adresse noch nicht frei. Das dauert zurzeit oft einige Minuten. Lass das Fenster offen.${min ? ` (${min} min)` : ''}`);
          if (min) console.log(`  Die Adresse ist nach ${min} min noch nicht erreichbar. Ich warte weiter. Bitte nicht neu starten, sonst beginnt das Warten von vorn.`);
        },
      });
      if (!fund) return;
      tunnel = fund.leitung; if (amEnde) return tunnel.zu();
      if (!fest) {
        notiere(`Die Adresse ist nach ${fund.sekunden.toFixed(0)} s erreichbar.`);
        if (!await hierBekannt(tunnel.adresse)) { notiere('Das Netz dieses Laptops kennt die Adresse nicht.'); console.log('  Achtung: Das Netz dieses Laptops kennt die Adresse nicht. Vielleicht sperrt es trycloudflare.com. Nimm am Handy dann das Mobilfunknetz.'); }
      }
      console.log(`  Bereit: ${tunnel.adresse}\n  Die QR-Codes auf dem Fernseher enthalten den Party-Schlüssel. Beenden: Knopf im TV-Fenster oder Strg+C.\n`);
      box.adresseSetzen(tunnel.adresse, '');
    } catch (f) {
      if (amEnde) return;
      notiere(`Kein Tunnel, Versuch ${versuch}: ${(f as Error).message.split('\n')[0]}`);
      console.error(`\n  ${(f as Error).message}\n`);
      if (versuch < 4) { setTimeout(() => void aufbauen(versuch + 1), 3000 * versuch); box.adresseSetzen(null, `Der Tunnel klappt noch nicht. Versuch ${versuch + 1} von 4 startet gleich …`); }
      else box.adresseSetzen(null, 'Kein Tunnel möglich. Prüfe das Internet am Laptop. Details stehen im Terminal.');
    }
  };
  await aufbauen();
}

main().catch(f => { console.error(`\n  ${(f as Error).message}\n`); process.exit(1); });

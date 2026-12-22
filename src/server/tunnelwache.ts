// Hält den Tunnel offen: aufbauen, warten, bis die Adresse erreichbar ist, und bei einem Abbruch neu verbinden.
// Weiß nichts vom Spiel. Darum kann das Spiel neu starten, ohne dass sich die Adresse ändert.
import type { Einstellungen } from './einstellungen.ts';
import { erreichbar, findeLeitung, hierBekannt } from './erreichbar.ts';
import { notiere } from './protokollbuch.ts';
import { starteTunnel, type Tunnel } from './tunnel.ts';

/** setze bekommt die Adresse, sobald sie erreichbar ist, und bis dahin einen Hinweis für den Fernseher. */
export function bewacheTunnel(e: Einstellungen, port: number, setze: (adresse: string | null, hinweis: string) => void): { zu(): void } {
  let tunnel: Tunnel | null = null, amEnde = false;

  const aufbauen = async (versuch = 1): Promise<void> => {
    try {
      setze(null, versuch > 1 ? 'Der Tunnel war weg und wird neu aufgebaut …' : 'Der Tunnel wird aufgebaut …');
      const ab = performance.now(), fest = e.tunnel === 'fest'; let gemeldet = -1;
      const fund = await findeLeitung<Tunnel>({
        oeffne: async weg => {
          const t: Tunnel = await starteTunnel({
            port, feste: fest ? e.adresse : null, token: process.env.TUNNEL_TOKEN,
            beiAbbruch: g => { weg(g); if (amEnde || tunnel !== t) return; tunnel = null; notiere(g); console.log(`  ${g} Neuer Versuch …`); void aufbauen(2); },
          });
          notiere(`Der Tunnel steht nach ${((performance.now() - ab) / 1000).toFixed(1)} s.`);
          if (!fest) console.log('  Der Tunnel steht. Jetzt muss Cloudflare noch die Adresse freigeben …');
          return t;
        },
        pruefe: a => fest ? Promise.resolve(true) : erreichbar(a), amEnde: () => amEnde,
        melde: sek => {
          const min = Math.floor(sek / 60); if (sek < 8 || min === gemeldet) return; gemeldet = min;
          setze(null, `Cloudflare gibt die Adresse noch nicht frei. Das dauert zurzeit oft einige Minuten. Lass das Fenster offen.${min ? ` (${min} min)` : ''}`);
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
      setze(tunnel.adresse, '');
    } catch (f) {
      if (amEnde) return;
      notiere(`Kein Tunnel, Versuch ${versuch}: ${(f as Error).message.split('\n')[0]}`);
      console.error(`\n  ${(f as Error).message}\n`);
      if (versuch < 4) { setTimeout(() => void aufbauen(versuch + 1), 3000 * versuch); setze(null, `Der Tunnel klappt noch nicht. Versuch ${versuch + 1} von 4 startet gleich …`); }
      else setze(null, 'Kein Tunnel möglich. Prüfe das Internet am Laptop. Details stehen im Terminal.');
    }
  };
  void aufbauen();
  return { zu() { amEnde = true; tunnel?.zu(); } };
}

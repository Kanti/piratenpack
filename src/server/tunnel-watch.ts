// Keeps the tunnel open: connect, wait until the address is reachable, connect again after a drop.
// Knows nothing about the game. Thus the game can restart while the address stays the same.
import type { Settings } from './settings.ts';
import { reachable, findLine, knownHere } from './reachable.ts';
import { note } from './logbook.ts';
import { startTunnel, type Tunnel } from './tunnel.ts';

/** setAddress gets the address when it is reachable, and before that a hint for the TV. */
export function watchTunnel(e: Settings, port: number, setAddress: (address: string | null, hint: string) => void): { close(): void } {
  let tunnel: Tunnel | null = null, ended = false;

  const connect = async (attempt = 1): Promise<void> => {
    try {
      setAddress(null, attempt > 1 ? 'Der Tunnel war weg und wird neu aufgebaut …' : 'Der Tunnel wird aufgebaut …');
      const since = performance.now(), named = e.tunnel === 'named'; let reported = -1;
      const found = await findLine<Tunnel>({
        open: async drop => {
          const t: Tunnel = await startTunnel({
            port, namedAddress: named ? e.address : null, token: process.env.TUNNEL_TOKEN,
            onDrop: g => { drop(g); if (ended || tunnel !== t) return; tunnel = null; note(g); console.log(`  ${g} Neuer Versuch …`); void connect(2); },
          });
          note(`Der Tunnel steht nach ${((performance.now() - since) / 1000).toFixed(1)} s.`);
          if (!named) console.log('  Der Tunnel steht. Jetzt muss Cloudflare noch die Adresse freigeben …');
          return t;
        },
        check: a => named ? Promise.resolve(true) : reachable(a), ended: () => ended,
        report: sec => {
          const min = Math.floor(sec / 60); if (sec < 8 || min === reported) return; reported = min;
          setAddress(null, `Cloudflare gibt die Adresse noch nicht frei. Das dauert zurzeit oft einige Minuten. Lass das Fenster offen.${min ? ` (${min} min)` : ''}`);
          if (min) console.log(`  Die Adresse ist nach ${min} min noch nicht erreichbar. Ich warte weiter. Bitte nicht neu starten, sonst beginnt das Warten von vorn.`);
        },
      });
      if (!found) return;
      tunnel = found.line; if (ended) return tunnel.close();
      if (!named) {
        note(`Die Adresse ist nach ${found.seconds.toFixed(0)} s erreichbar.`);
        if (!await knownHere(tunnel.address)) { note('Das Netz dieses Laptops kennt die Adresse nicht.'); console.log('  Achtung: Das Netz dieses Laptops kennt die Adresse nicht. Vielleicht sperrt es trycloudflare.com. Nimm am Handy dann das Mobilfunknetz.'); }
      }
      console.log(`  Bereit: ${tunnel.address}\n  Die QR-Codes auf dem Fernseher enthalten den Party-Schlüssel. Beenden: Knopf im TV-Fenster oder Strg+C.\n`);
      setAddress(tunnel.address, '');
    } catch (f) {
      if (ended) return;
      note(`Kein Tunnel, Versuch ${attempt}: ${(f as Error).message.split('\n')[0]}`);
      console.error(`\n  ${(f as Error).message}\n`);
      if (attempt < 4) { setTimeout(() => void connect(attempt + 1), 3000 * attempt); setAddress(null, `Der Tunnel klappt noch nicht. Versuch ${attempt + 1} von 4 startet gleich …`); }
      else setAddress(null, 'Kein Tunnel möglich. Prüfe das Internet am Laptop. Details stehen im Terminal.');
    }
  };
  void connect();
  return { close() { ended = true; tunnel?.close(); } };
}

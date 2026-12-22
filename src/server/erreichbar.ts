// Prüft, ob eine neue Tunnel-Adresse wirklich erreichbar ist. Cloudflare meldet den Tunnel nach Sekunden als bereit,
// trägt den Namen der Gratis-Adresse aber manchmal erst Minuten später ins DNS ein (cloudflared-Issue 1835, Dezember 2026).
// Die Prüfung fragt darum direkt die Namensserver der Zone. Eine normale Anfrage würde sich das „gibt es nicht“ merken und danach länger als nötig scheitern.
import { Resolver, lookup, resolve4, resolveNs } from 'node:dns/promises';
import { get } from 'node:https';

let quelle: Resolver | null = null;
async function namensserver(zone: string): Promise<Resolver> {
  if (quelle) return quelle;
  const ips = (await Promise.all((await resolveNs(zone)).map(n => resolve4(n).catch(() => [])))).flat();
  if (!ips.length) throw new Error('keine Namensserver');
  const r = new Resolver({ timeout: 2500, tries: 1 }); r.setServers(ips); return quelle = r;
}

/** Die IP-Adresse zum Namen, oder null, solange es ihn noch nicht gibt. */
export async function ipVon(host: string): Promise<string | null> {
  try { return (await (await namensserver(host.split('.').slice(-2).join('.'))).resolve4(host))[0] ?? null; }
  catch (f) { if (['ENOTFOUND', 'ENODATA'].includes((f as NodeJS.ErrnoException).code ?? '')) return null; }
  // Manche Netze lassen keine fremden Namensserver zu. Dann geht die Frage über HTTPS an Cloudflare.
  try {
    const a = await fetch(`https://cloudflare-dns.com/dns-query?name=${host}&type=A`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(5000) });
    return ((await a.json()) as { Answer?: { type: number; data: string }[] }).Answer?.find(q => q.type === 1)?.data ?? null;
  } catch { return null; }
}

/** Antwortet unser Server über diese Adresse? Die ersten Sekunden kommt vom Rand des Netzes noch ein Fehler 530. */
export function antwortet(host: string, ip: string): Promise<boolean> {
  return new Promise(ok => {
    const q = get({ host: ip, servername: host, path: '/gesund', headers: { host }, timeout: 6000 }, r => { r.resume(); ok(r.statusCode === 200); });
    q.on('error', () => ok(false)); q.on('timeout', () => q.destroy());
  });
}

export const erreichbar = async (adresse: string): Promise<boolean> => { const h = new URL(adresse).host, ip = await ipVon(h); return !!ip && await antwortet(h, ip); };

/** Kennt auch das Netz dieses Laptops den Namen? Wenn nicht, sperrt es ihn wohl. */
export const hierBekannt = async (adresse: string): Promise<boolean> => lookup(new URL(adresse).host).then(() => true, () => false);

export interface Leitung { adresse: string; zu(): void }
export interface Suche<T extends Leitung> {
  oeffne(beiAbbruch: (grund: string) => void): Promise<T>;
  pruefe(adresse: string): Promise<boolean>;
  melde(sekunden: number, tunnel: number): void;
  amEnde(): boolean;
  takt?: number; naechsterNach?: number; hoechstens?: number;
}

/** Öffnet einen Tunnel und wartet, bis er erreichbar ist. Dauert das zu lange, kommt ein weiterer dazu. Der erste erreichbare gewinnt, die anderen gehen zu. */
export async function findeLeitung<T extends Leitung>(s: Suche<T>): Promise<{ leitung: T; sekunden: number } | null> {
  const takt = s.takt ?? 3000, nach = s.naechsterNach ?? 240_000, hoechstens = s.hoechstens ?? 3, ab = performance.now(), offen = new Map<T, boolean>();
  const auf = async () => { let tot = false; const t: { l?: T } = {}; const l = await s.oeffne(() => { tot = true; if (t.l) offen.delete(t.l); }); t.l = l; if (!tot) offen.set(l, true); };
  await auf(); let geoeffnet = 1, zuletzt = performance.now();
  const alleZu = (ausser?: T) => { for (const l of offen.keys()) if (l !== ausser) l.zu(); };
  for (; ;) {
    if (s.amEnde()) { alleZu(); return null; }
    for (const l of [...offen.keys()]) if (await s.pruefe(l.adresse) && offen.has(l)) { alleZu(l); return { leitung: l, sekunden: (performance.now() - ab) / 1000 }; }
    if (!offen.size) throw new Error('cloudflared hat sich beendet, bevor die Adresse erreichbar war.');
    if (geoeffnet < hoechstens && performance.now() - zuletzt > nach) { geoeffnet++; zuletzt = performance.now(); await auf().catch(() => { /* Der erste Tunnel läuft weiter. */ }); }
    s.melde((performance.now() - ab) / 1000, offen.size);
    await new Promise(ok => setTimeout(ok, takt));
  }
}

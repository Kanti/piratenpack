// Checks if a new tunnel address is really reachable. Cloudflare reports the tunnel as ready after seconds,
// but sometimes it adds the name of the free address to the DNS minutes later (cloudflared issue 1835, December 2026).
// Thus this check asks the name servers of the zone directly. A normal query would store the "does not exist" and then fail for longer than necessary.
import { Resolver, lookup, resolve4, resolveNs } from 'node:dns/promises';
import { get } from 'node:https';

let resolver: Resolver | null = null;
async function nameservers(zone: string): Promise<Resolver> {
  if (resolver) return resolver;
  const ips = (await Promise.all((await resolveNs(zone)).map(n => resolve4(n).catch(() => [])))).flat();
  if (!ips.length) throw new Error('keine Namensserver');
  const r = new Resolver({ timeout: 2500, tries: 1 }); r.setServers(ips); return resolver = r;
}

/** The IP address for the name, or null while it does not exist. */
export async function ipOf(host: string): Promise<string | null> {
  try { return (await (await nameservers(host.split('.').slice(-2).join('.'))).resolve4(host))[0] ?? null; }
  catch (f) { if (['ENOTFOUND', 'ENODATA'].includes((f as NodeJS.ErrnoException).code ?? '')) return null; }
  // Some networks block other name servers. Then the query goes to Cloudflare over HTTPS.
  try {
    const a = await fetch(`https://cloudflare-dns.com/dns-query?name=${host}&type=A`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(5000) });
    return ((await a.json()) as { Answer?: { type: number; data: string }[] }).Answer?.find(q => q.type === 1)?.data ?? null;
  } catch { return null; }
}

/** Does our server answer at this address? In the first seconds the edge of the network still gives an error 530. */
export function answers(host: string, ip: string): Promise<boolean> {
  return new Promise(ok => {
    const q = get({ host: ip, servername: host, path: '/health', headers: { host }, timeout: 6000 }, r => { r.resume(); ok(r.statusCode === 200); });
    q.on('error', () => ok(false)); q.on('timeout', () => q.destroy());
  });
}

export const reachable = async (address: string): Promise<boolean> => { const h = new URL(address).host, ip = await ipOf(h); return !!ip && await answers(h, ip); };

/** Does the network of this laptop also know the name? If not, it probably blocks it. */
export const knownHere = async (address: string): Promise<boolean> => lookup(new URL(address).host).then(() => true, () => false);

export interface Line { address: string; close(): void }
export interface Search<T extends Line> {
  open(onDrop: (reason: string) => void): Promise<T>;
  check(address: string): Promise<boolean>;
  report(seconds: number, tunnel: number): void;
  ended(): boolean;
  interval?: number; nextAfter?: number; maxTunnels?: number;
}

/** Opens a tunnel and waits until it is reachable. If this takes too long, it opens one more. The first reachable tunnel wins, the others close. */
export async function findLine<T extends Line>(s: Search<T>): Promise<{ line: T; seconds: number } | null> {
  const interval = s.interval ?? 3000, after = s.nextAfter ?? 240_000, maxTunnels = s.maxTunnels ?? 3, since = performance.now(), openLines = new Map<T, boolean>();
  const openOne = async () => { let dead = false; const t: { l?: T } = {}; const l = await s.open(() => { dead = true; if (t.l) openLines.delete(t.l); }); t.l = l; if (!dead) openLines.set(l, true); };
  await openOne(); let openedCount = 1, lastOpened = performance.now();
  const closeAll = (except?: T) => { for (const l of openLines.keys()) if (l !== except) l.close(); };
  for (; ;) {
    if (s.ended()) { closeAll(); return null; }
    for (const l of [...openLines.keys()]) if (await s.check(l.address) && openLines.has(l)) { closeAll(l); return { line: l, seconds: (performance.now() - since) / 1000 }; }
    if (!openLines.size) throw new Error('cloudflared hat sich beendet, bevor die Adresse erreichbar war.');
    if (openedCount < maxTunnels && performance.now() - lastOpened > after) { openedCount++; lastOpened = performance.now(); await openOne().catch(() => { /* The first tunnel continues. */ }); }
    s.report((performance.now() - since) / 1000, openLines.size);
    await new Promise(ok => setTimeout(ok, interval));
  }
}

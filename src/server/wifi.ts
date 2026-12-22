// Finds the address of this laptop in the Wi-Fi. Phones cannot see virtual adapters (WSL, Hyper-V, VPN, Docker), so these do not count.
import { execFileSync } from 'node:child_process';
import { createSocket } from 'node:dgram';
import { readFileSync } from 'node:fs';
import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os';

const PRIVATE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const FOREIGN = /vethernet|wsl|hyper-?v|virtual|vmware|vmnet|docker|^br-|^veth|virbr|tailscale|zerotier|wireguard|^wg\d|^u?tun|^tap|vpn|forti|cisco|loopback|bluetooth/i;
const WIRELESS = /wi-?fi|wlan|drahtlos|wireless|^wl|^en0$/i;

export interface Network { name: string; ip: string }

export function pick(all: NodeJS.Dict<NetworkInterfaceInfo[]>, outgoing: string | null): Network | null {
  const L = Object.entries(all).flatMap(([name, a]) => (a ?? []).filter(q => q.family === 'IPv4' && !q.internal && PRIVATE.test(q.address) && !FOREIGN.test(name)).map(q => ({ name, ip: q.address })));
  const score = (n: Network) => (WIRELESS.test(n.name) ? 3 : 0) + (n.ip === outgoing ? 2 : 0);
  return L.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Which own address goes to the internet? This sends no packet. */
const outgoing = (): Promise<string | null> => new Promise(ok => {
  const s = createSocket('udp4'), finish = (a: string | null) => { try { s.close(); } catch { /* already closed */ } ok(a); };
  s.on('error', () => finish(null)); s.connect(53, '1.1.1.1', () => finish(s.address().address));
});

export function isWsl(): boolean { try { return process.platform === 'linux' && /microsoft/i.test(readFileSync('/proc/version', 'utf8')); } catch { return false; } }

/** By default WSL is behind its own inner address. No phone can see it. Only the mirrored network mode changes that. */
export function wslHidden(): boolean {
  if (!isWsl()) return false;
  try { return execFileSync('wslinfo', ['--networking-mode'], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }).trim() !== 'mirrored'; } catch { return true; }
}

export const wifiNetwork = async (): Promise<Network | null> => wslHidden() ? null : pick(networkInterfaces(), await outgoing());

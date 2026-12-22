// Sucht die Adresse dieses Laptops im WLAN. Virtuelle Adapter (WSL, Hyper-V, VPN, Docker) kennen die Handys nicht und zählen darum nicht.
import { createSocket } from 'node:dgram';
import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os';

const PRIVAT = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const FREMD = /vethernet|wsl|hyper-?v|virtual|vmware|vmnet|docker|^br-|^veth|virbr|tailscale|zerotier|wireguard|^wg\d|^u?tun|^tap|vpn|forti|cisco|loopback|bluetooth/i;
const FUNK = /wi-?fi|wlan|drahtlos|wireless|^wl|^en0$/i;

export interface Netz { name: string; ip: string }

export function waehle(alle: NodeJS.Dict<NetworkInterfaceInfo[]>, ausgang: string | null): Netz | null {
  const L = Object.entries(alle).flatMap(([name, a]) => (a ?? []).filter(q => q.family === 'IPv4' && !q.internal && PRIVAT.test(q.address) && !FREMD.test(name)).map(q => ({ name, ip: q.address })));
  const wert = (n: Netz) => (FUNK.test(n.name) ? 3 : 0) + (n.ip === ausgang ? 2 : 0);
  return L.sort((a, b) => wert(b) - wert(a))[0] ?? null;
}

/** Über welche eigene Adresse geht der Weg ins Internet? Dafür geht kein Paket hinaus. */
const ausgang = (): Promise<string | null> => new Promise(ok => {
  const s = createSocket('udp4'), fertig = (a: string | null) => { try { s.close(); } catch { /* schon zu */ } ok(a); };
  s.on('error', () => fertig(null)); s.connect(53, '1.1.1.1', () => fertig(s.address().address));
});

export const wlanNetz = async (): Promise<Netz | null> => waehle(networkInterfaces(), await ausgang());

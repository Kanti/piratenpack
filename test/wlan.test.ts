import assert from 'node:assert/strict';
import { networkInterfaces } from 'node:os';
import test from 'node:test';
import { WebSocket } from 'ws';
import { einstellungen } from '../src/server/einstellungen.ts';
import { starteServer } from '../src/server/server.ts';
import { waehle } from '../src/server/wlan.ts';

const n = (address: string, internal = false) => [{ address, internal, family: 'IPv4' as const, netmask: '255.255.255.0', mac: '', cidr: null }];

test('Der Laptop findet sein WLAN zwischen VPN, WSL und Kabel', () => {
  const alle = { 'Loopback Pseudo-Interface 1': n('127.0.0.1', true), 'vEthernet (WSL (Hyper-V firewall))': n('172.28.16.1'), 'Ethernet 3': n('10.8.0.4'), 'WLAN': n('192.168.178.23'), 'VMware Network Adapter VMnet8': n('192.168.80.1') };
  assert.equal(waehle(alle, '10.8.0.4')!.ip, '192.168.178.23');
  assert.equal(waehle({ Ethernet: n('192.168.0.9'), 'Ethernet 2': n('192.168.56.2') }, '192.168.0.9')!.ip, '192.168.0.9');
  assert.equal(waehle({ 'vEthernet (Default Switch)': n('172.20.0.1'), Oeffentlich: n('84.12.3.4') }, null), null);
});

const eigene = Object.values(networkInterfaces()).flat().find(q => q && q.family === 'IPv4' && !q.internal)?.address;
test('Über den WLAN-Eingang kommt ein Handy mit Schlüssel herein, ohne nicht', { skip: !eigene }, async () => {
  const box = await starteServer({ ...einstellungen({ PARTYBOX_PASSWORT: 'geheim-geheim-123' }, []), port: 0, wlan: eigene! });
  try {
    assert.ok(box.wlan); assert.equal(box.adresse, null);
    const bis = (w: WebSocket, t: string) => new Promise<any>(ok => w.on('message', b => { const m = JSON.parse(String(b)); if (m.t === t) ok(m); }));
    const tv = new WebSocket(`ws://localhost:${box.port}/ws`, { origin: `http://localhost:${box.port}` }), raum = bis(tv, 'raum'); tv.on('open', () => tv.send(JSON.stringify({ t: 'tv', schluessel: 'geheim-geheim-123' })));
    const m = await raum; assert.equal(m.adresse, null); assert.ok(m.wlan.qr.includes('<svg')); const q = new URLSearchParams(m.wlan.adresse.split('#')[1]);
    assert.equal((await fetch(box.wlan!.adresse + '/')).status, 200);
    const handy = (k: string) => { const w = new WebSocket(`${box.wlan!.adresse.replace('http', 'ws')}/ws`, { origin: box.wlan!.adresse, headers: { 'cf-connecting-ip': '1.2.3.4' } }); w.on('open', () => w.send(JSON.stringify({ t: 'hallo', raum: q.get('r'), schluessel: k, geraet: 'w'.repeat(20), name: 'Wanda' }))); return w; };
    await bis(handy('falsch'), 'nein'); const crew = new Promise<any>(ok => tv.on('message', b => { const c = JSON.parse(String(b)); if (c.t === 'crew' && c.spieler.length) ok(c); }));
    await bis(handy(q.get('k')!), 'willkommen'); assert.equal((await crew).spieler[0].weg, 'WLAN');
  } finally { await box.zu(); }
});

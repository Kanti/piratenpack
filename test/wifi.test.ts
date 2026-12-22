import assert from 'node:assert/strict';
import { networkInterfaces } from 'node:os';
import test from 'node:test';
import { WebSocket } from 'ws';
import { settings } from '../src/server/settings.ts';
import { startServer } from '../src/server/server.ts';
import { pick } from '../src/server/wifi.ts';

const n = (address: string, internal = false) => [{ address, internal, family: 'IPv4' as const, netmask: '255.255.255.0', mac: '', cidr: null }];

test('The laptop finds its Wi-Fi between VPN, WSL and cable', () => {
  const all = { 'Loopback Pseudo-Interface 1': n('127.0.0.1', true), 'vEthernet (WSL (Hyper-V firewall))': n('172.28.16.1'), 'Ethernet 3': n('10.8.0.4'), 'WLAN': n('192.168.178.23'), 'VMware Network Adapter VMnet8': n('192.168.80.1') };
  assert.equal(pick(all, '10.8.0.4')!.ip, '192.168.178.23');
  assert.equal(pick({ Ethernet: n('192.168.0.9'), 'Ethernet 2': n('192.168.56.2') }, '192.168.0.9')!.ip, '192.168.0.9');
  assert.equal(pick({ 'vEthernet (Default Switch)': n('172.20.0.1'), Public: n('84.12.3.4') }, null), null);
});

const own = Object.values(networkInterfaces()).flat().find(q => q && q.family === 'IPv4' && !q.internal)?.address;
test('A phone with the key gets in through the Wi-Fi entrance, without it does not', { skip: !own }, async () => {
  const box = await startServer({ ...settings({ PARTYBOX_PASSWORD: 'secret-secret-123' }, []), port: 0, wifi: own! });
  try {
    assert.ok(box.wifi); assert.equal(box.address, null);
    const until = (w: WebSocket, t: string) => new Promise<any>(ok => w.on('message', b => { const m = JSON.parse(String(b)); if (m.t === t) ok(m); }));
    const tv = new WebSocket(`ws://localhost:${box.port}/ws`, { origin: `http://localhost:${box.port}` }), room = until(tv, 'room'); tv.on('open', () => tv.send(JSON.stringify({ t: 'tv', key: 'secret-secret-123' })));
    const m = await room; assert.equal(m.address, null); assert.ok(m.wifi.qr.includes('<svg')); const q = new URLSearchParams(m.wifi.address.split('#')[1]);
    assert.equal((await fetch(box.wifi!.address + '/')).status, 200);
    const phone = (k: string) => { const w = new WebSocket(`${box.wifi!.address.replace('http', 'ws')}/ws`, { origin: box.wifi!.address, headers: { 'cf-connecting-ip': '1.2.3.4' } }); w.on('open', () => w.send(JSON.stringify({ t: 'hello', room: q.get('r'), key: k, device: 'w'.repeat(20), name: 'Wanda' }))); return w; };
    await until(phone('wrong'), 'refused'); const crew = new Promise<any>(ok => tv.on('message', b => { const c = JSON.parse(String(b)); if (c.t === 'crew' && c.players.length) ok(c); }));
    await until(phone(q.get('k')!), 'welcome'); assert.equal((await crew).players[0].via, 'wifi');
  } finally { await box.close(); }
});

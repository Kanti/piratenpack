// A phone without a phone: It uses the same address as a real one, and it measures like a real one.
// Only the network of the phone and its sensor are missing.
import { WebSocket } from 'ws';
import type { ToPhone, FromPhone } from '../shared/protocol.ts';
import { LatencyMeter } from '../shared/latency.ts';

export interface Target { address: string; room: string; key: string; device: string; name: string; steering: (id: string) => { x: number; y: number } }

export function startTestPhone(z: Target): () => void {
  const ws = new WebSocket(`${z.address.replace(/^http/, 'ws')}/ws?r=${z.room}`, { origin: z.address, perMessageDeflate: false }), latency = new LatencyMeter(), timers: NodeJS.Timeout[] = [];
  let id = '', n = 0, x = 0, y = 0;
  const send = (m: FromPhone) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const close = () => { timers.forEach(clearInterval); timers.length = 0; ws.terminate(); };
  ws.on('open', () => {
    send({ t: 'hello', room: z.room, key: z.key, device: z.device, name: z.name });
    // 40 inputs per second, soft like a hand
    timers.push(setInterval(() => { if (!id) return; const to = z.steering(id); x += (to.x - x) * .35; y += (to.y - y) * .35; const t = performance.now(); n++; latency.sent(n, t); send({ t: 'steer', n, x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }); }, 25));
    timers.push(setInterval(() => send({ t: 'ping', z: performance.now() }), 700));
    timers.push(setInterval(() => { const w = latency.values(); if (w) send({ t: 'latency', ...w }); }, 1000));
  });
  ws.on('message', raw => {
    const m = JSON.parse(String(raw)) as ToPhone, t = performance.now();
    if (m.t === 'welcome') id = m.id; else if (m.t === 'seen') latency.seen(m.n, t, m); else if (m.t === 'pong') latency.pong(m.z, t); else if (m.t === 'refused') close();
  });
  ws.on('error', f => { console.error(`  ${z.name} kommt nicht herein: ${f.message}`); close(); });
  ws.on('close', close);
  return close;
}

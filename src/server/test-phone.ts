// A phone without a phone: It uses the same address as a real one, and it measures like a real one.
// Only the network of the phone and its sensor are missing.
import { WebSocket } from 'ws';
import type { ToPhone, FromPhone } from '../shared/protocol.ts';
import type { PhoneYard } from '../games/shipyard/rules.ts';
import type { Panel } from '../shared/show.ts';
import { answerOf, movesOf } from '../games/show/bots.ts';
import { LatencyMeter } from '../shared/latency.ts';
import { doodle } from '../games/shipyard/doodles.ts';
import { hungAt } from '../games/shipyard/timing.ts';

export interface Target { address: string; room: string; key: string; device: string; name: string; random: () => number; steering: (id: string) => { x: number; y: number } }

export function startTestPhone(z: Target): () => void {
  const ws = new WebSocket(`${z.address.replace(/^http/, 'ws')}/ws?r=${z.room}`, { origin: z.address, perMessageDeflate: false }), latency = new LatencyMeter(), timers: NodeJS.Timeout[] = [];
  let id = '', n = 0, x = 0, y = 0;
  const send = (m: FromPhone) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  // In the shipyard it paints one stroke after the other, and later it chooses a draft of somebody else.
  let did = ''; const later = (s: number, fn: () => void) => { timers.push(setTimeout(fn, s * 1000)); };
  const work = (y: PhoneYard) => {
    const what = `${y.round} ${y.step}`; if (what === did) return; did = what; const { round } = y;
    if (y.step === 'draw') { const { drawing } = doodle(y.part, z.random), from = 1.5 + z.random() * 2, each = .3 + z.random() * .5; drawing.forEach((s, i) => later(from + i * each, () => send({ t: 'stroke', round, s }))); later(from + drawing.length * each + 1, () => send({ t: 'ready', round, done: true })); }
    const L = Array.from({ length: y.drafts }, (_, i) => i).filter(i => i !== y.own); if (y.step === 'vote' && L.length) later(hungAt(y.drafts) + 1 + z.random() * 4, () => send({ t: 'vote', round, on: L[Math.floor(z.random() * L.length)]! }));
  };
  // In a show it answers each question once.
  const asked = new Set<string>(), answer = (p: Panel | null) => { if (!p || p.left === undefined || asked.has(p.key)) return; const v = answerOf(p, z.random); if (v === undefined) return; asked.add(p.key); later(Math.min(p.left * .7, 1.5 + z.random() * 4), () => send({ t: 'act', key: p.key, v })); };
  let busy: Panel | null = null; const MOVES = .15; timers.push(setInterval(() => { const v = busy && movesOf(busy, MOVES, z.random); if (busy && v !== undefined && v !== null) send({ t: 'act', key: busy.key, v }); }, MOVES * 1000));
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
    if (m.t === 'welcome') id = m.id; else if (m.t === 'state') { if (m.yard) work(m.yard); busy = m.phase === 'show' ? m.panel : null; if (m.phase === 'show') answer(m.panel); else asked.clear(); } else if (m.t === 'seen') latency.seen(m.n, t, m); else if (m.t === 'pong') latency.pong(m.z, t); else if (m.t === 'refused') close();
  });
  ws.on('error', f => { console.error(`  ${z.name} kommt nicht herein: ${f.message}`); close(); });
  ws.on('close', close);
  return close;
}

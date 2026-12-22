// Ein Handy ohne Handy: Es verbindet sich über dieselbe Adresse wie ein echtes, also durch den Tunnel oder über das WLAN, und misst wie ein richtiges.
// Es fehlen nur das WLAN oder Mobilfunknetz des Handys und sein Sensor.
import { WebSocket } from 'ws';
import type { AnsHandy, VomHandy } from '../gemeinsam/protokoll.ts';
import { Messung } from '../gemeinsam/messung.ts';

export interface Ziel { adresse: string; raum: string; schluessel: string; geraet: string; name: string; lenkung: (id: string) => number }

export function starteTesthandy(z: Ziel): () => void {
  const ws = new WebSocket(`${z.adresse.replace(/^http/, 'ws')}/ws`, { origin: z.adresse, perMessageDeflate: false }), mess = new Messung(), uhren: NodeJS.Timeout[] = [];
  let id = '', n = 0, x = 0;
  const sende = (m: VomHandy) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const zu = () => { uhren.forEach(clearInterval); uhren.length = 0; ws.terminate(); };
  ws.on('open', () => {
    sende({ t: 'hallo', raum: z.raum, schluessel: z.schluessel, geraet: z.geraet, name: z.name });
    // 40 Eingaben pro Sekunde, weich wie eine Hand
    uhren.push(setInterval(() => { if (!id) return; x += (z.lenkung(id) - x) * .35; const t = performance.now(); n++; mess.gesendet(n, t); sende({ t: 'lenk', n, x: Math.round(x * 1000) / 1000 }); }, 25));
    uhren.push(setInterval(() => sende({ t: 'ping', z: performance.now() }), 700));
    uhren.push(setInterval(() => { const w = mess.werte(); if (w) sende({ t: 'mess', ...w }); }, 1000));
  });
  ws.on('message', roh => {
    const m = JSON.parse(String(roh)) as AnsHandy, t = performance.now();
    if (m.t === 'willkommen') id = m.id; else if (m.t === 'gesehen') mess.gesehen(m.n, t); else if (m.t === 'pong') mess.pong(m.z, t); else if (m.t === 'nein') zu();
  });
  ws.on('error', f => { console.error(`  ${z.name} kommt nicht herein: ${f.message}`); zu(); });
  ws.on('close', zu);
  return zu;
}

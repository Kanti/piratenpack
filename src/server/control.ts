// An update can run two containers: Races end on the old server, new parties start on the new one, then the rooms move.
// The update script controls this from inside the container. The port listens only there, because the answer has the keys of all parties.
import { createServer } from 'node:http';
import type { Partybox } from './server.ts';
import { readRooms, writeRooms } from './settings.ts';

export const inRace = (box: Partybox) => [...box.rooms.values()].some(r => !r.waiting && !r.empty);

/** GET /racing: yes or no. GET /rooms: the keys of all parties. POST /rooms: takes over these parties. Their evenings come from the files, so both servers need the same folder. */
export async function startControl(box: Partybox, port: number): Promise<{ port: number; close(): void }> {
  const s = createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/racing') { res.end(inRace(box) ? 'yes' : 'no'); return; }
    if (req.method === 'GET' && req.url === '/rooms') { box.save(); res.end(writeRooms(box.rooms.values())); return; }
    if (req.method !== 'POST' || req.url !== '/rooms') { res.writeHead(404).end(); return; }
    let text = ''; req.setEncoding('utf8');
    req.on('data', (part: string) => { text += part; if (text.length > 100_000) req.destroy(); });
    req.on('end', () => { box.adopt(readRooms(text)); res.end('ok'); });
  });
  await new Promise<void>((ok, fail) => { s.once('error', fail); s.listen(port, '127.0.0.1', () => ok()); });
  return { port: (s.address() as { port: number }).port, close: () => { s.closeAllConnections(); s.close(); } };
}

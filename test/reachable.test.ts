import assert from 'node:assert/strict';
import test from 'node:test';
import { findLine, type Line } from '../src/server/reachable.ts';

const make = (address: string, closed: string[]): Line => ({ address, close() { closed.push(address); } });

test('The QR code waits until the address is reachable', async () => {
  let n = 0; const closed: string[] = [], reports: number[] = [];
  const f = await findLine({ open: async () => make('a', closed), check: async () => ++n > 3, report: s => reports.push(s), ended: () => false, interval: 5 });
  assert.equal(f!.line.address, 'a'); assert.equal(reports.length, 3); assert.deepEqual(closed, []);
});

test('When the first address stays dead, more tunnels open, and the others close', async () => {
  let n = 0; const closed: string[] = [];
  const f = await findLine({ open: async () => make(`t${++n}`, closed), check: async a => a === 't2' && n === 3, report: () => { }, ended: () => false, interval: 5, nextAfter: 20 });
  assert.equal(f!.line.address, 't2'); assert.equal(n, 3); assert.deepEqual(closed.sort(), ['t1', 't3']);
});

test('A dropped tunnel never wins, and at the end all are closed', async () => {
  const closed: string[] = []; let drop = (_: string) => { }, end = false;
  await assert.rejects(findLine({ open: async w => { drop = w; return make('a', closed); }, check: async () => false, report: () => drop('tot'), ended: () => false, interval: 5, nextAfter: 1e6 }), /beendet/);
  const f = findLine({ open: async () => make('b', closed), check: async () => false, report: () => { end = true; }, ended: () => end, interval: 5 }); assert.equal(await f, null); assert.deepEqual(closed, ['b']);
});

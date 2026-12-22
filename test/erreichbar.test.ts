import assert from 'node:assert/strict';
import test from 'node:test';
import { findeLeitung, type Leitung } from '../src/server/erreichbar.ts';

const neu = (adresse: string, zu: string[]): Leitung => ({ adresse, zu() { zu.push(adresse); } });

test('Der QR-Code wartet, bis die Adresse erreichbar ist', async () => {
  let n = 0; const zu: string[] = [], meldungen: number[] = [];
  const f = await findeLeitung({ oeffne: async () => neu('a', zu), pruefe: async () => ++n > 3, melde: s => meldungen.push(s), amEnde: () => false, takt: 5 });
  assert.equal(f!.leitung.adresse, 'a'); assert.equal(meldungen.length, 3); assert.deepEqual(zu, []);
});

test('Bleibt die erste Adresse tot, kommen weitere Tunnel dazu, und die übrigen gehen zu', async () => {
  let n = 0; const zu: string[] = [];
  const f = await findeLeitung({ oeffne: async () => neu(`t${++n}`, zu), pruefe: async a => a === 't2' && n === 3, melde: () => { }, amEnde: () => false, takt: 5, naechsterNach: 20 });
  assert.equal(f!.leitung.adresse, 't2'); assert.equal(n, 3); assert.deepEqual(zu.sort(), ['t1', 't3']);
});

test('Ein abgebrochener Tunnel gewinnt nie, und am Ende sind alle zu', async () => {
  const zu: string[] = []; let weg = (_: string) => { }, ende = false;
  await assert.rejects(findeLeitung({ oeffne: async w => { weg = w; return neu('a', zu); }, pruefe: async () => false, melde: () => weg('tot'), amEnde: () => false, takt: 5, naechsterNach: 1e6 }), /beendet/);
  const f = findeLeitung({ oeffne: async () => neu('b', zu), pruefe: async () => false, melde: () => { ende = true; }, amEnde: () => ende, takt: 5 }); assert.equal(await f, null); assert.deepEqual(zu, ['b']);
});

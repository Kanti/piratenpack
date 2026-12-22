import assert from 'node:assert/strict';
import test from 'node:test';
import { lenkwert, neigung } from '../src/handy/neigung.ts';
import { BREITE, RiffSlalom } from '../src/spiele/riffslalom/regeln.ts';

const fahre = (spiel: RiffSlalom, ids: string[], bot: boolean, max = 200) => { for (let t = 0; t < max * 60 && !spiel.fertig; t++) { if (bot) for (const id of ids) spiel.eingabe(id, spiel.botLenkung(id)); spiel.schritt(1 / 60); } };

test('Es bleibt immer genau einer übrig, und die Plätze passen zur Zeit', () => {
  for (let s = 1; s <= 60; s++) {
    const ids = ['a', 'b', 'c', 'd', 'e'], g = new RiffSlalom(); g.start(ids, s); fahre(g, ids, true);
    const L = g.rangliste(); assert.equal(L.length, 5); assert.ok(g.fertig);
    for (let i = 1; i < L.length; i++) assert.ok(L[i]!.zeit <= L[i - 1]!.zeit, `Samen ${s}`);
    assert.equal(L[0]!.platz, 1);
  }
});

test('Gleicher Samen, gleiches Rennen', () => {
  const lauf = () => { const g = new RiffSlalom(); g.start(['a', 'b'], 7); fahre(g, ['a', 'b'], true); return JSON.stringify(g.rangliste()); };
  assert.equal(lauf(), lauf());
});

test('Niemand verlässt das Fahrwasser, auch nicht mit unsinnigen Eingaben', () => {
  const g = new RiffSlalom(); g.start(['a'], 3); g.eingabe('a', NaN); g.eingabe('a', 99); g.eingabe('fremd', 1);
  for (let i = 0; i < 90; i++) { g.schritt(1 / 60); for (const b of g.welt().boote) assert.ok(Math.abs(b.x) <= BREITE / 2); }
});

test('Die Strecke ist schaffbar: ein guter Steuermann hält lange durch', () => {
  const z: number[] = []; for (let s = 1; s <= 40; s++) { const g = new RiffSlalom(); g.start(['a'], s); fahre(g, ['a'], true); z.push(g.rangliste()[0]!.zeit); }
  z.sort((a, b) => a - b); console.log(`  Übungsboot allein: Median ${z[20]} s, kürzeste ${z[0]} s, längste ${z[39]} s`); assert.ok(z[20]! > 25);
});

test('Neigen nach rechts lenkt nach rechts, in jeder Haltung', () => {
  assert.ok(neigung(0, 20) > 19);                       // flach auf der Hand
  assert.ok(neigung(45, 20) > 10);                      // schräg gehalten
  assert.ok(neigung(70, 90) > 19);                      // aufrecht wie ein Lenkrad, 20 Grad nach rechts
  assert.ok(neigung(20, 0, 90) > 19);                   // quer, Oberkante links
  assert.ok(neigung(-20, 0, 270) > 19);                 // quer, Oberkante rechts
  assert.ok(Math.abs(neigung(50, 0)) < .001); assert.ok(neigung(30, -20) < -10);
  assert.equal(lenkwert(1), 0); assert.equal(lenkwert(40), 1); assert.equal(lenkwert(-40), -1);
});

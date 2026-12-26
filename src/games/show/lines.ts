// What the figures answer when the crew throws tomatoes, cheers or boos. Each one comes only once in an evening.
// And what Krakeel says when somebody comes later, falls asleep or wakes up.
import type { Reaction, Who } from '../../shared/show.ts';
export const LINES = {
  e1601: 'Wer hat die Tomate geworfen?!',
  e1602: 'Nur weiter so! Böse Piraten mögen das.',
  e1603: 'Ihr jubelt mir zu? Das ist mir sehr peinlich.',
  k1601: 'Bitte keine Tomaten auf den Papagei!',
  k1602: 'Danke, danke! Autogramme gibt es später.',
  k1603: 'Wer buht, der putzt das Deck!',
  k1604: 'Prost! Und wo ist mein Krug?',
  k1605: 'Kraaa! Ein blinder Passagier!',
  k1606: 'Leise! Da schläft jemand in der Hängematte.',
  k1607: 'Na so was! Da ist jemand wieder wach!',
  k1608: 'Eine neue Spur? Ach was. Vergesst sie ganz schnell wieder!',
  b1601: 'Wer mit Essen wirft, der wischt auch auf!',
  b1602: 'Prost, ihr Halunken! Aber bezahlt wird trotzdem!',
  t1601: 'Die Tomate kostet zwei Dublonen!',
  m1601: 'Eine Tomate? Dafür gibt es ein Formular!',
  m1602: 'Buhen ist hier verboten! Das steht auf dem Schild.',
  a1601: 'Eine Tomate? Die ist ja nicht einmal gewaschen!',
  a1602: 'Ach, wie nett! Bei mir klatscht sonst keiner.',
  o1601: 'Diese Tomate habe ich gestern schon gesehen.',
  o1602: 'Ihr buht? Auch das habe ich gewusst.',
  g1601: 'Stopp! Einen Geist kann man gar nicht treffen.',
  g1602: 'Applaus! Das habe ich so vermisst.',
  p1601: 'Oh, danke! Ich habe heute noch nichts gegessen.',
};
export type Line = keyof typeof LINES;
export const ANSWERS: Partial<Record<Who, Partial<Record<Reaction, Line>>>> = {
  ironTooth: { tomato: 'e1601', boo: 'e1602', cheer: 'e1603' }, krakeel: { tomato: 'k1601', cheer: 'k1602', boo: 'k1603', rum: 'k1604' }, berta: { tomato: 'b1601', rum: 'b1602' }, trader: { tomato: 't1601' }, master: { tomato: 'm1601', boo: 'm1602' },
  aunt: { tomato: 'a1601', cheer: 'a1602' }, oracle: { tomato: 'o1601', boo: 'o1602' }, ghost: { tomato: 'g1601', cheer: 'g1602' }, guest: { tomato: 'p1601' },
};

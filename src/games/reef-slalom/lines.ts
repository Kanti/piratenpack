// What Krakeel says in this chapter. Each line has a voice in the folder voices/. tools/voices.py makes it from the same text.
export const LINES = {
  r1: 'Kurs Süd! Festhalten, ihr Landratten!',
  r14: 'Der kürzeste Weg zum Schatz geht durch die Haizahn-Riffe.',
  r2: 'Hier ist es viel zu eng! Da passt die Möwe nie durch.',
  r3: 'Anker runter! Alle in die Boote!',
  r9: 'Sucht einen Weg, die Möwe kommt nach. Wer ihn findet, kriegt Dublonen!',
  r4: 'Neigt eure Handys! Links! Rechts! Vor! Zurück! Na also.',
  r15: 'Die Strömung wird stärker! Da braut sich was zusammen.',
  r5: 'Rums! Das war mal ein Boot.',
  r6: 'Autsch! Das gibt Splitter.',
  r19: 'Kopf hoch! Die Möwe holt dich wieder an Bord.',
  r16: 'Huiuiui, das war knapp!',
  r17: 'Da passte keine Feder mehr dazwischen!',
  r18: 'Puh! Ich verliere noch meine Federn.',
  r10: 'Nur noch einer! Zeig uns den Weg, dann gibt es Dublonen!',
  r7: 'Der Weg ist frei! Anker hoch und hinterher!',
  r11: 'Versprochen ist versprochen. Hier, deine Dublonen!',
  r12: 'Alle Boote kaputt! Keine Dublonen! Anker hoch, mitten durch!',
  r13: 'Geschafft! Aber die Boote zahlt ihr mir.',
  r8: 'Moment. Warum wird es so dunkel?',
};
export type Line = keyof typeof LINES;

// What the pirates shout, by mood. The TV plays it higher or lower, so each pirate has an own voice.
export const SHOUTS = { s1: 'Ahoi, Leute!', s2: 'Hilfe!', s3: 'Vorsicht!', s4: 'Noch mal gut gegangen!', s5: 'Glück gehabt!', s6: 'Oh nein, mein Boot!', s7: 'Verflixt!', s8: 'Ja! Geschafft!', s9: 'Hurra, wir sind durch!' };
export type Shout = keyof typeof SHOUTS;

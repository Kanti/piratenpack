// What Krakeel says in this chapter. Each line has a voice in the folder voices/. tools/voices.py makes it from the same text.
export const LINES = {
  r1: 'Kurs Süd! Festhalten, ihr Landratten!',
  r14: 'Der kürzeste Weg zum Schatz geht durch die Haizahn-Riffe.',
  r2: 'Hier ist es viel zu eng! Da passt die Möwe nie durch.',
  r3: 'Anker runter! Alle in die Boote!',
  r9: 'Sucht uns einen Weg! Wer am weitesten kommt, kriegt Dublonen!',
  r21: 'Und Anker hoch! Die Möwe folgt euch.',
  r4: 'Neigt eure Handys! Links! Rechts! Vor! Zurück! Na also.',
  r15: 'Die Strömung wird stärker! Da braut sich was zusammen.',
  r20: 'Kracks! Eine Planke weg. Nach der dritten geht ihr baden!',
  r5: 'Rums! Das war mal ein Boot.',
  r6: 'Autsch! Das gibt Splitter.',
  r19: 'Kopf hoch! Die Möwe holt dich wieder an Bord.',
  r16: 'Huiuiui, das war knapp!',
  r17: 'Da passte keine Feder mehr dazwischen!',
  r18: 'Puh! Ich verliere noch meine Federn.',
  r10: 'Nur noch einer! Zeig uns den Weg nach draußen!',
  r22: 'Da vorne ist das offene Meer! Halt durch!',
  r7: 'Der Weg ist frei! Und da kommt schon die Möwe!',
  r11: 'Versprochen ist versprochen. Hier, deine Dublonen!',
  r12: 'Oh nein. Kein Boot mehr übrig.',
  r23: 'Dann muss die Möwe allein da durch. Haltet euch fest!',
  r13: 'Puh! Geschafft. Aber nur gerade so.',
  r8: 'Moment. Warum wird es so dunkel?',
};
export type Line = keyof typeof LINES;

// What the pirates shout, by mood. The TV plays it higher or lower, so each pirate has an own voice.
export const SHOUTS = { s1: 'Ahoi, Leute!', s2: 'Hilfe!', s3: 'Vorsicht!', s4: 'Noch mal gut gegangen!', s5: 'Glück gehabt!', s6: 'Oh nein, mein Boot!', s7: 'Verflixt!', s8: 'Ja! Geschafft!', s9: 'Hurra, wir sind durch!' };
export type Shout = keyof typeof SHOUTS;

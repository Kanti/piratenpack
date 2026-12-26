// What Krakeel says in this chapter. Each line has a voice in the folder voices/. tools/voices.py makes it from the same text.
export const LINES = {
  r1: 'Kurs Süd! Festhalten, ihr Landratten!',
  r14: 'Das sind die Haizahn-Riffe. Dahinter geht es zum Schatz!',
  r2: 'Aber hier ist es zu eng! Da bleibt die Möwe stecken.',
  r3: 'Anker runter! Alle in die Boote!',
  r9: 'Sucht uns einen Weg! Je weiter ihr kommt, desto mehr Ruhm!',
  r21: 'Und Anker hoch! Die Möwe folgt euch.',
  r4: 'Neigt eure Handys! Links! Rechts! Vor! Zurück! Na also.',
  r15: 'Die Strömung wird stärker! Da braut sich was zusammen.',
  r20: 'Kracks! Eine Planke weg. Nach der dritten geht ihr baden!',
  r5: 'Rums! Das war mal ein Boot.',
  r6: 'Autsch! Das gibt Splitter.',
  r19: 'Kopf hoch! Die Möwe holt dich wieder an Bord.',
  r16: 'Das war knapp. Sehr knapp.',
  r17: 'Da passte keine Feder mehr dazwischen!',
  r18: 'Davon bekomme ich graue Federn!',
  r10: 'Nur noch einer! Zeig uns den Weg nach draußen!',
  r22: 'Da vorne ist das offene Meer! Nicht aufgeben!',
  r7: 'Der Weg ist frei! Und da kommt schon die Möwe!',
  r11: 'Versprochen ist versprochen. Der Ruhm gehört euch!',
  r12: 'Na wunderbar. Kein Boot mehr übrig.',
  r23: 'Dann muss die Möwe allein hinein. Haltet euch fest!',
  r13: 'Geschafft. Aber nur gerade so.',
  r8: 'Moment. Warum wird es so dunkel?',
  r24: 'Kurze Flaute! Euer Abend ist noch da, mit allem Ruhm und allen Dublonen. Wer fehlt, scannt den Code und tippt auf Anheuern!',
};
export type Line = keyof typeof LINES;

// What the pirates shout, by mood. The TV plays it higher or lower, so each pirate has an own voice.
export const SHOUTS = { s1: 'Ahoi, Leute!', s2: 'Hilfe!', s3: 'Vorsicht!', s4: 'Noch mal gut gegangen!', s5: 'Glück gehabt!', s6: 'Verdammt, mein Boot!', s7: 'Verflixt!', s8: 'Ja! Geschafft!', s9: 'Na bitte, freie Fahrt!' };
export type Shout = keyof typeof SHOUTS;

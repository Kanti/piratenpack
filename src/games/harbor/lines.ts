// What Berta (b) and Krakeel (h) say in the tavern and at the harbour. Each line has a voice in the folder voices/. tools/voices.py makes it from the same text.
export const LINES = {
  b1: 'Noch eine Landratte? Mach die Tür zu, es zieht!',
  b2: 'Na, wer bist du denn? Setz dich, aber fass nichts an!',
  b3: 'Schon wieder einer! Hoffentlich kannst du bezahlen.',
  b4: 'Rein mit dir! Aber Stiefel abputzen!',
  b5: 'Wer Arbeit sucht: Da hängt der Zettel!',
  b8: 'Ihr wollt mitfahren? Dann scannt den Zettel mit dem Handy, und tippt auf Anheuern!',
  b6: 'So, ihr Piratenpack! Könnt ihr nicht rausgehen mit eurem Krach?',
  b7: 'Bezahlt hat hier auch noch keiner! Raus mit euch!',
  h1: 'Na, ihr Landratten? Hat Berta euch rausgeworfen?',
  h2: 'Ich bin Krakeel, der Papagei. Und ich kenne ein Geheimnis.',
  h3: 'Das Gold der Roten Margarete! Ich weiß, wo es liegt.',
  h4: 'Ihr braucht nur noch ein Schiff. Und ich habe zufällig eins!',
  h5: 'Da ist sie! Die Rostige Möwe! Das beste Schiff im ganzen Hafen!',
  h6: 'Na gut. Sie ist ein Wrack.',
  h7: 'Also, jeder schnappt sich eine Planke! Dann flicken wir sie.',
};
export type Line = keyof typeof LINES;

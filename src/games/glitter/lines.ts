// All sentences on the island of the parrots. k: Krakeel, a: his aunt.
export const LINES = {
  k801: 'Eine Insel? Oh nein. Nicht diese Insel! Dreht sofort um!',
  a801: 'Krakeelchen! Mein Kleiner! Du bist aber dünn geworden!',
  // The aunt has another name in each evening. The oracle asks for it.
  k802: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Kreischa.',
  k821: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Gackeline.',
  k822: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Federika.',
  k823: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Schnabelina.',
  k824: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Trällerike.',
  k825: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Plaudine.',
  k826: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Kikerika.',
  k827: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Piepmathilde.',
  a802: 'Zum Gold der Roten Margarete? Da müsst ihr zuerst zum Felsen mit dem Auge. Den Weg kenne ich. Aber ohne Glitzer sage ich keinen Ton!',
  a803: 'Oh, und du bist ja so schön bunt! Dich behalte ich gleich hier!',
  k803: 'Euer Handy nennt euch eine Farbe. Sucht hier im Raum ein Ding in dieser Farbe und haltet die Kamera darauf. Das Foto kommt dann automatisch!',
  k813: 'Und so geht es weiter, Farbe für Farbe. Wer zuerst alle hat, gewinnt!',
  a804: 'Und damit keiner schummelt, nehme ich mir die Farben hier gleich mit! Los, los, los!',
  a805: 'Ist das eine Socke? Herrlich! Mehr davon!',
  a806: 'Oh, das glitzert so schön! Alles in mein Nest!',
  a807: 'So etwas habe ich schon! Nein, doch nicht. Her damit!',
  k804: 'Sucht unter dem Sofa! Da liegt immer etwas!',
  k805: 'Der Erste hat alle Farben! Schnell, das Nest ist gleich voll!',
  k806: 'Einer sucht noch. Keine Sorge, wir sehen alle nur zu.',
  a808: 'Halt, halt! Mein Nest ist voll! So viel Kram hatte ich noch nie!',
  k807: 'Seht mal, was ihr meiner Tante angedreht habt!',
  k808: 'Wer schnell war, bekommt viele Dublonen. Die anderen bekommen auch etwas.',
  a809: 'Fahrt zur Sonne, und am Strudel nach links! Und Krakeel, schreib mir mal wieder!',
  k810: 'Gehen wir an Land und fragen nach dem Weg? Oder raten wir einfach?',
  k811: 'Na gut, ich gebe es zu. Ich kenne den Weg. Ich wollte nur meine Tante nicht treffen.',
  a810: 'Krakeel? Mein Kleiner? Bist du das?',
  k812: 'Zuerst müssen wir zum Felsen mit dem Auge. Fahrt zur Sonne, und am Strudel nach links! Schnell, bevor sie mich sieht!',
  k809: 'Kein Wort darüber. Zu niemandem!',
} as const;
export type Line = keyof typeof LINES;
/** The names of the aunt, each with the line that tells it */
export const AUNTS: readonly (readonly [name: string, line: Line])[] = [['Kreischa', 'k802'], ['Gackeline', 'k821'], ['Federika', 'k822'], ['Schnabelina', 'k823'], ['Trällerike', 'k824'], ['Plaudine', 'k825'], ['Kikerika', 'k826'], ['Piepmathilde', 'k827']];

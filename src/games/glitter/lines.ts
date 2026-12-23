// All sentences on the island of the parrots. k: Krakeel, a: his aunt.
export const LINES = {
  k801: 'Eine Insel? Oh nein. Nicht diese Insel! Dreht sofort um!',
  a801: 'Krakeel! Drei Jahre kein Brief! Und jetzt bringst du auch noch Besuch mit!',
  // The aunt has another name in each evening. The oracle asks for it.
  k802: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Hedwig.',
  k821: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Roswitha.',
  k822: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Adelheid.',
  k823: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Brunhilde.',
  k824: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Kunigunde.',
  k825: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Gertrud.',
  k826: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Ottilie.',
  k827: 'Die kenne ich nicht. Nie gesehen. Hallo, Tante Walburga.',
  a802: 'Zum Gold der Roten Margarete? Da müsst ihr zuerst zum Felsen mit dem Auge. Den Weg kenne ich. Aber umsonst ist nur der Tod. Bringt mir etwas Buntes!',
  a803: 'Und du da, du bist ja schön bunt. Ausgestopft passt du gut über mein Sofa.',
  k803: 'Euer Handy nennt euch eine Farbe. Sucht hier im Raum ein Ding in dieser Farbe und haltet die Kamera darauf. Das Foto kommt dann automatisch!',
  k813: 'Und so geht es weiter, Farbe für Farbe. Wer zuerst alle hat, gewinnt!',
  a804: 'Und damit keiner schummelt, nehme ich die Farben hier gleich mit. An die Arbeit!',
  a805: 'Ist das eine Socke? Getragen? Na gut, ich nehme sie trotzdem.',
  a806: 'Das glänzt, und es ist völlig wertlos. Das will ich haben!',
  a807: 'So etwas habe ich schon! Nein, doch nicht. Her damit!',
  k804: 'Sucht unter dem Sofa. Da liegt alles, was ihr seit Jahren vermisst.',
  k805: 'Der Erste hat alle Farben! Schnell, das Nest ist gleich voll!',
  k806: 'Einer sucht noch. Keine Sorge, wir sehen alle nur zu.',
  a808: 'Halt! Mein Nest ist voll. So viel Müll hatte ich noch nie. Wunderbar!',
  k807: 'Seht mal, was ihr meiner Tante angedreht habt!',
  k808: 'Wer schnell war, bekommt viele Dublonen. Die anderen bekommen auch etwas.',
  a809: 'Fahrt zur Sonne, und am Strudel nach links! Und Krakeel? Deine Mutter weiß Bescheid.',
  k810: 'Gehen wir an Land und fragen nach dem Weg? Oder raten wir einfach?',
  k811: 'Na gut, ich gebe es zu. Ich kenne den Weg. Ich wollte nur meine Tante nicht treffen.',
  a810: 'Krakeel! Versteck dich nicht, ich weiß, dass du da bist!',
  k812: 'Zuerst müssen wir zum Felsen mit dem Auge. Fahrt zur Sonne, und am Strudel nach links! Schnell, bevor sie mich sieht!',
  k809: 'Kein Wort darüber. Zu niemandem!',
} as const;
export type Line = keyof typeof LINES;
/** The names of the aunt, each with the line that tells it */
export const AUNTS: readonly (readonly [name: string, line: Line])[] = [['Hedwig', 'k802'], ['Roswitha', 'k821'], ['Adelheid', 'k822'], ['Brunhilde', 'k823'], ['Kunigunde', 'k824'], ['Gertrud', 'k825'], ['Ottilie', 'k826'], ['Walburga', 'k827']];

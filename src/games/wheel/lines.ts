// All sentences of the fight for the wheel. k: Krakeel.
export const LINES = {
  k401: 'He! Wer steuert hier eigentlich?',
  k402: 'Keiner? Und da vorne teilt sich der Weg! Links liegt der Nebel, rechts sind die Riffe.',
  k403: 'Wir brauchen einen echten Kapitän. Wer am meisten kurbelt, bekommt den Hut!',
  k404: 'Dreht mit dem Finger Kreise, so schnell ihr könnt! Los!',
  k421: 'Und wer den Kompass hat, kennt den Dreh schon. Das gibt Vorsprung!',
  k405: 'Los, dreht weiter! Gleich haben wir einen Kapitän!',
  k406: 'Halt! Alle Finger weg vom Steuer!',
  k407: 'Der Hut passt! Wir haben einen Kapitän.',
  k408: 'Und wer ganz hinten steht: Arme ausschütteln, nicht weinen.',
  k409: 'Für jede Runde gibt es Dublonen. Wer mehr gekurbelt hat, bekommt mehr.',
  k410: 'Kapitän, jetzt entscheidest du ganz allein. In den Nebel oder in die Riffe?',
  k411: 'Hart nach links! Wir fahren in den Nebel. Ich sehe schon jetzt nichts mehr.',
  k412: 'Hart nach rechts! Wir fahren in die Riffe. Zieht schon mal die Bäuche ein.',
  k413: 'Im Riff braucht keiner ein Fernrohr. Das kaufe ich zurück.',
  k414: 'Im Nebel braucht keiner Rum. Den kaufe ich zurück.',
} as const;
export type Line = keyof typeof LINES;

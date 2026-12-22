// Lenkwert aus der Schwerkraft statt aus einem einzelnen Winkel. So lenkt das Handy gleich,
// egal ob es flach liegt, aufrecht steht wie ein Lenkrad oder quer gehalten wird.
const RAD = Math.PI / 180, VOLL = 28, TOT = 1.5;

/** Neigung nach rechts in Grad, vom Betrachter aus gesehen. bild = screen.orientation.angle */
export function neigung(beta: number, gamma: number, bild = 0): number {
  const b = beta * RAD, g = gamma * RAD, rechts = Math.cos(b) * Math.sin(g), unten = Math.sin(b);   // Schwerkraft entlang der rechten und der unteren Handykante
  const a = ((bild % 360) + 360) % 360, q = a === 90 ? unten : a === 180 ? -rechts : a === 270 ? -unten : rechts;
  return Math.asin(Math.min(1, Math.max(-1, q))) / RAD;
}

/** Grad in Lenkwert von -1 bis 1: kleine tote Mitte, voller Ausschlag bei 28 Grad. */
export function lenkwert(grad: number): number {
  const v = Math.max(0, Math.abs(grad) - TOT) / (VOLL - TOT);
  return Math.sign(grad) * Math.min(1, v);
}

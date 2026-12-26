// The wardrobe: here a player builds the own pirate. Each tap shows at once on the phone, and a moment later on the TV.
import { PARTS, packOutfit, randomOutfit, readOutfit, turnPart, type Outfit, type Part } from '../shared/outfit.ts';
import { SWATCHES } from '../stage/crew.ts';

const NAMES = {
  body: ['Bohnenstange', 'Rumfass', 'Sprotte', 'Seebär', 'Langer Mantel', 'Kleiderschrank'],
  face: ['Spitznase', 'Vollmond', 'Stupsnase', 'Frohnatur', 'Unschuldslamm', 'Grobian'],
  hair: ['Glatze', 'Rauschebart', 'Schnauzbart', 'Lange Mähne', 'Langer Zopf', 'Wuschelkopf', 'Perlenbart', 'Zwei Zöpfe'],
  hat: ['Kopftuch', 'Dreispitz', 'Strohhut', 'Pudelmütze', 'Zylinder', 'Kochtopf', 'Krake', 'Ohne Hut'],
  extra: ['Nichts dabei', 'Augenklappe', 'Holzbein', 'Hakenhand', 'Papagei', 'Alles auf einmal'],
};
type Drawer = keyof typeof NAMES;
/** Some drawers also have colours */
const COLORS: Partial<Record<Drawer, 'skin' | 'shade'>> = { face: 'skin', hair: 'shade' };
/** The TV does not need each step of a fast finger. */
const SEND_MS = 250;

const $ = (id: string) => document.getElementById(id)!;
export class Wardrobe {
  private outfit!: Outfit; private drawer: Drawer = 'body'; private timer = 0; private from: number | null = null;
  /** wear: shows it on this phone. send: tells the TV. done: the player likes it. */
  constructor(private wear: (outfit: string) => void, private send: (outfit: string, done: boolean) => void) {
    for (const b of $('drawers').children) (b as HTMLElement).onclick = () => { this.drawer = (b as HTMLElement).dataset.part as Drawer; this.show(); };
    $('before').onclick = () => this.turn(-1); $('after').onclick = () => this.turn(1);
    $('dice').onclick = () => this.change(randomOutfit());
    $('done').onclick = () => { clearTimeout(this.timer); this.timer = 0; this.send(packOutfit(this.outfit), true); };
    // A swipe over the figure does the same as the arrows.
    $('dress').addEventListener('pointerdown', e => { this.from = (e.target as Element).closest('button') ? null : e.clientX; });
    $('dress').addEventListener('pointerup', e => { const d = this.from === null ? 0 : e.clientX - this.from; this.from = null; if (Math.abs(d) > 36) this.turn(d < 0 ? 1 : -1); });
    addEventListener('keydown', e => { if ($('dress').hidden) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.turn(e.key === 'ArrowLeft' ? -1 : 1); });
  }
  /** captain: the hat of the captain covers each other hat, so there is none to choose. */
  open(outfit: string, captain = false): void { this.outfit = readOutfit(outfit)!; const hat = $('drawers').querySelector<HTMLElement>('[data-part=hat]')!; hat.hidden = captain; if (captain && this.drawer === 'hat') this.drawer = 'body'; this.show(); }
  private turn(step: number): void { this.change(turnPart(this.outfit, this.drawer, step)); }
  private change(o: Outfit): void {
    this.outfit = o; const word = packOutfit(o); this.wear(word); navigator.vibrate?.(9); this.show();
    this.timer ||= window.setTimeout(() => { this.timer = 0; this.send(packOutfit(this.outfit), false); }, SEND_MS);
  }
  private show(): void {
    const o = this.outfit, d = this.drawer, color = COLORS[d], bald = d === 'hair' && !o.hair; $('piece').textContent = NAMES[d][o[d]]!;
    for (const b of $('drawers').children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.part === d));
    $('dots').style.visibility = color && !bald ? '' : 'hidden';
    if (color) $('dots').replaceChildren(...Array.from({ length: PARTS[color as Part] }, (_, i) => { const b = document.createElement('button'); b.style.background = SWATCHES[color][i]!; b.setAttribute('aria-label', `Farbe ${i + 1}`); b.setAttribute('aria-pressed', String(o[color] === i)); b.onclick = () => this.change({ ...this.outfit, [color]: i }); return b; }));
  }
}

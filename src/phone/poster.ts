// The last thing on the phone: the own wanted poster with the medal of the evening. It is one picture, so the player can keep it.
import '../games/finale/pictures.ts';
import { paintMedal } from '../games/finale/pictures.ts';
import { COLORS } from '../shared/protocol.ts';
import { chinOf, lookName } from '../stage/crew.ts';
import { artistOf } from '../stage/cutout.ts';
import { paintIcon } from '../stage/icons.ts';
import { form, reseed, rr, setScale, sp, type G2, type Point } from '../stage/paintbox.js';
import { coinPicture, starPicture } from '../stage/reef.ts';
import { addKind, buzz, el, type Maker } from './panel.ts';

/** Who holds this phone. The page keeps it up to date. */
export const me = { color: 0, outfit: '' };
const WIDE = 900, HIGH = 1230, INK = '#1b1836';

function paint(name: string, award: string, why: string, icon: string, fame: number, gold: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')! as unknown as G2, color = COLORS[me.color] ?? COLORS[0]!; c.width = WIDE; c.height = HIGH;
  const words = (text: string, y: number, size: number, most: number, tone = INK, x = WIDE / 2) => { g.font = `600 ${size}px "Barlow Semi Condensed"`; const w = g.measureText(text).width; if (w > most) g.font = `600 ${Math.floor(size * most / w)}px "Barlow Semi Condensed"`; g.fillStyle = tone; g.fillText(text, x, y); };
  setScale(1); reseed(7); const P: Point[] = []; for (let i = 0; i <= 14; i++) P.push([26 + i * 60.5, 26 + rr(-8, 8), 1]); for (let i = 1; i < 18; i++) P.push([WIDE - 26 + rr(-8, 8), 26 + i * 65, 1]); for (let i = 14; i >= 0; i--) P.push([26 + i * 60.5, HIGH - 30 + rr(-12, 12), 1]); for (let i = 17; i > 0; i--) P.push([26 + rr(-8, 8), 26 + i * 65, 1]); form(g, sp(P), { c: ['#fffdf2', '#fbf0d6', '#d9c49c'], ink: 9, n: 30 });
  g.textAlign = 'center'; g.textBaseline = 'middle'; words('GESUCHT', 132, 168, 760); g.fillStyle = '#ead7b0'; g.fillRect(110, 232, 680, 500);
  // The figure, down to the belt
  { setScale(2); const look = lookName(me.color, me.outfit), q = 2.9, { cut, setUp } = artistOf({ look, i: me.color + 1, k: 2.2, scale: 2, flat: true }); setUp(10); cut.redraw(); setScale(1); g.save(); g.beginPath(); g.rect(110, 232, 680, 500); g.clip(); g.drawImage(cut.canvas, WIDE / 2 - cut.ax * q, 672 - (cut.ay - chinOf(look) * 100) * q, cut.w * q, cut.h * q); g.restore(); g.strokeStyle = INK; g.lineWidth = 7; g.strokeRect(110, 232, 680, 500); }
  words(name, 800, 104, 740); g.save(); g.translate(716, 640); g.rotate(.1); g.scale(1.2, 1.2); paintMedal(g, color, q => paintIcon(q, icon), icon === 'crown'); g.restore();
  words(award, 898, 74, 740, '#c4452e'); words(why, 966, 46, 760); g.fillStyle = 'rgba(27,24,54,.25)'; g.fillRect(150, 1016, 600, 5); const prize = (text: string, y: number, size: number, picture: HTMLCanvasElement) => { g.font = `600 ${size}px "Barlow Semi Condensed"`; const half = Math.min(300, g.measureText(text).width / 2); g.drawImage(picture, WIDE / 2 - half - size * .7, y - size * .53, size, size); words(text, y, size, 600, INK, WIDE / 2 + size * .46); }; prize(`${fame} Ruhm`, 1082, 96, starPicture()); prize(`${gold} Dublonen`, 1160, 46, coinPicture()); return c;
}
/** Shares it, when the phone can share files. Else the browser loads it down. */
function keep(c: HTMLCanvasElement, name: string): void {
  c.toBlob(async b => {
    if (!b) return; const file = new File([b], `Steckbrief ${name.replace(/[^\p{L}\p{N} _-]/gu, '') || 'Pirat'}.png`, { type: 'image/png' }), touch = matchMedia('(pointer:coarse)').matches; if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    const a = document.createElement('a'), url = URL.createObjectURL(file); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 20000);
  }, 'image/png');
}
const poster: Maker<'poster'> = (box, send, p) => {
  const frame = el('div', 'poster'), row = el('div', 'both'), save = el<HTMLButtonElement>('button', 'paper go', 'Bild sichern'), go = el<HTMLButtonElement>('button', 'paper go plain', 'Fertig'); let sheet: HTMLCanvasElement | null = null, there = true; save.disabled = true; row.append(save, go); box.append(frame, row);
  void document.fonts.load('600 90px "Barlow Semi Condensed"').catch(() => []).then(() => { if (!there) return; sheet = paint(p.name, p.award, p.why, p.icon, p.fame, p.gold); frame.replaceChildren(sheet); save.disabled = false; buzz([30, 50, 90]); });
  save.onclick = () => { if (sheet) keep(sheet, p.name); }; go.onclick = () => { buzz(20); send(true); }; return { update(q) { go.hidden = q.done; }, end() { there = false; } };
};
addKind('poster', poster);

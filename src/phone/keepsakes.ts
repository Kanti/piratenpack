// The own wanted poster: here a player signs on with an own cry and can take a photo. Both are only for this evening, and nobody must do it.
// The page asks for one thing at a time: first the cry, then the photo.
// The same tap also gets the permission for the camera and the microphone. So no question of the browser disturbs a game later.
import { CRY, FACE, isFace, packCry, type Keepsake } from '../shared/keepsake.ts';
import { Level } from './level.ts';
import { loudness } from './shout.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const WAITS = 5, SIGN = 'Piraten unterschreiben nicht, sie brüllen! Tipp auf „Arrr!“ und brüll los. Deinen Schrei hören alle, wenn du gewinnst.', SMILE = 'So klingt ein Sieger! Willst du noch ein Foto auf dem Steckbrief?', AGAIN = 'Das ist dein Steckbrief. Hier änderst du Namen, Schrei und Foto. Tipp einfach drauf.', NAMED = 'Das ist dein Steckbrief. Tipp auf den Namen, wenn du ihn ändern willst.', QUIET = 'Willst du ein Foto auf dem Steckbrief? Morgen ist es wieder weg.';
/** From dark ink to old paper. An old printing press knows only one colour. */
const INK = [44, 30, 52], PAPER = [240, 221, 178];

export class Keepsakes {
  private stream: MediaStream | null = null; private context: AudioContext | null = null; private busy = false; private timer = 0; private photo = false; private cried = false; private again = false; private name = ''; private video = $<HTMLVideoElement>('film'); private picture = $<HTMLCanvasElement>('own'); private turn = 0; private level = new Level();
  /** portrait: paints the own pirate. send: null takes it back. rename: the player has written a new name. done: the player goes on. */
  constructor(private portrait: (c: HTMLCanvasElement) => void, private send: (what: Keepsake, data: string | null) => void, rename: (name: string) => void, done: () => void) {
    const alias = $<HTMLInputElement>('alias'); alias.onchange = () => { const now = alias.value.trim(); if (now && now !== this.name) rename(this.name = now); alias.value = this.name; }; alias.onkeydown = e => { if (e.key === 'Enter') alias.blur(); };
    $('extras').before(this.level.e); this.picture.width = FACE.w; this.picture.height = FACE.h; $('enough').onclick = () => { this.close(); done(); }; $('drop').onclick = () => { this.photo = false; this.send('face', null); this.show(); }; $('snap').onclick = () => { if (this.stream) this.take(); else void this.look(); }; $('arrr').onclick = () => void this.listen();
  }
  /** A phone without a secure address has neither a camera nor a microphone. There this page makes no sense. */
  static get works(): boolean { return !!navigator.mediaDevices?.getUserMedia; }
  /** cried: the server has a cry of this player. again: the player only wants to change something. */
  open(name: string, cried: boolean, again = false): void { this.cried = cried; this.again = again; $<HTMLInputElement>('alias').value = this.name = name; $('snap').hidden = $('arrr').hidden = !Keepsakes.works; this.tip(!Keepsakes.works ? NAMED : again || (cried && this.photo) ? AGAIN : cried ? SMILE : SIGN); this.show(); clearInterval(this.timer); this.timer = window.setInterval(() => { if (!this.photo && !this.stream) this.portrait(this.picture); }, 120); }
  /** Also stops the camera and the microphone. */
  close(): void { clearInterval(this.timer); this.timer = 0; this.turn++; this.busy = false; this.blind(); this.deaf(); }
  /** The evening is over, and the server has thrown everything away. */
  forget(): void { this.photo = this.cried = false; }
  private tip(text: string): void { $('tip').textContent = text; }
  /** While the camera or the microphone is on, there is only one thing to do, and only one button. */
  private show(): void { $('wanted').dataset.now = this.stream ? 'photo' : $('arrr').classList.contains('on') ? 'cry' : ''; $('mug').classList.toggle('films', !!this.stream); $('mug').classList.toggle('taken', this.photo && !this.stream); $('drop').hidden = !this.photo || !!this.stream; $('snap').textContent = this.stream ? 'Auslösen' : this.photo ? 'Neues Foto' : 'Foto'; const b = $('arrr'), silent = b.hidden; b.textContent = b.classList.contains('on') ? 'BRÜLL!' : this.cried ? 'Noch mal!' : 'Arrr!'; $('extras').dataset.next = !this.cried && !silent ? 'cry' : !this.photo ? 'face' : ''; $('enough').textContent = this.cried || this.photo || this.again ? 'Fertig' : 'Später'; }

  // ---------------------------------------------------------------- The photo
  private async look(): Promise<void> {
    if (this.busy) return; this.busy = true; const turn = this.turn; this.tip('Erlaub kurz die Kamera.');
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }); if (turn !== this.turn) { for (const t of s.getTracks()) t.stop(); return; } this.stream = s; this.video.srcObject = s; await this.video.play().catch(() => { /* It starts on its own. */ }); this.tip('Guck so böse, wie du kannst!'); }
    catch { if (turn !== this.turn) return; $('snap').hidden = true; this.tip('Ohne Kamera geht es auch. Dann hängt dein Pirat auf dem Steckbrief.'); }
    this.busy = false; this.show();
  }
  private take(): void {
    const v = this.video, W = v.videoWidth, H = v.videoHeight; if (!W || !H) { this.blind(); this.tip('Die Kamera zeigt nichts. Tipp noch einmal auf „Foto“.'); return this.show(); } const { w, h } = FACE, k = Math.max(w / W, h / H), g = this.picture.getContext('2d', { willReadFrequently: true })!; g.setTransform(-1, 0, 0, 1, w, 0); g.drawImage(v, (w - W * k) / 2, (h - H * k) / 2, W * k, H * k); g.setTransform(1, 0, 0, 1, 0, 0);
    print(g, w, h); let url: string | null = null; for (const q of [.78, .6, .4, .2]) { url = this.picture.toDataURL('image/jpeg', q); if (isFace(url)) break; url = null; }
    this.blind(); if (!url) { this.tip('Das hat nicht geklappt. Versuch es noch einmal.'); this.show(); return; } this.photo = true; navigator.vibrate?.(40); this.send('face', url); this.tip('Gefährlich! Mit dem Gesicht kommst du auf den Steckbrief.'); this.show(); $('mug').animate([{ filter: 'brightness(3)' }, { filter: 'none' }], 350);
  }
  private blind(): void { for (const t of this.stream?.getTracks() ?? []) t.stop(); this.stream = this.video.srcObject = null; }

  // ---------------------------------------------------------------- The cry
  private ears: MediaStream | null = null;
  private async listen(): Promise<void> {
    if (this.busy) return; this.busy = true; const turn = this.turn, b = $('arrr'); this.tip('Erlaub kurz das Mikrofon.');
    try {
      const context = this.context = new AudioContext(); void context.resume(); const s = this.ears = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (turn !== this.turn) { this.deaf(); return; }
      // An old way to get the samples, but each browser has it, and it needs no file of its own.
      const node = context.createScriptProcessor(2048, 1, 1), parts: Float32Array[] = [], rate = context.sampleRate; let heard = 0, all = 0; this.tip('Jetzt! Brüll, so laut du kannst!'); b.classList.add('on'); this.level.clear(); this.level.e.classList.add('hears'); this.show();
      const x = await new Promise<Float32Array | null>(ok => {
        node.onaudioprocess = e => {
          const q = e.inputBuffer.getChannelData(0); if (turn !== this.turn) { node.onaudioprocess = null; return ok(null); } let sum = 0; for (const v of q) sum += v * v; const level = loudness(Math.sqrt(sum / q.length)); b.style.setProperty('--loud', String(level)); this.level.set(level); all += q.length / rate; parts.push(q.slice());
          // Before the first noise only a short moment stays, so that the start of the cry is not missing.
          if (!heard) { if (level > .3) heard = all; else if (parts.length > 6) parts.shift(); } if (heard ? all - heard > CRY.most : all > WAITS) { node.onaudioprocess = null; const L = new Float32Array(parts.length * 2048); parts.forEach((p, i) => L.set(p, i * 2048)); ok(L); }
        }; context.createMediaStreamSource(s).connect(node); node.connect(context.destination);
      }); if (!x) return; const cry = heard ? packCry(x, rate) : null; if (cry) { navigator.vibrate?.([40, 30, 80]); this.send('cry', cry); this.cried = true; this.tip(this.photo ? 'So klingt ein Sieger! Das hören alle, wenn du gewinnst.' : SMILE); } else this.tip('Ich habe nichts gehört. Das geht lauter! Tipp noch einmal auf „Arrr!“.');
    } catch { if (turn !== this.turn) return; b.hidden = true; this.tip(`Ohne Mikrofon gewinnst du eben leise. ${QUIET}`); }
    this.deaf(); this.busy = false; this.show();
  }
  private deaf(): void { for (const t of this.ears?.getTracks() ?? []) t.stop(); this.ears = null; void this.context?.close().catch(() => { /* already closed */ }); this.context = null; $('arrr').classList.remove('on'); this.level.e.classList.remove('hears'); $('arrr').style.setProperty('--loud', '0'); }
}
/** Turns a photo into an old print: one ink on yellow paper, with a strong contrast and soft edges. */
function print(g: CanvasRenderingContext2D, w: number, h: number): void {
  const D = g.getImageData(0, 0, w, h), d = D.data, L = new Float32Array(w * h), order: number[] = []; for (let i = 0; i < L.length; i++) { L[i] = d[i * 4]! * .3 + d[i * 4 + 1]! * .59 + d[i * 4 + 2]! * .11; if (i % 17 === 0) order.push(L[i]!); }
  order.sort((a, b) => a - b); const low = order[Math.floor(order.length * .03)]!, high = Math.max(low + 30, order[Math.floor(order.length * .96)]!);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = Math.min(1, Math.max(0, (L[i]! - low) / (high - low))), s = v * v * (3 - 2 * v) * .45 + v * .55, e = Math.max(0, Math.hypot((x / w - .5) * 1.75, (y / h - .5) * 1.7) - .72) * 2.2, k = Math.min(1, s + e * e), lines = (x + y) % 4 < 2 ? .045 : 0, q = Math.max(0, k - lines * (1 - k) * 2);
    for (let c = 0; c < 3; c++) d[i * 4 + c] = INK[c]! + (PAPER[c]! - INK[c]!) * q;
  }
  g.putImageData(D, 0, 0);
}

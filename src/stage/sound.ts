// Sound: songs without a break that get faster with the speed, noises, and the voice of Krakeel. The browser makes everything except the voice.
import { lerp, sat } from './paintbox.js';
import { Jukebox, type Lead, type Place } from './songs.ts';

export interface Mood { /** 9 is slow, 22 is fast */ speed: number; race: boolean; /** seconds since the end of the race, below 0 before it */ ending: number; /** from 0 (calm) to 1 (storm) */ storm: number; film: boolean; /** all boats are lost: only some low and slow notes */ sad?: boolean; /** how near the ship is, from 0 to 1: Its old planks creak. */ wood?: number; /** before the first ship: a dance in the tavern, nothing at all, a quiet song at night, a song with a hammer in the shipyard, or a calm song of sailors on the chart */ scene?: 'tavern' | 'quiet' | 'night' | 'work' | 'sail'; /** the candle is nearly out: from 0 to 1 */ hurry?: number }
type Wave = OscillatorType;
const FREQUENCY = (m: number) => 440 * 2 ** ((m - 69) / 12);
// For the sad moment: it goes down step by step.
const SAD = [69, 0, 0, 0, 67, 0, 65, 0, 64, 0, 0, 0, 62, 0, 0, 0, 65, 0, 0, 0, 64, 0, 62, 0, 61, 0, 0, 0, 62, 0, 0, 0];

export class Sound {
  /** Loudness of each voice track, 30 values per second. It moves the beak also when the sound is off. */
  readonly loudness: Record<string, number[]> = {};
  private ac: AudioContext | null = null; private out: GainNode | null = null; private voices: Record<string, AudioBuffer> = {};
  private rough: AudioBuffer | null = null; private sea!: BiquadFilterNode; private wind!: GainNode; private beat = 0; private next = 0; private creakAt = 0; private wasSad = false; private wasQuiet = false; private box = new Jukebox();

  private wanted = new Set<string>(); private asked = new Set<string>(); private waits: string[] = []; private busy = 0;
  /** Only these voices stay in the memory, and the missing ones come from get, the first ones first. A voice that does not come is no problem, then only the text shows. */
  keep(names: readonly string[], get: (k: string) => Promise<ArrayBuffer>): void {
    for (const k of this.lost) this.asked.delete(k); this.lost.clear();   // The server was away for a moment. Now they can come.
    this.wanted = new Set(names); for (const k in this.voices) if (!this.wanted.has(k)) { delete this.voices[k]; delete this.loudness[k]; this.asked.delete(k); }
    this.waits = names.filter(k => !this.asked.has(k)); while (this.busy < 6 && this.waits.length) void this.fetchNext(get);
  }
  /** None of these voices is still on its way. */
  has(names: readonly string[]): boolean { return names.every(k => this.voices[k] || this.lost.has(k)); }
  private lost = new Set<string>();
  // The recordings have 22 kHz. More would only fill the memory.
  private async decode(data: ArrayBuffer): Promise<[AudioBuffer, number[]]> {
    const a = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(data), x = a.getChannelData(0), n = Math.floor(a.sampleRate / 30), E: number[] = [];
    for (let i = 0; i < x.length; i += n) { let s = 0; for (let j = i; j < Math.min(x.length, i + n); j++) s += x[j]! * x[j]!; E.push(Math.sqrt(s / n)); } return [a, E];
  }
  private async fetchNext(get: (k: string) => Promise<ArrayBuffer>): Promise<void> {
    this.busy++; for (let k = this.waits.shift(); k !== undefined; k = this.waits.shift()) {
      this.asked.add(k); try { const [a, E] = await this.decode(await get(k)); if (this.wanted.has(k)) { this.voices[k] = a; this.loudness[k] = E; } else this.asked.delete(k); }
      catch (e) { this.lost.add(k); console.warn(`Voice ${k} is missing`, e); }
    } this.busy--;
  }

  get on(): boolean { return !!this.out && this.ac?.state === 'running'; }
  /** Browsers allow sound only after a click or a key. */
  start(): void {
    if (this.on) return; this.stop(); const ac = this.ac ??= new AudioContext(); void ac.resume(); const M = this.out = ac.createGain(); M.gain.value = .9; const C = ac.createDynamicsCompressor(); C.threshold.value = -14; M.connect(C).connect(ac.destination); this.beat = 0; this.next = ac.currentTime + .1;
    const sea = (fq: number, v: number, lfo: number) => { const S = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); S.buffer = this.noise(ac); S.loop = true; f.type = 'lowpass'; f.frequency.value = fq; g.gain.value = v; l.frequency.value = lfo; lg.gain.value = v * .5; l.connect(lg).connect(g.gain); S.connect(f).connect(g).connect(M); S.start(); l.start(); return { f, g }; };
    this.sea = sea(420, .16, .17).f; this.wind = sea(900, 0, .31).g;
  }
  stop(): void { this.out?.disconnect(); this.out = null; }
  pause(on: boolean): void { if (this.ac) void (on ? this.ac.suspend() : this.ac.resume()); }

  private noise(ac: AudioContext): AudioBuffer { if (this.rough) return this.rough; const B = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), x = B.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return this.rough = B; }
  private pluck(s: number, m: number, v: number, d = .8, type: Wave = 'triangle', fq = 1900): void { const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.value = FREQUENCY(m); f.type = 'lowpass'; f.frequency.value = fq; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(f).connect(g).connect(this.out!); o.start(s); o.stop(s + d + .05); }
  private burst(s: number, d: number, fq: number, v: number, q = .8, type: BiquadFilterType = 'bandpass', to = fq): void { const ac = this.ac!, S = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); S.buffer = this.noise(ac); f.type = type; f.frequency.setValueAtTime(fq, s); f.frequency.exponentialRampToValueAtTime(Math.max(30, to), s + d); f.Q.value = q; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .02); g.gain.exponentialRampToValueAtTime(.0008, s + d); S.connect(f).connect(g).connect(this.out!); S.start(s, Math.random() * 1.5); S.stop(s + d + .05); }
  private drum(s: number, v: number, f0: number): void { const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(34, s + .4); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + .8); o.connect(g).connect(this.out!); o.start(s); o.stop(s + .9); }
  /** Start time for a noise that comes now, or null when there is no sound */
  private get now(): number | null { return this.on ? this.ac!.currentTime + .01 : null; }

  /** The own cries of the players. They are not from a file, so nothing else throws them away. */
  private cries: Record<string, AudioBuffer> = {};
  keepCry(id: string, x: Float32Array<ArrayBuffer> | null, rate: number): void { const k = `cry ${id}`; delete this.cries[k]; if (!x?.length) return; const b = new AudioBuffer({ length: x.length, sampleRate: rate, numberOfChannels: 1 }); b.copyToChannel(x, 0); this.cries[k] = b; }
  /** Sentences with a name that the server has just spoken. null: it is on its way. The last ones stay, because somebody can say them again. */
  private spoken = new Map<string, AudioBuffer | null>();
  async bring(k: string, get: () => Promise<ArrayBuffer>): Promise<void> {
    if (this.spoken.has(k)) return; this.spoken.set(k, null); if (this.spoken.size > 60) { const old = this.spoken.keys().next().value!; this.spoken.delete(old); delete this.loudness[old]; }
    try { const [a, E] = await this.decode(await get()); if (this.spoken.has(k)) { this.spoken.set(k, a); this.loudness[k] = E; } } catch (e) { this.spoken.delete(k); console.warn('A sentence is missing', e); }
  }
  coming(k: string): boolean { return this.spoken.get(k) === null; }
  /** Length of a voice in seconds, or null when it is missing */
  seconds(k: string): number | null { return (this.voices[k] ?? this.cries[k] ?? this.spoken.get(k))?.duration ?? null; }
  /** Nothing stops a voice. Who calls this waits until the one before is over. */
  /** rate: above 1 is higher and faster, so that each pirate sounds different */
  voice(k: string, rate = 1): void { const s = this.now, b = this.voices[k] ?? this.cries[k] ?? this.spoken.get(k); if (s === null || !b) return; const q = this.ac!.createBufferSource(), g = this.ac!.createGain(); q.buffer = b; q.playbackRate.value = rate; g.gain.value = 1.2; q.connect(g).connect(this.out!); q.start(s); }
  /** Krakeel calls somebody, and nobody could speak the name. Then he only screeches. */
  squawk(): void { const s = this.now; if (s === null) return; for (let i = 0; i < 3; i++) { this.burst(s + i * .17, .14, 1500 + i * 160, .5, 6, 'bandpass', 900); this.pluck(s + i * .17, 79 + i * 2, .10, .14, 'sawtooth', 2600); } }
  splash(v: number): void { const s = this.now; if (s === null) return; this.burst(s, .55, 1300, .34 * v, .5, 'lowpass', 260); this.drum(s, .22 * v, 130); }
  chain(): void { const s = this.now; if (s === null) return; for (let i = 0; i < 13; i++) this.burst(s + i * .07, .05, 2400 + (i % 3) * 500, .22, 7); }
  crash(v = 1): void { const s = this.now; if (s === null) return; this.drum(s, .8 * v, 150); for (let i = 0; i < 6; i++) this.burst(s + i * .035, .09, 700 + i * 210, (.4 - i * .04) * v, 2.5); }
  /** A cannon. v: how near it is */
  boom(v = 1): void { const s = this.now; if (s === null) return; this.drum(s, .9 * v, 92); this.burst(s, .09, 2200, .3 * v, .8); this.burst(s + .01, .7, 420, .55 * v, .5, 'lowpass', 60); }
  /** A die on stone. v: how hard */
  knock(v = 1): void { const s = this.now; if (s === null) return; this.burst(s, .035, 1900 + Math.random() * 500, .5 * v, 3.5); this.pluck(s, 62 + Math.random() * 4, .16 * v, .09, 'triangle', 2400); this.drum(s, .55 * v, 190); }
  /** Boots on wood */
  step(v = 1): void { const s = this.now; if (s === null) return; this.drum(s, .3 * v, 120 + Math.random() * 30); this.burst(s, .05, 500 + Math.random() * 300, .16 * v, 2); }
  coin(i: number): void { const s = this.now; if (s === null) return; this.pluck(s, 88 + (i * 5) % 12, .12, .5, 'sine', 6000); this.pluck(s + .03, 95 + (i * 7) % 9, .06, .4, 'sine', 6000); }
  /** Fame: a small bell, brighter with each star */
  star(i: number): void { const s = this.now; if (s === null) return; this.pluck(s, 79 + [0, 4, 7, 12, 7, 4][i % 6]!, .13, .6, 'triangle', 5200); this.pluck(s + .02, 91 + [0, 4, 7, 12, 7, 4][i % 6]!, .05, .5, 'sine', 7000); }
  /** Something small arrives: a sheet on the line, a flame on the candle. */
  pop(): void { const s = this.now; if (s === null) return; this.pluck(s, 76 + Math.random() * 5, .10, .16, 'triangle', 3000); this.burst(s, .05, 2600, .10, 1.6); }
  /** Too much rum: the voice jumps up and breaks off. */
  hiccup(): void { const s = this.now; if (s === null) return; const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(170, s); o.frequency.exponentialRampToValueAtTime(520, s + .11); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.3, s + .03); g.gain.linearRampToValueAtTime(0, s + .14); const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.4; o.connect(f).connect(g).connect(this.out!); o.start(s); o.stop(s + .2); this.burst(s + .1, .05, 1800, .12, 2); }
  /** One beat of the drum that the crew rows to */
  tom(v = 1): void { const s = this.now; if (s === null) return; this.drum(s, .85 * v, 118); this.drum(s + .012, .5 * v, 74); this.burst(s, .04, 900, .16 * v, 1.2); }
  /** A horn in the fog, from a large ship far away */
  horn(v = 1): void {
    const s = this.now; if (s === null) return; const ac = this.ac!; for (const [m, k] of [[33, .5], [33.12, .4], [40, .28], [45, .12]] as const) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(FREQUENCY(m) * .93, s); o.frequency.linearRampToValueAtTime(FREQUENCY(m), s + .35); f.type = 'lowpass'; f.frequency.setValueAtTime(260, s); f.frequency.linearRampToValueAtTime(720, s + .5); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(k * .5 * v, s + .3); g.gain.setValueAtTime(k * .5 * v, s + 1.5); g.gain.linearRampToValueAtTime(0, s + 2.1); o.connect(f).connect(g).connect(this.out!); o.start(s); o.stop(s + 2.2); }
  }
  whoosh(): void { const s = this.now; if (s === null) return; for (let i = 0; i < 4; i++) this.burst(s + i * .09, .2, 700 + i * 480, .13, 1.1); }
  /** Somebody reads a text that has no recording: short sounds without words. rate: how high the voice is */
  mumble(seconds: number, rate = 1): void {
    const s = this.now; if (s === null) return; const ac = this.ac!; for (let t = 0; t < seconds;) { const d = .07 + Math.random() * .09, f = (105 + Math.random() * 45) * rate, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, s + t); o.frequency.linearRampToValueAtTime(f * (.86 + Math.random() * .3), s + t + d); g.gain.setValueAtTime(0, s + t); g.gain.linearRampToValueAtTime(.22, s + t + .02); g.gain.linearRampToValueAtTime(0, s + t + d); for (const [fq, q] of [[420 + Math.random() * 380, 6], [1050 + Math.random() * 900, 9]] as const) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fq * rate ** .3; b.Q.value = q; o.connect(b).connect(g); } g.connect(this.out!); o.start(s + t); o.stop(s + t + d + .02); t += d + (Math.random() < .16 ? .16 : .02); }
  }
  /** A pirate roars. v: how loud, from 0 to 1 */
  roar(v: number, rate = 1): void {
    const s = this.now; if (s === null) return; const ac = this.ac!, d = .5 + v * .9; for (const [k, part] of [[1, .5], [1.013, .4], [.5, .45]] as const) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), m = ac.createOscillator(), mg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150 * rate * k, s); o.frequency.linearRampToValueAtTime(235 * rate * k, s + d * .3); o.frequency.linearRampToValueAtTime(120 * rate * k, s + d); m.frequency.value = 31; mg.gain.value = 26; m.connect(mg).connect(o.frequency); f.type = 'bandpass'; f.frequency.setValueAtTime(620, s); f.frequency.linearRampToValueAtTime(980, s + d * .3); f.frequency.linearRampToValueAtTime(520, s + d); f.Q.value = 1.3; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(part * (.35 + v * .6), s + .06); g.gain.setValueAtTime(part * (.35 + v * .6), s + d * .7); g.gain.linearRampToValueAtTime(0, s + d); o.connect(f).connect(g).connect(this.out!); o.start(s); o.stop(s + d + .05); m.start(s); m.stop(s + d + .05); }
    this.burst(s, d, 1400, .12 * v, .7);
  }
  win(): void { const s = this.now; if (s === null) return; [62, 69, 74, 78, 81].forEach((m, i) => this.pluck(s + i * .09, m, .15, 1.2)); }
  thunder(): void { const s = this.now; if (s === null) return; this.burst(s, 2.6, 320, .9, .4, 'lowpass', 45); this.drum(s, .9, 70); }

  /** Some hands clap. */
  clap(): void { const s = this.now; if (s === null) return; for (let i = 0; i < 9; i++) this.burst(s + i * .085 + Math.random() * .04, .04, 1200 + Math.random() * 1300, .13, 1.4); }
  /** Somebody boos. rate: above 1 is a higher voice */
  boo(rate = 1): void {
    const s = this.now; if (s === null) return; const ac = this.ac!, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(190 * rate, s); o.frequency.linearRampToValueAtTime(128 * rate, s + .75); f.type = 'lowpass'; f.frequency.value = 430 * rate ** .5; f.Q.value = 5; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.13, s + .06); g.gain.setValueAtTime(.13, s + .45); g.gain.linearRampToValueAtTime(0, s + .8); o.connect(f).connect(g).connect(this.out!); o.start(s); o.stop(s + .85);
  }
  /** Two mugs meet. */
  clink(): void { const s = this.now; if (s === null) return; this.pluck(s, 91, .09, .4, 'sine', 7000); this.pluck(s + .02, 98, .06, .3, 'sine', 7000); this.burst(s, .05, 3200, .09, 3); }
  throws(): void { const s = this.now; if (s === null) return; this.burst(s, .22, 700, .1, 1.2, 'bandpass', 1700); }
  splat(): void { const s = this.now; if (s === null) return; this.burst(s, .16, 900, .3, .7, 'lowpass', 220); this.burst(s + .03, .2, 1500, .1, 1.5); this.drum(s, .16, 150); }

  /** An old plank creaks: It sticks and slips many times in a second, and the hull is the body that makes it loud. */
  creak(v = 1, low = 1): void {
    const s = this.now; if (s === null) return; const ac = this.ac!, o = ac.createOscillator(), rough = ac.createBufferSource(), shake = ac.createGain(), g = ac.createGain(), d = .5 + Math.random() * .9, f = (24 + Math.random() * 14) * low, bend = Math.random() < .5 ? 1.9 : .6;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, s); o.frequency.linearRampToValueAtTime(f * bend, s + d * .55); o.frequency.linearRampToValueAtTime(f * (bend + 1) / 2.4, s + d);
    rough.buffer = this.noise(ac); rough.playbackRate.value = .012; shake.gain.value = f * .5; rough.connect(shake).connect(o.frequency); rough.start(s, Math.random() * 2); rough.stop(s + d + .05);
    g.gain.setValueAtTime(0, s); for (let t = .06; t < d; t += .07 + Math.random() * .08) g.gain.linearRampToValueAtTime(v * (.35 + Math.random() * .65) * Math.sin(Math.PI * Math.min(1, t / d * .9 + .1)), s + t); g.gain.linearRampToValueAtTime(0, s + d);
    for (const [fq, q, part] of [[310, 7, 1.5], [640, 11, 1.7], [1180, 13, 1.3], [2100, 9, .5]] as const) { const b = ac.createBiquadFilter(), p = ac.createGain(); b.type = 'bandpass'; b.frequency.value = fq * low * (.92 + Math.random() * .16); b.Q.value = q; p.gain.value = part; o.connect(b).connect(p).connect(g); }
    g.connect(this.out!); o.start(s); o.stop(s + d + .05);
  }

  /** A note that stays loud until its end, like from a bow or from a whistle */
  private hold(s: number, m: number, v: number, d: number, type: Wave, fq: number): void { const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), w = ac.createOscillator(), deep = ac.createGain(); o.type = type; o.frequency.value = FREQUENCY(m); w.frequency.value = 5.4; deep.gain.setValueAtTime(0, s); deep.gain.linearRampToValueAtTime(FREQUENCY(m) * .006, s + Math.min(d, .35)); w.connect(deep).connect(o.frequency); f.type = 'lowpass'; f.frequency.value = fq; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .035); g.gain.setValueAtTime(v, s + Math.max(.04, d * .7)); g.gain.linearRampToValueAtTime(0, s + d); o.connect(f).connect(g).connect(this.out!); for (const q of [o, w]) { q.start(s); q.stop(s + d + .02); } }
  /** One note of the melody. d: seconds until the next one */
  private lead(how: Lead, s: number, m: number, v: number, d: number): void {
    if (how === 'lute') this.pluck(s, m, v, Math.max(.4, Math.min(1.3, d * 1.7))); else if (how === 'accordion') { this.hold(s, m + 12, v * .30, d * .92, 'sawtooth', 1700); this.hold(s, m + 12.09, v * .24, d * .92, 'sawtooth', 1500); this.pluck(s, m, v * .45, Math.min(.8, d * 1.3)); }
    else if (how === 'whistle') { this.hold(s, m + 12, v * .5, d * .94, 'sine', 5000); this.burst(s, .05, 4200, v * .10, 2); } else { this.hold(s, m, v * .46, d * .96, 'sawtooth', 2400); this.hold(s, m + .05, v * .22, d * .96, 'sawtooth', 1300); }
  }

  /** Writes the next notes. Call it in each frame. */
  music(m: Mood): void {
    if (!this.on) return; const now = this.ac!.currentTime, u = m.ending, dark = m.storm, l = 1 - dark * .75, place: Place = m.scene && m.scene !== 'quiet' ? m.scene : m.race ? 'race' : 'calm'; if (this.next < now - .3) this.next = now + .05;
    const time = 60 / (m.sad ? 72 : m.scene === 'tavern' ? 142 : m.scene === 'night' ? 80 : m.scene === 'sail' ? 112 : m.scene === 'work' ? lerp(104, 138, m.hurry ?? 0) : m.race ? lerp(132, 176, sat((m.speed - 9) / 11)) : u < 0 ? (m.film ? 116 : 104) : lerp(150, 84, sat(u / 5))) / 2;
    if (m.sad && !this.wasSad) this.beat = 0; this.wasSad = !!m.sad;
    while (this.next < now + .16) {
      const s = this.next; if (m.sad) { const i = this.beat++ % 32; this.next += time; if (SAD[i]) this.pluck(s, SAD[i]!, .15, 1.9); if (i % 8 === 0) this.pluck(s, SAD[i]! - 31, .16, 2.2, 'sine'); continue; }
      if (m.scene === 'quiet') { this.next += time; this.wasQuiet = true; continue; } if (this.wasQuiet) { this.wasQuiet = false; this.box.again(); }
      const i = this.box.next(place, time), { song } = this.box, half = song.bar / 2, a = time * (half === 3 && place !== 'sail' ? .88 : 1), at = i < 0 ? i + song.bar : i, p = at % half, k = Math.floor(at / half), chord = song.chords[k]!, t = i < 0 ? 0 : song.tune[i]!, d = (song.long[Math.max(0, i)] ?? 1) * a, second = k % 2 === 1, same = second && song.chords[k - 1]!.root === chord.root, fifth = chord.root > 41 ? chord.root - 5 : chord.root + 7, low = same && half === 3 ? fifth : chord.root; this.next += a;
      const chop = (v: number, long: number) => { for (const q of [chord.third, 7]) this.pluck(s, (chord.root > 41 ? chord.root : chord.root + 12) + 12 + q, v, long, 'sawtooth', 1000); };
      if (place === 'sail') { if (t) this.lead(song.lead, s, t, .095, d); if (p === 0) { this.pluck(s, low, .13, .7, 'sine'); if (second) this.pluck(s, low + 12, .035, .4, 'sawtooth', 900); } continue; }
      if (place === 'tavern') { if (t) this.lead(song.lead, s, t, .12, d); if (p === 0) { this.pluck(s, low, .17, .4, 'sine'); if (second) this.drum(s, .14, 90); } if (p === 2) { chop(.022, .16); this.burst(s, .05, 1500, .08, 1.4); } continue; }
      // At work: a song, softly, and somebody hammers in time.
      if (place === 'work') { if (t) this.lead(song.lead, s, t, .075, d); if (p === 0) this.pluck(s, low, .12, .45, 'sine'); if (second && p === 0 || i === song.tune.length - 2) { this.drum(s, .10, 210); this.burst(s, .035, 2300, .10, 3); } if (k % 4 === 2 && p === 2) this.burst(s, .12, 3400, .035, 1.2); continue; }
      if (place === 'night') { if (t && (half === 3 || at % 8 < 5)) this.pluck(s, t, .085, 1.7, 'sine', 1500); if (at % song.bar === 0) this.pluck(s, chord.root + 12, .09, 2.4, 'triangle', 700); continue; }
      if (t) this.lead(song.lead, s, t - (dark > .4 ? 12 : 0), .12 * l, m.race ? d * .9 : d); if (p === 0) this.pluck(s, low, .17, .55, 'sine'); if (p === 2 && half === 4) this.pluck(s, fifth, .17, .55, 'sine');
      if (m.race) { if (p === 0) this.drum(s, .26, 95); if (p === 2) this.burst(s, .07, 1900, .10, 1.2); if (at % 2) this.burst(s, .03, 5200, .035, 1.5); }
    }
    // The ship rolls, and at each side some planks answer. In the storm they do it all the time.
    if (m.wood && now > this.creakAt) { this.creakAt = now + lerp(1.6, .5, dark) + Math.random() * lerp(3.2, 1.0, dark); this.creak(1.2 * m.wood * (1 + dark * .5), Math.random() < .3 ? .62 : 1); }
    const w = sat((m.speed - 9) / 13) * (m.race ? 1 : 0); this.sea.frequency.setTargetAtTime(m.scene === 'tavern' ? 130 : 420 + 500 * w, now, .4)   /* in the tavern the sea is far away */; this.wind.gain.setTargetAtTime(dark * .16 + w * .03, now, .5);
  }
}

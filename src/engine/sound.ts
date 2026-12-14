/* Coloana sonoră, sintetizată în browser (fără fișiere audio): efecte sonore sincronizate cu
   tranzițiile și animațiile, plus o muzică de fundal compusă pe loc, diferită pentru fiecare stil.
   Totul e original și generat determinist, deci același video sună la fel la fiecare export. */
import { rng } from './fx';
import { transitionAt } from './scenes';
import { facts, headline } from './styles/common';
import type { Timeline, Transition } from './types';

const SR = 48000;

export interface SoundOptions {
  /** Muzica aleasă de utilizator; dacă există, înlocuiește muzica generată. */
  music: AudioBuffer | null;
  /** Efectele sonore sincronizate cu imaginea. */
  sfx: boolean;
  /** Muzica generată, folosită când nu e aleasă una. */
  score: boolean;
}

/** Construiește coloana sonoră completă, exact cât video-ul. `null` = video fără sunet. */
export async function renderAudio(tl: Timeline, o: SoundOptions): Promise<AudioBuffer | null> {
  if (!o.music && !o.sfx && !o.score) return null;
  const total = tl.total;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * SR), SR);

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  comp.attack.value = 0.005;
  comp.release.value = 0.2;
  const master = ctx.createGain();
  const fade = Math.min(1.2, total / 4);
  master.gain.setValueAtTime(0.92, 0);
  master.gain.setValueAtTime(0.92, total - fade);
  master.gain.linearRampToValueAtTime(0, total);
  master.connect(comp).connect(ctx.destination);

  const s = new Synth(ctx);
  if (o.music) {
    const src = ctx.createBufferSource();
    src.buffer = o.music;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = o.sfx ? 0.75 : 0.9;
    src.connect(g).connect(master);
    src.start(0);
  } else if (o.score) {
    const bus = ctx.createGain();
    bus.gain.value = o.sfx ? 0.5 : 0.65;
    bus.connect(master);
    compose(s, tl, bus);
  }
  if (o.sfx) {
    const bus = ctx.createGain();
    bus.gain.value = 0.85;
    bus.connect(master);
    soundEffects(s, tl, bus);
  }
  return ctx.startRendering();
}

/* ---------- sintetizator ---------- */

const NOTE: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
/** Frecvența unei note scrise ca „C4”, „F#3”, „Bb2”. */
export function hz(n: string) {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(n);
  if (!m) return 440;
  return 440 * Math.pow(2, (NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
}
const up = (n: string, oct: number) => n.replace(/-?\d$/, (d) => String(Number(d) + oct));

class Synth {
  private noiseBuf: AudioBuffer;
  constructor(public ctx: OfflineAudioContext) {
    const len = SR * 2;
    this.noiseBuf = ctx.createBuffer(1, len, SR);
    const d = this.noiseBuf.getChannelData(0);
    const r = rng(99);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
  }

  /** Un plic de volum: urcă în `a` secunde la `peak`, apoi coboară exponențial în `d` secunde. */
  env(t: number, peak: number, a: number, d: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return g;
  }

  osc(type: OscillatorType, f: number, t: number, dur: number, out: AudioNode, o: { to?: number; glide?: number; detune?: number } = {}) {
    const n = this.ctx.createOscillator();
    n.type = type;
    n.frequency.setValueAtTime(f, t);
    if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide ?? dur));
    if (o.detune) n.detune.value = o.detune;
    n.connect(out);
    n.start(t);
    n.stop(t + dur + 0.05);
    return n;
  }

  noise(t: number, dur: number, out: AudioNode) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.loop = true;
    n.connect(out);
    n.start(t, (t * 7.31) % 1.5);
    n.stop(t + dur + 0.05);
    return n;
  }

  filter(type: BiquadFilterType, f: number, q = 0.8) {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  }

  pan(v: number, out: AudioNode) {
    const p = this.ctx.createStereoPanner();
    p.pan.value = v;
    p.connect(out);
    return p;
  }

  /* --- efecte --- */

  whoosh(t: number, dur: number, vel: number, out: AudioNode) {
    const bp = this.filter('bandpass', 300, 1.1);
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(2800, t + dur * 0.6);
    bp.frequency.exponentialRampToValueAtTime(500, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + dur * 0.55);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const p = this.ctx.createStereoPanner();
    p.pan.setValueAtTime(-0.6, t);
    p.pan.linearRampToValueAtTime(0.6, t + dur);
    bp.connect(g).connect(p).connect(out);
    this.noise(t, dur, bp);
  }

  pop(t: number, vel: number, out: AudioNode, pitch = 0) {
    const f = 720 * Math.pow(2, pitch / 12);
    const g = this.env(t, vel, 0.004, 0.13);
    g.connect(out);
    this.osc('sine', f, t, 0.16, g, { to: f * 0.55, glide: 0.08 });
  }

  thud(t: number, vel: number, out: AudioNode) {
    const g = this.env(t, vel, 0.005, 0.38);
    g.connect(out);
    this.osc('sine', 140, t, 0.4, g, { to: 42, glide: 0.3 });
    const lp = this.filter('lowpass', 320);
    const g2 = this.env(t, vel * 0.5, 0.002, 0.08);
    lp.connect(g2).connect(out);
    this.noise(t, 0.1, lp);
  }

  ding(t: number, vel: number, out: AudioNode) {
    for (const [mul, amp, dec] of [[1, 1, 1.6], [2, 0.4, 0.9], [3.01, 0.18, 0.5]]) {
      const g = this.env(t, vel * amp, 0.004, dec);
      g.connect(out);
      this.osc('sine', 1046.5 * mul, t, dec + 0.1, g);
    }
  }

  tick(t: number, vel: number, out: AudioNode, f = 1900) {
    const hp = this.filter('highpass', 900);
    const g = this.env(t, vel * 0.5, 0.001, 0.03);
    hp.connect(g).connect(out);
    this.osc('square', f, t, 0.04, hp);
  }

  sparkle(t: number, vel: number, out: AudioNode) {
    ['C6', 'E6', 'G6', 'A6', 'C7'].forEach((n, k) => {
      const g = this.env(t + k * 0.05, vel * (1 - k * 0.12), 0.003, 0.28);
      g.connect(this.pan(-0.5 + k * 0.25, out));
      this.osc('sine', hz(n), t + k * 0.05, 0.32, g);
    });
  }

  swell(t: number, dur: number, vel: number, out: AudioNode) {
    const lp = this.filter('lowpass', 200, 1.5);
    lp.frequency.setValueAtTime(200, t);
    lp.frequency.exponentialRampToValueAtTime(6000, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + dur);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.06);
    lp.connect(g).connect(out);
    this.noise(t, dur + 0.1, lp);
  }

  riser(t: number, dur: number, vel: number, out: AudioNode) {
    const lp = this.filter('lowpass', 2200);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + dur);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
    lp.connect(g).connect(out);
    this.osc('sawtooth', 150, t, dur, lp, { to: 1500 });
    this.osc('sawtooth', 151.5, t, dur, lp, { to: 1515 });
    this.swell(t, dur, vel * 0.6, out);
  }

  splat(t: number, vel: number, out: AudioNode) {
    const lp = this.filter('lowpass', 1500);
    const g = this.env(t, vel, 0.003, 0.28);
    lp.connect(g).connect(out);
    this.noise(t, 0.32, lp);
    this.thud(t, vel * 0.6, out);
  }

  beep(t: number, vel: number, out: AudioNode, f = 1320, n = 2) {
    for (let k = 0; k < n; k++) {
      const lp = this.filter('lowpass', 3500);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + k * 0.12);
      g.gain.linearRampToValueAtTime(vel * 0.35, t + k * 0.12 + 0.005);
      g.gain.setValueAtTime(vel * 0.35, t + k * 0.12 + 0.06);
      g.gain.linearRampToValueAtTime(0.0001, t + k * 0.12 + 0.07);
      lp.connect(g).connect(out);
      this.osc('square', f, t + k * 0.12, 0.08, lp);
    }
  }

  /** Clopoței de sanie: scuturături scurte, de câteva ori pe secundă. */
  bells(t: number, dur: number, vel: number, out: AudioNode, step = 0.115) {
    const r = rng(Math.floor(t * 100) + 7);
    for (let x = t; x < t + dur; x += step) {
      const v = vel * (0.6 + r() * 0.4);
      for (let k = 0; k < 3; k++) {
        const g = this.env(x + k * 0.008, v * 0.25, 0.002, 0.1 + r() * 0.06);
        g.connect(this.pan(r() * 1.2 - 0.6, out));
        this.osc('sine', 3000 + r() * 2400, x + k * 0.008, 0.2, g);
      }
      const hp = this.filter('highpass', 7000);
      const g = this.env(x, v * 0.3, 0.002, 0.05);
      hp.connect(g).connect(out);
      this.noise(x, 0.07, hp);
    }
  }

  /* --- efecte pentru temele de sezon --- */

  /** Zgomot filtrat cu volum care pulsează (foșnet, flutur de aripi, hârtie ruptă). */
  private grain(t: number, dur: number, vel: number, out: AudioNode, f: number, rate: number, q = 1.2) {
    const bp = this.filter('bandpass', f, q);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    const r = rng(Math.floor(t * 1000) + Math.floor(f));
    for (let x = t; x < t + dur; x += 1 / rate) {
      const env = Math.sin(((x - t) / dur) * Math.PI);
      g.gain.setValueAtTime(Math.max(0.0001, vel * env * (0.3 + r() * 0.7)), x);
    }
    g.gain.setValueAtTime(0.0001, t + dur);
    bp.connect(g).connect(out);
    this.noise(t, dur, bp);
  }

  rustle(t: number, dur: number, vel: number, out: AudioNode) {
    this.grain(t, dur, vel, out, 3200, 40, 0.7);
  }

  flutter(t: number, dur: number, vel: number, out: AudioNode) {
    this.grain(t, dur, vel, out, 900, 22, 1.5);
    const r = rng(Math.floor(t * 100));
    for (let k = 0; k < 4; k++) {
      const x = t + r() * dur;
      const g = this.env(x, vel * 0.12, 0.005, 0.06);
      g.connect(this.pan(r() * 1.6 - 0.8, out));
      this.osc('sine', 5200 + r() * 1800, x, 0.08, g, { to: 7600, glide: 0.05 });
    }
  }

  rip(t: number, dur: number, vel: number, out: AudioNode) {
    this.grain(t, dur, vel, out, 2400, 90, 0.9);
  }

  crackle(t: number, dur: number, vel: number, out: AudioNode) {
    const r = rng(Math.floor(t * 37));
    for (let x = t; x < t + dur; x += 0.02 + r() * 0.05) {
      const hp = this.filter('highpass', 2500);
      const g = this.env(x, vel * (0.3 + r() * 0.7), 0.001, 0.025);
      hp.connect(g).connect(this.pan(r() * 1.4 - 0.7, out));
      this.noise(x, 0.04, hp);
    }
  }

  whistle(t: number, dur: number, vel: number, out: AudioNode) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 0.25, t + dur * 0.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(out);
    this.osc('sine', 700, t, dur, g, { to: 2600 });
  }

  bang(t: number, vel: number, out: AudioNode) {
    this.thud(t, vel, out);
    const lp = this.filter('lowpass', 2400);
    const g = this.env(t, vel * 0.55, 0.002, 0.5);
    lp.connect(g).connect(out);
    this.noise(t, 0.6, lp);
    this.crackle(t + 0.15, 0.9, vel * 0.35, out);
  }

  thunder(t: number, dur: number, vel: number, out: AudioNode) {
    const lp = this.filter('lowpass', 260, 0.6);
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.05);
    g.gain.exponentialRampToValueAtTime(vel * 0.3, t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(g).connect(out);
    this.noise(t, dur, lp);
  }

  wind(t: number, dur: number, vel: number, out: AudioNode) {
    const bp = this.filter('bandpass', 500, 2.5);
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.linearRampToValueAtTime(900, t + dur * 0.5);
    bp.frequency.linearRampToValueAtTime(450, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + dur * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    bp.connect(g).connect(out);
    this.noise(t, dur, bp);
  }

  surf(t: number, dur: number, vel: number, out: AudioNode) {
    const lp = this.filter('lowpass', 700, 0.5);
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(3000, t + dur * 0.45);
    lp.frequency.linearRampToValueAtTime(600, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + dur * 0.45);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    lp.connect(g).connect(out);
    this.noise(t, dur, lp);
  }

  chirp(t: number, vel: number, out: AudioNode, n = 3) {
    const r = rng(Math.floor(t * 53));
    const p = this.pan(r() * 1.2 - 0.6, out);
    for (let k = 0; k < n; k++) {
      const x = t + k * (0.09 + r() * 0.05);
      const f = 2800 + r() * 1400;
      const g = this.env(x, vel * 0.25, 0.004, 0.07);
      g.connect(p);
      this.osc('sine', f, x, 0.09, g, { to: f * (1.3 + r() * 0.4), glide: 0.05 });
    }
  }

  heartbeat(t: number, vel: number, out: AudioNode) {
    this.kick(t, vel, out);
    this.kick(t + 0.2, vel * 0.65, out);
  }

  kaching(t: number, vel: number, out: AudioNode) {
    this.tick(t, vel, out, 1400);
    this.tick(t + 0.06, vel, out, 1700);
    this.ding(t + 0.12, vel, out);
    this.ding(t + 0.2, vel * 0.6, out);
  }

  /* --- instrumente pentru muzică --- */

  pad(notes: string[], t: number, dur: number, vel: number, out: AudioNode, cutoff = 1100) {
    const lp = this.filter('lowpass', cutoff, 0.5);
    const g = this.ctx.createGain();
    const a = Math.min(0.35, dur / 3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + a);
    g.gain.setValueAtTime(vel, t + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    lp.connect(g).connect(out);
    for (const n of notes) {
      this.osc('sawtooth', hz(n), t, dur + 0.6, lp, { detune: -7 });
      this.osc('sawtooth', hz(n), t, dur + 0.6, lp, { detune: 7 });
    }
  }

  bass(n: string, t: number, dur: number, vel: number, out: AudioNode) {
    const lp = this.filter('lowpass', 650);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.01);
    g.gain.exponentialRampToValueAtTime(vel * 0.5, t + dur * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    lp.connect(g).connect(out);
    this.osc('triangle', hz(n), t, dur, lp);
    this.osc('sine', hz(n) / 2, t, dur, lp);
  }

  pluck(n: string, t: number, vel: number, out: AudioNode, kind: 'marimba' | 'arp' | 'celesta') {
    const f = hz(n);
    if (kind === 'arp') {
      const lp = this.filter('lowpass', 1900, 2);
      const g = this.env(t, vel * 0.5, 0.003, 0.2);
      lp.connect(g).connect(out);
      this.osc('square', f, t, 0.25, lp);
      return;
    }
    const parts = kind === 'marimba' ? [[1, 1, 0.35], [4, 0.12, 0.08]] : [[1, 1, 0.8], [2, 0.3, 0.5], [3, 0.1, 0.3]];
    for (const [mul, amp, dec] of parts) {
      const g = this.env(t, vel * amp, 0.003, dec);
      g.connect(out);
      this.osc('sine', f * mul, t, dec + 0.05, g);
    }
  }

  kick(t: number, vel: number, out: AudioNode) {
    const g = this.env(t, vel, 0.002, 0.32);
    g.connect(out);
    this.osc('sine', 150, t, 0.35, g, { to: 45, glide: 0.22 });
  }

  snare(t: number, vel: number, out: AudioNode) {
    const bp = this.filter('bandpass', 1800, 0.7);
    const g = this.env(t, vel * 0.7, 0.002, 0.16);
    bp.connect(g).connect(out);
    this.noise(t, 0.2, bp);
    const g2 = this.env(t, vel * 0.4, 0.002, 0.07);
    g2.connect(out);
    this.osc('triangle', 190, t, 0.1, g2);
  }

  hat(t: number, vel: number, out: AudioNode, open = false) {
    const hp = this.filter('highpass', 7200);
    const g = this.env(t, vel * 0.35, 0.001, open ? 0.14 : 0.035);
    hp.connect(g).connect(out);
    this.noise(t, open ? 0.2 : 0.06, hp);
  }

  crash(t: number, vel: number, out: AudioNode) {
    const hp = this.filter('highpass', 4500);
    const g = this.env(t, vel * 0.3, 0.003, 1.8);
    hp.connect(g).connect(out);
    this.noise(t, 2, hp);
  }
}

/* ---------- efecte sincronizate ---------- */

function transitionSfx(s: Synth, kind: Transition, t: number, td: number, out: AudioNode) {
  switch (kind) {
    case 'drop':
      s.whoosh(t, td * 0.8, 0.45, out);
      s.thud(t + td * 0.82, 0.8, out);
      break;
    case 'blade':
      s.whoosh(t, td * 0.75, 0.55, out);
      break;
    case 'iris':
      s.swell(t, td * 0.6, 0.3, out);
      s.pop(t + td * 0.65, 0.35, out, 7);
      break;
    case 'blinds':
      for (let i = 0; i < 8; i++) s.tick(t + (i * 0.05 + 0.4) * td, 0.45, out, 1500 + i * 60);
      break;
    case 'flip':
      for (let i = 0; i < 8; i++) s.tick(t + (i * 0.045 + 0.45) * td, 0.4, out, 1200 + i * 80);
      break;
    case 'slit':
      s.swell(t, td * 0.55, 0.4, out);
      s.sparkle(t + td * 0.5, 0.18, out);
      break;
    case 'portal':
      s.whoosh(t, td, 0.5, out);
      s.swell(t, td * 0.8, 0.2, out);
      break;
    case 'warp':
      s.riser(t, td * 0.5, 0.35, out);
      s.thud(t + td * 0.5, 0.85, out);
      s.whoosh(t + td * 0.45, 0.6, 0.35, out);
      break;
    case 'splat':
      s.whoosh(t, td * 0.32, 0.35, out);
      s.splat(t + td * 0.32, 0.85, out);
      break;
    case 'slide':
    case 'zoom':
      s.whoosh(t, td, 0.4, out);
      break;
    case 'bats':
      s.flutter(t, td, 0.5, out);
      s.whoosh(t, td, 0.3, out);
      break;
    case 'burst':
      s.whistle(t, td * 0.28, 0.6, out);
      s.bang(t + td * 0.28, 0.75, out);
      break;
    case 'heart':
      s.heartbeat(t, 0.6, out);
      s.sparkle(t + td * 0.4, 0.14, out);
      break;
    case 'leaves':
    case 'petals':
      s.rustle(t, td, kind === 'leaves' ? 0.55 : 0.35, out);
      s.whoosh(t, td, 0.25, out);
      break;
    case 'wave':
      s.surf(t, td * 1.2, 0.55, out);
      break;
    case 'tear':
      s.rip(t, td * 0.5, 0.6, out);
      s.whoosh(t + td * 0.2, td * 0.8, 0.3, out);
      break;
    case 'crack':
      for (let k = 0; k < 4; k++) s.tick(t + k * td * 0.1, 0.6, out, 900 + k * 300);
      s.pop(t + td * 0.45, 0.4, out, -5);
      break;
    case 'flash':
      s.pop(t + td * 0.5, 0.5, out, 12);
      break;
    default:
      break;
  }
}

/** Efectele pentru tranziții, pentru animațiile din scene (pin, cifre, preț) și pentru final. */
function soundEffects(s: Synth, tl: Timeline, out: AudioNode) {
  const style = tl.theme.style;
  tl.scenes.forEach((sc, i) => {
    const T = sc.start;
    if (i > 0) {
      const { kind, dur } = transitionAt(tl, i);
      transitionSfx(s, kind, T, dur, out);
    }
    switch (sc.type) {
      case 'intro':
        s.whoosh(T, 1.4, 0.3, out);
        if (style === 'cinema') {
          s.whoosh(T + 0.45, 0.55, 0.4, out);
          s.thud(T + 1.0, 0.85, out);
          s.pop(T + 1.05, 0.5, out, 5);
        } else if (style === 'space') {
          s.beep(T + 1.6, 0.6, out);
        } else if (style === 'xmas') {
          s.bells(T + 0.3, sc.dur - 0.3, 0.35, out);
        } else if (style === 'halloween') {
          s.thunder(T + 0.05, 2.4, 0.7, out);
          s.flutter(T + 0.6, 1.2, 0.3, out);
        } else if (style === 'newyear') {
          for (const [d, v] of [[0.0, 0.4], [0.9, 0.45], [1.7, 0.4]]) {
            s.whistle(T + d, 0.35, v, out);
            s.bang(T + d + 0.35, v, out);
          }
        } else if (style === 'love') {
          for (let k = 0; k < 3; k++) s.heartbeat(T + 0.3 + k * 0.8, 0.45, out);
          s.sparkle(T + 0.2, 0.2, out);
        } else if (style === 'spring') {
          for (let k = 0; k < 6; k++) s.chirp(T + 0.3 + k * 0.42, 0.5, out, 2 + (k % 3));
        } else if (style === 'easter') {
          for (let k = 0; k < 6; k++) s.tick(T + 0.1 + k * 0.17, 0.4, out, 700 + (k % 2) * 200);
          for (let k = 0; k < 4; k++) s.tick(T + 1.1 + k * 0.07, 0.6, out, 1100 + k * 250);
          s.chirp(T + 1.55, 0.6, out, 4);
        } else if (style === 'summer') {
          s.surf(T, 2.2, 0.45, out);
          s.surf(T + 1.6, 1.8, 0.3, out);
        } else if (style === 'autumn') {
          s.wind(T, 2.6, 0.45, out);
          s.rustle(T + 0.4, 2, 0.3, out);
        } else if (style === 'blackfriday') {
          s.thud(T + 0.4, 0.9, out);
          s.thud(T + 0.65, 0.9, out);
          s.kaching(T + 1.0, 0.5, out);
        } else {
          s.pop(T + 0.15, 0.35, out, 7);
        }
        break;
      case 'stats': {
        if (headline(tl) || !style) for (let k = 0; k <= 10; k++) s.tick(T + 0.1 + k * 0.1, 0.25, out, 1700 + k * 40);
        const n = style ? facts(tl).length : Math.min(4, tl.listing.feat.length);
        for (let k = 0; k < n; k++) {
          if (style === 'space') s.beep(T + 0.9 + k * 0.35, 0.35, out, 1760, 1);
          else if (style) s.pop(T + 0.85 + k * 0.22, 0.32, out, k * 2);
          else s.pop(T + 0.95 + k * 0.15, 0.3, out, k * 2);
        }
        break;
      }
      case 'price':
        if (style === 'cinema') s.pop(T + 0.45, 0.4, out, 3);
        if (style === 'xmas') s.bells(T, 1.4, 0.25, out);
        for (let k = 0; k <= 10; k++) s.tick(T + 0.1 + k * 0.1, 0.25, out, 1600 + k * 50);
        if (style === 'blackfriday') s.kaching(T + 1.2, 0.6, out);
        else s.ding(T + 1.25, 0.55, out);
        if (style === 'newyear') s.bang(T + 1.3, 0.4, out);
        if (style === 'love') s.sparkle(T + 1.3, 0.18, out);
        break;
      case 'outro':
        s.pop(T + 0.62, 0.4, out, 9);
        if (style === 'xmas') {
          s.bells(T, 1.6, 0.25, out);
          s.ding(T + 1.15, 0.4, out);
        }
        if (style === 'newyear') {
          s.whistle(T + 0.8, 0.35, 0.5, out);
          s.bang(T + 1.15, 0.55, out);
        }
        if (style === 'spring' || style === 'easter') s.chirp(T + 1.1, 0.5, out, 3);
        if (style === 'halloween') s.thunder(T + 1.0, 1.8, 0.4, out);
        break;
      default:
        break;
    }
  });
}

/* ---------- muzică ---------- */

interface Preset {
  bpm: number;
  prog: string[][];
  roots: string[];
  lead: 'marimba' | 'arp' | 'celesta';
  drums: 'pop' | 'synth' | 'jingle' | 'drive' | 'heart' | 'dembow' | 'house' | 'none';
  cutoff: number;
}

const PRESETS: Record<string, Preset> = {
  cinema: { bpm: 120, prog: [['C3', 'E3', 'G3', 'B3'], ['A2', 'C3', 'E3', 'G3'], ['F2', 'A2', 'C3', 'E3'], ['G2', 'B2', 'D3', 'F3']], roots: ['C2', 'A1', 'F1', 'G1'], lead: 'marimba', drums: 'pop', cutoff: 1200 },
  space: { bpm: 100, prog: [['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['C3', 'E3', 'G3'], ['G2', 'B2', 'D3']], roots: ['A1', 'F1', 'C2', 'G1'], lead: 'arp', drums: 'synth', cutoff: 800 },
  xmas: { bpm: 136, prog: [['F3', 'A3', 'C4'], ['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['C3', 'E3', 'G3']], roots: ['F1', 'D2', 'Bb1', 'C2'], lead: 'celesta', drums: 'jingle', cutoff: 1500 },
  drive: { bpm: 124, prog: [['E3', 'G3', 'B3'], ['C3', 'E3', 'G3'], ['G2', 'B2', 'D3'], ['D3', 'F#3', 'A3']], roots: ['E1', 'C2', 'G1', 'D2'], lead: 'marimba', drums: 'drive', cutoff: 1400 },
  spooky: { bpm: 78, prog: [['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['G2', 'Bb2', 'D3'], ['A2', 'C#3', 'E3', 'G3']], roots: ['D2', 'Bb1', 'G1', 'A1'], lead: 'celesta', drums: 'heart', cutoff: 600 },
  party: { bpm: 124, prog: [['C3', 'E3', 'G3'], ['G2', 'B2', 'D3'], ['A2', 'C3', 'E3'], ['F2', 'A2', 'C3']], roots: ['C2', 'G1', 'A1', 'F1'], lead: 'arp', drums: 'house', cutoff: 1800 },
  love: { bpm: 70, prog: [['F2', 'A2', 'C3', 'E3'], ['E2', 'G2', 'B2', 'D3'], ['D2', 'F2', 'A2', 'C3'], ['C2', 'E2', 'G2', 'B2']], roots: ['F1', 'E1', 'D1', 'C1'], lead: 'celesta', drums: 'none', cutoff: 1000 },
  spring: { bpm: 104, prog: [['G2', 'B2', 'D3'], ['D3', 'F#3', 'A3'], ['E3', 'G3', 'B3'], ['C3', 'E3', 'G3']], roots: ['G1', 'D2', 'E2', 'C2'], lead: 'marimba', drums: 'pop', cutoff: 1500 },
  easter: { bpm: 96, prog: [['F2', 'A2', 'C3'], ['C3', 'E3', 'G3'], ['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3']], roots: ['F1', 'C2', 'D2', 'Bb1'], lead: 'celesta', drums: 'pop', cutoff: 1300 },
  tropical: { bpm: 100, prog: [['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['C3', 'E3', 'G3'], ['G2', 'B2', 'D3']], roots: ['A1', 'F1', 'C2', 'G1'], lead: 'marimba', drums: 'dembow', cutoff: 1700 },
  autumn: { bpm: 86, prog: [['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['C3', 'E3', 'G3'], ['E2', 'G#2', 'B2']], roots: ['A1', 'F1', 'C2', 'E1'], lead: 'celesta', drums: 'heart', cutoff: 900 },
  calm: { bpm: 84, prog: [['D3', 'F#3', 'A3', 'C#4'], ['B2', 'D3', 'F#3', 'A3'], ['G2', 'B2', 'D3', 'F#3'], ['A2', 'C#3', 'E3', 'G3']], roots: ['D2', 'B1', 'G1', 'A1'], lead: 'celesta', drums: 'none', cutoff: 900 },
};

function presetFor(tl: Timeline): Preset {
  const th = tl.theme;
  if (th.music && PRESETS[th.music]) return PRESETS[th.music];
  if (th.style) return PRESETS[th.style];
  return th.pace < 2.1 ? PRESETS.drive : PRESETS.calm;
}

/** Compune o piesă scurtă pe durata video-ului: pad, bas, melodie și tobe, cu un acord final pe ultima scenă. */
function compose(s: Synth, tl: Timeline, out: AudioNode) {
  const P = presetFor(tl);
  const spb = 60 / P.bpm;
  const bar = spb * 4;
  const end = tl.scenes[tl.scenes.length - 1].start; // începutul scenei finale
  const bars = Math.ceil(end / bar);
  const r = rng(42);
  const pattern = 'x.x.X.x.';

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const chord = P.prog[b % 4];
    const root = P.roots[b % 4];
    const until = (t: number) => t < end - 0.02;
    s.pad(chord, t0, Math.min(bar, end - t0), b === 0 ? 0.03 : 0.04, out, P.cutoff);

    if (b >= 1) {
      if (P.drums === 'drive') for (let k = 0; k < 8; k++) until(t0 + k * spb / 2) && s.bass(root, t0 + k * spb / 2, spb / 2.2, 0.32, out);
      else if (P.drums === 'none') s.bass(root, t0, Math.min(bar, end - t0), 0.22, out);
      else {
        s.bass(root, t0, spb * 1.5, 0.35, out);
        until(t0 + spb * 2.5) && s.bass(root, t0 + spb * 2.5, spb, 0.28, out);
      }
    }

    // melodia: note din acord, cu o octavă sau două mai sus
    const lead = chord.map((n) => up(n, P.lead === 'arp' ? 1 : 2));
    if (P.lead === 'arp' && b >= 1) {
      for (let k = 0; k < 16; k++) {
        const t = t0 + (k * spb) / 4;
        if (until(t)) s.pluck(lead[k % lead.length], t, k % 4 === 0 ? 0.32 : 0.22, out, 'arp');
      }
    } else if (b >= 2) {
      for (let k = 0; k < 8; k++) {
        if (pattern[k] === '.') continue;
        const t = t0 + (k * spb) / 2;
        if (until(t)) s.pluck(lead[Math.floor(r() * lead.length)], t, pattern[k] === 'X' ? 0.3 : 0.22, out, P.lead);
      }
    }

    // tobe
    for (let k = 0; k < 8; k++) {
      const t = t0 + (k * spb) / 2;
      if (!until(t)) break;
      const beat = k / 2;
      switch (P.drums) {
        case 'pop':
          if (b >= 1 && b < 4 && k % 2 === 1) s.hat(t, 0.5, out);
          if (b >= 4) {
            if (beat === 0 || beat === 2) s.kick(t, 0.75, out);
            if (beat === 1 || beat === 3) s.snare(t, 0.45, out);
            s.hat(t, k % 2 ? 0.5 : 0.3, out);
          }
          break;
        case 'synth':
          if (b >= 1 && k % 2 === 0) s.kick(t, 0.6, out);
          if (b >= 2 && (beat === 1 || beat === 3)) s.snare(t, 0.35, out);
          if (b >= 1) s.hat(t + spb / 4, 0.25, out);
          break;
        case 'jingle':
          s.bells(t, 0.01, 0.18, out);
          if (b >= 1 && (beat === 0 || beat === 2)) s.kick(t, 0.55, out);
          if (b >= 1 && (beat === 1 || beat === 3)) s.snare(t, 0.3, out);
          break;
        case 'heart':
          // bătăi de inimă: două lovituri joase la începutul fiecărei măsuri
          if (b >= 1 && k === 0) {
            s.kick(t, 0.8, out);
            s.kick(t + 0.22, 0.5, out);
          }
          break;
        case 'house':
          if (b >= 1 && k % 2 === 0) s.kick(t, 0.8, out);
          if (b >= 1 && k % 2 === 1) s.hat(t, 0.5, out, true);
          if (b >= 2 && (beat === 1 || beat === 3)) s.snare(t, 0.35, out);
          break;
        case 'dembow':
          // ritm de vară: toba mare pe timpi, toba mică pe „3 și 4” din fiecare jumătate de măsură
          if (b >= 1 && k % 2 === 0) s.kick(t, 0.7, out);
          if (b >= 1 && (k % 4 === 1 || k % 4 === 3)) s.snare(t + (k % 4 === 1 ? spb / 4 : 0), 0.35, out);
          if (b >= 1) s.hat(t, 0.25, out);
          break;
        case 'drive':
          if (b >= 1 && k % 2 === 0) s.kick(t, 0.8, out);
          if (b >= 1 && k % 2 === 1) s.hat(t, 0.55, out, true);
          if (b >= 2 && (beat === 1 || beat === 3)) s.snare(t, 0.45, out);
          break;
        default:
          break;
      }
    }
  }

  // finalul: acordul de rezolvare, lăsat să sune până la capăt
  const fin = P.prog[0];
  const rest = tl.total - end;
  s.pad(fin.map((n) => n), end, rest, 0.055, out, P.cutoff * 1.3);
  s.bass(P.roots[0], end, Math.min(3, rest), 0.4, out);
  fin.forEach((n, k) => s.pluck(up(n, 2), end + k * 0.06, 0.3, out, P.lead === 'arp' ? 'celesta' : P.lead));
  if (P.drums !== 'none') {
    s.kick(end, 0.85, out);
    s.crash(end, 0.6, out);
  }
}

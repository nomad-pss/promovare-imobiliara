import type { Img } from './types';
import { H, W, clamp, roundRect, setFont, wrap, type Ctx, type TextOpts } from './util';

/* ---------- timp și easing ---------- */

/** Progresul liniar 0..1 al intervalului [a, b] la momentul t. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const ei = (x: number) => Math.pow(clamp(x), 3);
export const eio = (x: number) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** Ease-out cu depășire: elementul trece puțin de țintă și revine. */
export const eob = (x: number, s = 1.7) => {
  x = clamp(x);
  return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
};

/** Generator pseudo-aleator determinist: același seed dă aceleași valori la fiecare cadru. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- imagini ---------- */

/** Desenează poza să acopere dreptunghiul dat; `pan` 0..1 o plimbă pe axa lungă, `zoom` o mărește. */
export function coverRect(c: Ctx, img: Img, x: number, y: number, w: number, h: number, pan = 0.5, zoom = 1) {
  const sc = Math.max(w / img.width, h / img.height) * zoom;
  const iw = img.width * sc;
  const ih = img.height * sc;
  const ox = (w - iw) * clamp(pan);
  const oy = (h - ih) / 2;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(img, x + ox, y + oy, iw, ih);
  c.restore();
}

/** Un card cu colțuri rotunjite și umbră, cu poza înăuntru. */
export function photoCard(c: Ctx, img: Img, x: number, y: number, w: number, h: number, r: number, pan: number, zoom = 1) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,.35)';
  c.shadowBlur = 60;
  c.shadowOffsetY = 24;
  c.fillStyle = '#000';
  roundRect(c, x, y, w, h, r);
  c.fill();
  c.restore();
  c.save();
  roundRect(c, x, y, w, h, r);
  c.clip();
  coverRect(c, img, x, y, w, h, pan, zoom);
  c.restore();
}

/* ---------- text ---------- */

export interface KineticOpts extends TextOpts {
  t: number;
  t0: number;
  /** Pauza dintre cuvinte, în secunde. */
  stagger?: number;
  dur?: number;
  from?: 'right' | 'up';
}

/** Text care apare cuvânt cu cuvânt; întoarce înălțimea. */
export function kinetic(c: Ctx, str: string, x: number, y: number, o: KineticOpts): number {
  setFont(c, o);
  const lh = o.lh ?? 1.06;
  const lines = wrap(c, str, o.maxW ?? W - 160);
  const st = o.stagger ?? 0.07;
  const dur = o.dur ?? 0.45;
  c.save();
  c.fillStyle = o.color ?? '#fff';
  c.textBaseline = 'top';
  if (o.shadow) {
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 28;
    c.shadowOffsetY = 4;
  }
  const space = c.measureText(' ').width;
  let k = 0;
  lines.forEach((line, li) => {
    let cx = x;
    for (const word of line.split(' ')) {
      const p = eo(seg(o.t, o.t0 + k * st, o.t0 + k * st + dur));
      c.globalAlpha = (o.alpha ?? 1) * clamp(p * 1.6);
      const dx = o.from === 'up' ? 0 : (1 - p) * 90;
      const dy = o.from === 'up' ? (1 - p) * 60 : 0;
      c.fillText(word, cx + dx, y + li * o.size * lh + dy);
      cx += c.measureText(word).width + space;
      k++;
    }
  });
  c.restore();
  return lines.length * o.size * lh;
}

/** Text care se scrie literă cu literă, ca la mașina de scris (pentru stilul HUD). */
export function typed(c: Ctx, str: string, x: number, y: number, o: TextOpts & { t: number; t0: number; cps?: number; cursor?: boolean }) {
  const n = Math.floor(Math.max(0, o.t - o.t0) * (o.cps ?? 36));
  if (n <= 0) return;
  const shown = str.slice(0, n);
  setFont(c, o);
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  c.fillStyle = o.color ?? '#fff';
  c.textBaseline = 'top';
  c.fillText(shown, x, y);
  // cursorul clipește de 2 ori pe secundă, sub pragul de 3 schimbări pe secundă
  if (o.cursor && Math.floor(o.t * 2) % 2 === 0) c.fillRect(x + c.measureText(shown).width + 6, y, o.size * 0.55, o.size);
  c.restore();
}

/** Cea mai mare mărime de font (până la `size`) la care textul încape pe un rând de `maxW`. */
export function fitSize(c: Ctx, text: string, font: string, weight: number, size: number, maxW: number) {
  setFont(c, { size, font, weight });
  const w = c.measureText(text).width;
  return w > maxW ? Math.floor((size * maxW) / w) : size;
}

/** Numărul care „numără” de la 0 la valoarea finală. */
export function countUp(target: number, t: number, t0: number, dur: number) {
  return target * eo(seg(t, t0, t0 + dur));
}

/* ---------- forme ---------- */

/** Pinul mare de hartă, cu vârful în (x, y). */
export function bigPin(c: Ctx, x: number, y: number, s: number, fill: string, rim: string, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.3)';
  c.beginPath();
  c.ellipse(0, 6, 34, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-12, -28, -58, -62, -58, -112);
  c.arc(0, -112, 58, Math.PI, 0);
  c.bezierCurveTo(58, -62, 12, -28, 0, 0);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = rim;
  c.stroke();
  c.fillStyle = rim;
  c.beginPath();
  c.arc(0, -112, 22, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Un inel care se extinde dintr-un punct și se stinge, la fiecare `period` secunde. */
export function ring(c: Ctx, x: number, y: number, t: number, period: number, color: string, maxR = 160) {
  if (t < 0) return;
  const q = (t % period) / period;
  c.save();
  c.globalAlpha = 1 - q;
  c.strokeStyle = color;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(x, y, 20 + q * maxR, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

/** Gradient vertical peste tot cadrul, de la o culoare opacă spre transparent. */
export function scrim(c: Ctx, color: string, y0: number, y1: number, from = 0.94) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, withAlpha(color, from));
  g.addColorStop(0.35, withAlpha(color, from));
  g.addColorStop(1, withAlpha(color, 0));
  c.fillStyle = g;
  c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
}

/** Margini întunecate, ca la obiectivul unei camere. */
export function vignette(c: Ctx, strength = 0.6) {
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

export function withAlpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** O pastilă cu text, cu colțuri complet rotunjite; întoarce lățimea. */
export function chip(c: Ctx, text: string, x: number, y: number, o: { size: number; bg: string; fg: string; font?: string; weight?: number; padX?: number; alpha?: number }) {
  c.font = `${o.weight ?? 800} ${o.size}px "${o.font ?? 'Inter'}", sans-serif`;
  const padX = o.padX ?? o.size * 0.7;
  const h = o.size * 1.9;
  const w = c.measureText(text).width + padX * 2;
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  c.fillStyle = o.bg;
  roundRect(c, x, y, w, h, h / 2);
  c.fill();
  c.fillStyle = o.fg;
  c.textBaseline = 'middle';
  c.fillText(text, x + padX, y + h / 2 + 2);
  c.restore();
  return w;
}

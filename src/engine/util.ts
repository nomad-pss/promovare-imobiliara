import type { Img } from './types';
import { getLang } from './i18n';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** Progresul animației unui element care începe la `delay` și durează `dur` secunde. */
export const appear = (lt: number, delay: number, dur: number) => ease((lt - delay) / dur);

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
/** Culoarea textului care se citește bine pe culoarea de accent. */
export const onColor = (hex: string) => (lum(hex) > 0.6 ? '#111111' : '#ffffff');

export const fmt = (n: number) => new Intl.NumberFormat(getLang() === 'en' ? 'en-US' : 'ro-RO').format(Math.round(n));
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function wrap(c: Ctx, str: string, maxW: number): string[] {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (c.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

export interface TextOpts {
  size: number;
  font?: string;
  weight?: number;
  color?: string;
  align?: CanvasTextAlign;
  maxW?: number;
  lh?: number;
  alpha?: number;
  dy?: number;
  shadow?: boolean;
}

export function setFont(c: Ctx, o: TextOpts) {
  c.font = `${o.weight ?? 700} ${o.size}px "${o.font ?? 'Inter'}", sans-serif`;
}

/** Măsoară un text cu rânduri împachetate. */
export function measureText(c: Ctx, str: string, o: TextOpts) {
  setFont(c, o);
  const lines = wrap(c, str, o.maxW ?? W - 280);
  return { h: lines.length * o.size * (o.lh ?? 1.08), w: Math.max(0, ...lines.map((l) => c.measureText(l).width)) };
}

/** Desenează un text cu rânduri împachetate și întoarce înălțimea lui. */
export function drawText(c: Ctx, str: string, x: number, y: number, o: TextOpts): number {
  setFont(c, o);
  const lh = o.lh ?? 1.08;
  const lines = wrap(c, str, o.maxW ?? W - 280);
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  c.fillStyle = o.color ?? '#fff';
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'top';
  if (o.shadow) {
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 28;
    c.shadowOffsetY = 4;
  }
  lines.forEach((l, k) => c.fillText(l, x, y + (o.dy ?? 0) + k * o.size * lh));
  c.restore();
  return lines.length * o.size * lh;
}

/** Desenează poza să acopere tot cadrul, cu efect Ken Burns (zoom + panoramare). */
export function drawCover(c: Ctx, img: Img, u: number, dir: number, kb: number) {
  u = clamp(u, 0, 1.25);
  const z = 1 + kb * clamp(dir % 2 ? 1 - u : u);
  const sc = Math.max(W / img.width, H / img.height) * z;
  const w = img.width * sc;
  const h = img.height * sc;
  const ox = (dir % 4 < 2 ? -1 : 1) * (clamp(u) - 0.5) * (w - W) * 0.7;
  c.drawImage(img, (W - w) / 2 + ox, (H - h) / 2, w, h);
}

/** Versiune foarte estompată a unei poze, folosită ca fundal (ieftină: micșorare + mărire). */
export function blurOf(img: Img): HTMLCanvasElement {
  const s = makeCanvas(27, 48);
  const sc = s.getContext('2d')!;
  const k = Math.max(27 / img.width, 48 / img.height);
  sc.drawImage(img, (27 - img.width * k) / 2, (48 - img.height * k) / 2, img.width * k, img.height * k);
  const m = makeCanvas(135, 240);
  const mc = m.getContext('2d')!;
  mc.imageSmoothingQuality = 'high';
  mc.drawImage(s, 0, 0, 135, 240);
  return m;
}

/** Gradient întunecat în partea de jos, pentru lizibilitatea textului. */
export function shade(c: Ctx, from = 0.42, to = 0.82) {
  const g = c.createLinearGradient(0, H * from, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${to})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

export function tint(c: Ctx, color: string, alpha: number) {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fillRect(0, 0, W, H);
  c.restore();
}

/** Iconița de locație. */
export function drawPin(c: Ctx, x: number, y: number, color: string, alpha: number) {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, 16, Math.PI, 0);
  c.lineTo(x, y + 30);
  c.closePath();
  c.fill();
  c.fillStyle = '#000';
  c.globalAlpha = alpha * 0.35;
  c.beginPath();
  c.arc(x, y, 6, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** O „pastilă” colorată cu text centrat vertical. */
export function drawPill(c: Ctx, text: string, x: number, y: number, o: { size: number; bg: string; padX: number; h: number; alpha?: number }) {
  c.font = `800 ${o.size}px "Inter", sans-serif`;
  const w = c.measureText(text).width + o.padX * 2;
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  c.fillStyle = o.bg;
  roundRect(c, x, y, w, o.h, o.h / 2);
  c.fill();
  c.fillStyle = onColor(o.bg);
  c.textBaseline = 'middle';
  c.fillText(text, x + o.padX, y + o.h / 2 + 2);
  c.restore();
  return w;
}

import { drawOutro } from './outro';
import { STYLES } from './styles';
import { composite, transitionDur } from './transitions';
import type { Scene, Timeline, Transition } from './types';
import {
  H, W, appear, drawCover, drawPill, drawPin, drawText, ease, fmt, makeCanvas, measureText, roundRect, shade, tint,
  type Ctx,
} from './util';
import { tr } from './i18n';

/** Scenele clasice, la timpul local `lt` (secunde de la începutul scenei). */
function classicScene(c: Ctx, tl: Timeline, s: Scene, lt: number) {
  const th = tl.theme;
  const d = tl.listing;
  const hf = th.head;
  const hw = th.headWeight;
  const bebas = hf === 'Bebas Neue';
  c.globalAlpha = 1;
  c.shadowBlur = 0;

  switch (s.type) {
    case 'intro': {
      drawCover(c, s.photo!.img, (lt / s.dur) * 0.5, 1, th.kb);
      tint(c, '#000', 0.28);
      shade(c, 0.3, 0.85);
      const a1 = appear(lt, 0.15, 0.5), a2 = appear(lt, 0.4, 0.6), a3 = appear(lt, 0.7, 0.6);
      drawPill(c, tr(d.rent ? 'DE ÎNCHIRIAT' : 'DE VÂNZARE'), 80, 980 - (1 - a1) * 40, { size: 46, bg: th.acc, padX: 32, h: 84, alpha: a1 });
      const h = drawText(c, d.hook, 80, 1110, { size: bebas ? 170 : 118, font: hf, weight: hw, alpha: a2, dy: (1 - a2) * 60, shadow: true, lh: 1.02 });
      const loc = [d.zone, d.city].filter(Boolean).join(', ');
      if (loc) {
        drawPin(c, 100, 1150 + h + 22, th.acc, a3);
        drawText(c, loc, 140, 1150 + h, { size: 54, weight: 600, alpha: a3, dy: (1 - a3) * 30, shadow: true });
      }
      break;
    }
    case 'photo': {
      drawCover(c, s.photo!.img, lt / s.dur, s.i ?? 0, th.kb);
      if (d.price) drawPill(c, `${fmt(d.price)} ${d.cur}${d.rent ? tr('/lună') : ''}`, 80, 190, { size: 44, bg: th.acc, padX: 28, h: 78, alpha: 0.94 });
      if (s.cap) {
        const a = appear(lt, 0.2, 0.45);
        const o = { size: bebas ? 128 : 86, font: hf, weight: hw, lh: 1.05, maxW: W - 320 };
        const m = measureText(c, s.cap, o);
        const y = H - 560 - m.h;
        if (th.card) {
          c.save();
          c.globalAlpha = a * 0.94;
          c.fillStyle = th.bg;
          roundRect(c, 60, y - 36 - (1 - a) * 50, m.w + 80, m.h + 72, 28);
          c.fill();
          c.restore();
          drawText(c, s.cap, 100, y, { ...o, color: th.ink, alpha: a, dy: -(1 - a) * 50 });
        } else {
          shade(c, 0.45, 0.8);
          drawText(c, s.cap, 80, y, { ...o, alpha: a, dy: (1 - a) * 60, shadow: true });
          c.save();
          c.globalAlpha = a;
          c.fillStyle = th.acc;
          c.fillRect(80, y + m.h + 18, Math.min(m.w, 260) * a, 12);
          c.restore();
        }
      }
      break;
    }
    case 'stats': {
      c.drawImage(tl.blurFirst, 0, 0, W, H);
      tint(c, th.bg, 0.82);
      drawText(c, tr('Pe scurt'), 80, 300, { size: bebas ? 130 : 90, font: hf, weight: hw, color: th.ink, alpha: appear(lt, 0.05, 0.5) });
      const items = ([[d.area, tr('m² utili')], [d.rooms, tr('camere')], [d.floor, tr('etaj')], [d.year, tr('an construcție')]] as const)
        .filter((x) => x[0])
        .slice(0, 4);
      const cw = (W - 160 - 30) / 2;
      items.forEach(([val, label], k) => {
        const a = appear(lt, 0.25 + k * 0.15, 0.5);
        const cx = 80 + (k % 2) * (cw + 30);
        const cy = 520 + Math.floor(k / 2) * 300 - (1 - a) * 40;
        c.save();
        c.globalAlpha = a * 0.14;
        c.fillStyle = th.ink;
        roundRect(c, cx, cy, cw, 260, 30);
        c.fill();
        c.restore();
        drawText(c, val, cx + 36, cy + 36, { size: val.length > 5 ? 92 : 120, font: hf, weight: hw, color: th.acc, alpha: a, maxW: cw - 60, lh: 1 });
        drawText(c, label, cx + 36, cy + 180, { size: 44, weight: 600, color: th.ink, alpha: a, maxW: cw - 60 });
      });
      let y = 520 + Math.ceil(items.length / 2) * 300 + 30;
      d.feat.slice(0, 4).forEach((f, k) => {
        const a = appear(lt, 0.9 + k * 0.15, 0.45);
        c.save();
        c.globalAlpha = a;
        c.fillStyle = th.acc;
        c.beginPath();
        c.arc(104, y + 30, 14, 0, Math.PI * 2);
        c.fill();
        c.restore();
        y += drawText(c, f, 140, y, { size: 46, weight: 600, color: th.ink, alpha: a, dy: (1 - a) * 20, maxW: W - 320 }) + 26;
      });
      break;
    }
    case 'price': {
      c.drawImage(tl.blurLast, 0, 0, W, H);
      tint(c, th.bg, 0.8);
      const a = appear(lt, 0, 0.4);
      drawText(c, tr(d.rent ? 'Chirie lunară' : 'Preț'), 80, 640, { size: 60, weight: 600, color: th.ink, alpha: a });
      const v = d.price * ease(lt / 1.2);
      const h = drawText(c, `${fmt(v)} ${d.cur}`, 80, 740, { size: bebas ? 260 : 170, font: hf, weight: hw, color: th.acc, alpha: a, maxW: W - 160, lh: 1 });
      const area = parseFloat(String(d.area).replace(',', '.'));
      if (area && !d.rent) {
        const a2 = appear(lt, 1.1, 0.5);
        drawText(c, `${fmt(d.price / area)} ${d.cur} / m²`, 80, 780 + h, { size: 54, weight: 600, color: th.ink, alpha: a2, dy: (1 - a2) * 20 });
      }
      break;
    }
    case 'outro':
      drawOutro(c, tl, lt);
      break;
  }
}

/** Desenează o scenă: cu stilul temei, dacă are una pentru acest tip de scenă, altfel clasic. */
function drawScene(c: Ctx, tl: Timeline, s: Scene, lt: number) {
  const fn = tl.theme.style ? STYLES[tl.theme.style].scenes[s.type] : undefined;
  c.save();
  if (fn) fn(c, tl, s, lt);
  else classicScene(c, tl, s, lt);
  c.restore();
}

/** Tranziția care intră în scena `i` și durata ei (aceeași pentru imagine și pentru sunet). */
export function transitionAt(tl: Timeline, i: number): { kind: Transition; dur: number } {
  const sc = tl.scenes;
  const style = tl.theme.style ? STYLES[tl.theme.style] : undefined;
  const prev = sc[i - 1];
  const kind: Transition = prev ? (style ? style.transition(prev, sc[i], i) : tl.theme.trans) : 'fade';
  return { kind, dur: style?.dur ?? transitionDur(kind) };
}

/**
 * Desenează cadre complete ale video-ului. Fiecare instanță are propriile canvasuri auxiliare
 * pentru tranziții, așa că previzualizarea și exportul pot rula independent.
 */
export class FrameRenderer {
  private a = makeCanvas(W, H);
  private b = makeCanvas(W, H);
  private actx = this.a.getContext('2d')!;
  private bctx = this.b.getContext('2d')!;

  draw(c: Ctx, tl: Timeline, t: number) {
    const sc = tl.scenes;
    let i = sc.findIndex((s) => t < s.start + s.dur);
    if (i < 0) i = sc.length - 1;
    const s = sc[i];
    const lt = t - s.start;
    const style = tl.theme.style ? STYLES[tl.theme.style] : undefined;
    const prev = sc[i - 1];
    const { kind, dur: td } = transitionAt(tl, i);

    c.save();
    if (i === 0 || lt >= td) {
      drawScene(c, tl, s, lt);
    } else {
      const jobs: [Ctx, Scene, number][] = [[this.actx, prev, t - prev.start], [this.bctx, s, lt]];
      for (const [ctx, sc2, l] of jobs) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        drawScene(ctx, tl, sc2, l);
      }
      composite(kind, c, this.a, this.b, lt / td, tl.theme);
    }
    c.restore();
    // decorul stilului (ninsoare, ghirlandă…) stă deasupra și curge continuu, peste tranziții
    if (style?.overlay) {
      c.save();
      style.overlay(c, tl, t);
      c.restore();
    }
  }
}

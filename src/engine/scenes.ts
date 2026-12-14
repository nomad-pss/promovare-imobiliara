import type { Scene, Timeline } from './types';
import {
  H, W, appear, drawCover, drawPill, drawPin, drawText, ease, fmt, makeCanvas, measureText, onColor, roundRect, shade, tint,
  type Ctx,
} from './util';

const TRANSITION = 0.45;

/** Desenează o singură scenă la timpul local `lt` (secunde de la începutul scenei). */
function drawScene(c: Ctx, tl: Timeline, s: Scene, lt: number) {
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
      drawPill(c, d.rent ? 'DE ÎNCHIRIAT' : 'DE VÂNZARE', 80, 980 - (1 - a1) * 40, { size: 46, bg: th.acc, padX: 32, h: 84, alpha: a1 });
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
      if (d.price) drawPill(c, `${fmt(d.price)} ${d.cur}${d.rent ? '/lună' : ''}`, 80, 190, { size: 44, bg: th.acc, padX: 28, h: 78, alpha: 0.94 });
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
      drawText(c, 'Pe scurt', 80, 300, { size: bebas ? 130 : 90, font: hf, weight: hw, color: th.ink, alpha: appear(lt, 0.05, 0.5) });
      const items = ([[d.area, 'm² utili'], [d.rooms, 'camere'], [d.floor, 'etaj'], [d.year, 'an construcție']] as const)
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
      drawText(c, d.rent ? 'Chirie lunară' : 'Preț', 80, 640, { size: 60, weight: 600, color: th.ink, alpha: a });
      const v = d.price * ease(lt / 1.2);
      const h = drawText(c, `${fmt(v)} ${d.cur}`, 80, 740, { size: bebas ? 260 : 170, font: hf, weight: hw, color: th.acc, alpha: a, maxW: W - 160, lh: 1 });
      const area = parseFloat(String(d.area).replace(',', '.'));
      if (area && !d.rent) {
        const a2 = appear(lt, 1.1, 0.5);
        drawText(c, `${fmt(d.price / area)} ${d.cur} / m²`, 80, 780 + h, { size: 54, weight: 600, color: th.ink, alpha: a2, dy: (1 - a2) * 20 });
      }
      break;
    }
    case 'outro': {
      c.fillStyle = th.bg;
      c.fillRect(0, 0, W, H);
      const n = Math.min(3, tl.photos.length);
      const tw = (W - 160 - (n - 1) * 20) / n;
      for (let k = 0; k < n; k++) {
        const a = appear(lt, k * 0.12, 0.5);
        const x = 80 + k * (tw + 20);
        const y = 260 - (1 - a) * 40;
        const img = tl.photos[k].img;
        const sc = Math.max(tw / img.width, (tw * 1.25) / img.height);
        c.save();
        c.globalAlpha = a;
        roundRect(c, x, y, tw, tw * 1.25, 24);
        c.clip();
        c.drawImage(img, x + (tw - img.width * sc) / 2, y + (tw * 1.25 - img.height * sc) / 2, img.width * sc, img.height * sc);
        c.restore();
      }
      const y0 = 300 + tw * 1.25;
      const a1 = appear(lt, 0.35, 0.5), a2 = appear(lt, 0.6, 0.5), a3 = appear(lt, 0.85, 0.5);
      const h = drawText(c, 'Programează o vizionare', 80, y0, { size: bebas ? 150 : 100, font: hf, weight: hw, color: th.ink, alpha: a1, dy: (1 - a1) * 40, lh: 1.02 });
      if (d.phone) {
        c.font = '800 76px "Inter", sans-serif';
        const pw = c.measureText(d.phone).width + 90;
        const py = y0 + h + 50;
        const pulse = 1 + 0.03 * Math.sin(lt * 6) * a2;
        c.save();
        c.globalAlpha = a2;
        c.translate(80 + pw / 2, py + 60);
        c.scale(pulse, pulse);
        c.fillStyle = th.acc;
        roundRect(c, -pw / 2, -60, pw, 120, 60);
        c.fill();
        c.fillStyle = onColor(th.acc);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(d.phone, 0, 4);
        c.restore();
      }
      if (d.agent) {
        const role = d.seller === 'agent' ? 'Agent imobiliar' : d.seller === 'owner' ? 'Direct de la proprietar' : '';
        const ny = y0 + h + 220;
        drawText(c, d.agent, 80, ny, { size: 50, weight: 600, color: th.ink, alpha: a3 });
        if (role) drawText(c, role, 80, ny + 66, { size: 38, weight: 500, color: th.ink, alpha: a3 * 0.75 });
      }
      break;
    }
  }
}

/**
 * Desenează cadre complete ale video-ului. Fiecare instanță are propriul canvas auxiliar
 * pentru tranziții, așa că previzualizarea și exportul pot rula independent.
 */
export class FrameRenderer {
  private off = makeCanvas(W, H);
  private octx = this.off.getContext('2d')!;

  draw(c: Ctx, tl: Timeline, t: number) {
    const sc = tl.scenes;
    let i = sc.findIndex((s) => t < s.start + s.dur);
    if (i < 0) i = sc.length - 1;
    const s = sc[i];
    const lt = t - s.start;
    if (i === 0 || lt >= TRANSITION) {
      drawScene(c, tl, s, lt);
      return;
    }
    const p = ease(lt / TRANSITION);
    const prev = sc[i - 1];
    const kind = tl.theme.trans;

    if (kind === 'flash') {
      if (p < 0.5) drawScene(c, tl, prev, t - prev.start);
      else drawScene(c, tl, s, lt);
      c.save();
      c.globalAlpha = 1 - Math.abs(p - 0.5) * 2;
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      c.restore();
      return;
    }

    c.save();
    if (kind === 'slide') c.translate(-W * 0.35 * p, 0);
    drawScene(c, tl, prev, t - prev.start);
    c.restore();

    this.octx.setTransform(1, 0, 0, 1, 0, 0);
    this.octx.clearRect(0, 0, W, H);
    drawScene(this.octx, tl, s, lt);

    c.save();
    if (kind === 'slide') {
      c.drawImage(this.off, W * (1 - p), 0);
    } else if (kind === 'zoom') {
      c.globalAlpha = p;
      const z = 1.18 - 0.18 * p;
      c.translate(W / 2, H / 2);
      c.scale(z, z);
      c.translate(-W / 2, -H / 2);
      c.drawImage(this.off, 0, 0);
    } else {
      c.globalAlpha = p;
      c.drawImage(this.off, 0, 0);
    }
    c.restore();
  }
}

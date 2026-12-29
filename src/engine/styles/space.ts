/* Orbită: spațiu adânc, HUD de navă, ținte care se blochează, zbor prin portaluri și salt în hiperspațiu. */
import { coverRect, eio, eo, eob, fitSize, kinetic, lerp, rng, seg, typed, vignette, withAlpha, countUp } from '../fx';
import { drawOutro } from '../outro';
import type { Theme } from '../types';
import { H, W, drawText, fmt, measureText, type Ctx } from '../util';
import { dealLabel, facts, headline, location, pad2, perSqm, type StyleDef } from './common';
import { tr } from '../i18n';

const MONO = 'JetBrains Mono';
const teal = (th: Theme) => th.acc2 ?? '#4FB3A9';

/** Cerul înstelat; stelele apropiate coboară mai repede (paralaxă). */
function stars(c: Ctx, th: Theme, T: number) {
  c.fillStyle = th.bg;
  c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W * 0.7, H * 0.3, 0, W * 0.7, H * 0.3, H * 0.7);
  g.addColorStop(0, withAlpha(teal(th), 0.12));
  g.addColorStop(1, withAlpha(teal(th), 0));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const r = rng(3);
  c.fillStyle = '#ffffff';
  for (let k = 0; k < 220; k++) {
    const x = r() * W, y0 = r() * H, z = r(), ph = r() * 6.28;
    const y = (y0 + T * 24 * (0.3 + z * 1.4)) % H;
    c.globalAlpha = (0.3 + 0.7 * z) * (0.65 + 0.35 * Math.sin(T * 1.4 + ph));
    c.beginPath();
    c.arc(x, y, 0.8 + z * 2.4, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Planeta: un arc mare, cu atmosferă luminoasă și lumini de orașe. */
function planet(c: Ctx, th: Theme, cx: number, cy: number, R: number) {
  c.save();
  c.shadowColor = teal(th);
  c.shadowBlur = 90;
  const g = c.createRadialGradient(cx, cy - R * 0.3, R * 0.2, cx, cy, R);
  g.addColorStop(0, '#163a5c');
  g.addColorStop(1, '#0b2238');
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.save();
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.clip();
  const r = rng(21);
  c.fillStyle = th.acc;
  for (let k = 0; k < 160; k++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 1.6;
    const d = R * (0.7 + r() * 0.3);
    c.globalAlpha = 0.25 + r() * 0.6;
    c.beginPath();
    c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5 + r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  c.save();
  c.strokeStyle = withAlpha(teal(th), 0.8);
  c.lineWidth = 6;
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

/** Ținta circulară care se rotește și se strânge. */
function reticle(c: Ctx, x: number, y: number, r: number, rot: number, color: string, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.translate(x, y);
  c.rotate(rot);
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    c.arc(0, 0, r, k * (Math.PI / 2) + 0.18, (k + 1) * (Math.PI / 2) - 0.18);
    c.stroke();
    c.beginPath();
    c.moveTo(r + 14, 0);
    c.lineTo(r + 44, 0);
    c.stroke();
    c.rotate(Math.PI / 2);
  }
  c.restore();
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - 22, y);
  c.lineTo(x + 22, y);
  c.moveTo(x, y - 22);
  c.lineTo(x, y + 22);
  c.stroke();
  c.restore();
}

/** Colțurile unui cadru HUD. */
function hud(c: Ctx, x: number, y: number, w: number, h: number, len: number, color: string, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = 6;
  c.lineCap = 'square';
  c.beginPath();
  for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    c.moveTo(px, py + dy * len);
    c.lineTo(px, py);
    c.lineTo(px + dx * len, py);
  }
  c.stroke();
  c.restore();
}

function scanlines(c: Ctx) {
  c.fillStyle = 'rgba(0,0,0,.09)';
  for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
}

function mono(c: Ctx, text: string, x: number, y: number, o: { size: number; color: string; alpha?: number; align?: CanvasTextAlign }) {
  drawText(c, text, x, y, { size: o.size, font: MONO, weight: 700, color: o.color, alpha: o.alpha, align: o.align, maxW: 2000 });
}

export const space: StyleDef = {
  dur: 0.75,
  transition(prev, next) {
    if (next.type === 'photo' && prev.type === 'photo') return 'portal';
    if (next.type === 'photo' || next.type === 'stats') return 'warp';
    if (next.type === 'price') return 'portal';
    return 'fade';
  },
  scenes: {
    intro(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      const T = s.start + lt;
      stars(c, th, T);
      planet(c, th, 540, lerp(H + 760, H + 460, eio(lt / s.dur)), 1150);
      // ținta se strânge pe locul anunțului
      const lock = eio(seg(lt, 0.2, 1.6));
      const locked = lt > 1.6;
      reticle(c, 540, 1200, lerp(620, 150, lock), lt * 0.7, locked ? th.acc : teal(th), eo(seg(lt, 0, 0.4)));
      if (locked) typed(c, tr('ȚINTĂ BLOCATĂ'), 390, 1390, { size: 30, font: MONO, weight: 700, color: th.acc, t: lt, t0: 1.6, cps: 30 });
      typed(c, `> ${dealLabel(tl).toUpperCase()}`, 70, 290, { size: 32, font: MONO, weight: 700, color: teal(th), t: lt, t0: 0, cps: 40, cursor: lt < 0.9 });
      const h = kinetic(c, d.hook, 70, 350, { size: 82, font: th.head, weight: th.headWeight, color: th.ink, t: lt, t0: 0.25, maxW: 940, lh: 1.08, from: 'up' });
      const loc = location(tl);
      if (loc) typed(c, `◎ ${loc}`, 70, 350 + h + 28, { size: 34, font: MONO, weight: 700, color: th.acc, t: lt, t0: 0.9, cps: 40 });
    },

    photo(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      const i = s.i ?? 0, n = tl.photos.length;
      const u = lt / s.dur;
      coverRect(c, s.photo!.img, 0, 0, W, H, i % 2 ? lerp(0.7, 0.3, u) : lerp(0.3, 0.7, u), lerp(1.1, 1.0, eo(u)));
      vignette(c, 0.75);
      const g = c.createLinearGradient(0, H * 0.5, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,.85)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      scanlines(c);
      // cadrul HUD se închide peste poză
      const k = lerp(1.16, 1, eob(seg(lt, 0, 0.55), 1.4));
      const fw = (W - 112) * k, fh = (H - 420) * k;
      hud(c, (W - fw) / 2, (H - fh) / 2 - 60, fw, fh, 70, teal(th), eo(seg(lt, 0, 0.3)));
      mono(c, `CAM ${pad2(i + 1)}/${pad2(n)}`, 90, 250, { size: 28, color: teal(th) });
      if (Math.floor((s.start + lt) * 1) % 2 === 0) {
        c.fillStyle = '#ff4d4d';
        c.beginPath();
        c.arc(W - 200, 266, 10, 0, Math.PI * 2);
        c.fill();
      }
      mono(c, 'REC', W - 90, 250, { size: 28, color: '#ffffff', align: 'right' });
      if (d.price) mono(c, `${fmt(d.price)} ${d.cur}${d.rent ? tr('/LUNĂ') : ''}`, W - 90, 296, { size: 28, color: th.acc, align: 'right' });
      if (s.cap) {
        const o = { size: 70, font: th.head, weight: th.headWeight, maxW: 920, lh: 1.08 };
        const m = measureText(c, s.cap, o);
        const y = 1390 - m.h;
        kinetic(c, s.cap, 80, y, { ...o, color: '#ffffff', t: lt, t0: 0.15, from: 'up', shadow: true });
        c.fillStyle = th.acc;
        c.fillRect(80, y + m.h + 14, Math.min(m.w, 320) * eo(seg(lt, 0.3, 0.8)), 10);
      }
      const loc = location(tl);
      if (loc) typed(c, `◎ ${loc.toUpperCase()}`, 80, 1440, { size: 28, font: MONO, weight: 700, color: teal(th), t: lt, t0: 0.4, cps: 45 });
    },

    stats(c, tl, s, lt) {
      const th = tl.theme;
      stars(c, th, s.start + lt);
      hud(c, 50, 220, W - 100, 1290, 60, teal(th), eo(seg(lt, 0, 0.4)));
      typed(c, tr('> DATE TEHNICE'), 90, 290, { size: 34, font: MONO, weight: 700, color: teal(th), t: lt, t0: 0, cps: 36, cursor: lt < 0.7 });
      let y = 350;
      const big = headline(tl);
      if (big) {
        const p = eob(seg(lt, 0.1, 0.7), 1.4);
        c.save();
        c.shadowColor = th.acc;
        c.shadowBlur = 50;
        drawText(c, fmt(countUp(big.value, lt, 0.1, 1.1)) + big.unit, 90, y + (1 - p) * 50, { size: 200, font: th.head, weight: th.headWeight, color: th.acc, lh: 1, alpha: Math.min(1, p * 2) });
        c.restore();
        mono(c, big.label.toUpperCase(), 94, y + 230, { size: 30, color: th.ink, alpha: eo(seg(lt, 0.6, 1)) });
        y += 360;
      }
      facts(tl).forEach((f, k) => {
        const t0 = 0.9 + k * 0.35;
        if (lt < t0) return;
        c.fillStyle = teal(th);
        c.fillRect(94, y + 12, 16, 16);
        typed(c, f, 130, y, { size: 38, font: MONO, weight: 700, color: th.ink, t: lt, t0, cps: 42 });
        y += 80;
      });
    },

    price(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      stars(c, th, s.start + lt);
      planet(c, th, 540, lerp(-900, -620, eio(lt / s.dur)), 1100);
      reticle(c, 540, 900, 340 + 10 * Math.sin(lt * 2), lt * 0.4, th.acc, eo(seg(lt, 0, 0.5)) * 0.8);
      typed(c, tr(d.rent ? '> CHIRIE LUNARĂ' : '> PREȚ'), 300, 620, { size: 34, font: MONO, weight: 700, color: teal(th), t: lt, t0: 0, cps: 30 });
      const txt = `${fmt(countUp(d.price, lt, 0.1, 1.2))} ${d.cur}`;
      const size = fitSize(c, `${fmt(d.price)} ${d.cur}`, th.head, th.headWeight, 140, 940);
      const p = eob(seg(lt, 0, 0.7), 1.4);
      c.save();
      c.shadowColor = th.acc;
      c.shadowBlur = 60;
      drawText(c, txt, W / 2, 900 - size / 2 + (1 - p) * 40, { size, font: th.head, weight: th.headWeight, color: th.acc, align: 'center', maxW: 2000, lh: 1, alpha: Math.min(1, p * 2) });
      c.restore();
      const sqm = perSqm(tl);
      if (sqm) mono(c, `${fmt(sqm)} ${d.cur}/M²`, W / 2, 1080, { size: 34, color: th.ink, align: 'center', alpha: eo(seg(lt, 1.2, 1.6)) });
      const loc = location(tl);
      if (loc) typed(c, `◎ ${loc.toUpperCase()}`, 120, 1320, { size: 32, font: MONO, weight: 700, color: teal(th), t: lt, t0: 1.0, cps: 40 });
    },

    outro(c, tl, s, lt) {
      stars(c, tl.theme, s.start + lt);
      drawOutro(c, tl, lt, false);
    },
  },
};

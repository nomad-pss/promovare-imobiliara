/* Cadrul comun al temelor de sezon și de sărbători. O temă își dă fundalul, ilustrația din intro,
   iconița, decorul continuu și câteva alegeri (rama pozelor, eticheta de preț, urarea de la final);
   scenele, animațiile textului și ritmul sunt aceleași, ca toate temele să se comporte la fel de bine. */
import { countUp, coverRect, eio, eo, eob, fitSize, kinetic, lerp, photoCard, scrim, seg, withAlpha } from '../fx';
import { drawOutro } from '../outro';
import type { Scene, SceneType, Theme, Timeline, Transition } from '../types';
import { H, W, drawText, fmt, roundRect, type Ctx } from '../util';
import { dealLabel, facts, headline, location, pad2, perSqm, type StyleDef } from './common';
import { tr } from '../i18n';

export type Backdrop = 'intro' | 'stats' | 'price' | 'outro';

export interface SeasonCfg {
  /** Fundalul scenelor fără poză; `t` = timpul absolut, `lt` = timpul în scenă. */
  backdrop(c: Ctx, th: Theme, t: number, lt: number, where: Backdrop): void;
  /** Ilustrația mare din intro, deasupra titlului (y < ~950). */
  hero(c: Ctx, tl: Timeline, s: Scene, lt: number, t: number): void;
  /** Iconița temei (dovleac, inimă, frunză…), centrată în (x, y), cam 60·s pixeli. */
  icon(c: Ctx, x: number, y: number, s: number, th: Theme, t: number): void;
  /** Decorul care rămâne peste tot video-ul (lilieci, confetti, frunze care cad). */
  overlay?(c: Ctx, th: Theme, t: number): void;
  /** Cum apar pozele. */
  frame: 'polaroid' | 'card' | 'full' | 'arch';
  /** Cum apare prețul. */
  price: 'tag' | 'burst' | 'card';
  /** Urarea de la final. */
  greeting: string;
  /** Tranzițiile dintre poze, pe rând. */
  photoFx: Transition[];
  /** Tranziția cu care intră fiecare tip de scenă (prima poză, „pe scurt”, preț, final). */
  into: Partial<Record<SceneType, Transition>>;
  dur?: number;
}

const second = (th: Theme) => th.acc2 ?? th.acc;

/** Eticheta de preț din colțul pozelor. */
function priceChip(c: Ctx, tl: Timeline, x: number, y: number, alpha: number) {
  const th = tl.theme, d = tl.listing;
  if (!d.price) return;
  c.font = '800 40px "Inter", sans-serif';
  const label = `${fmt(d.price)} ${d.cur}${d.rent ? tr('/lună') : ''}`;
  const w = c.measureText(label).width + 56;
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = th.acc;
  roundRect(c, x, y, w, 76, 38);
  c.fill();
  c.fillStyle = '#ffffff';
  c.textBaseline = 'middle';
  c.fillText(label, x + 28, y + 40);
  c.restore();
}

/** Calea unei arcade: dreptunghi cu partea de sus semicirculară. */
function archPath(c: Ctx, x: number, y: number, w: number, h: number) {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + w / 2);
  c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h);
  c.closePath();
}

/** Stea cu `n` colțuri, pentru eticheta de tip „explozie”. */
function starburst(c: Ctx, x: number, y: number, r: number, n: number, rot: number) {
  c.beginPath();
  for (let k = 0; k <= n * 2; k++) {
    const a = (k / (n * 2)) * Math.PI * 2 + rot;
    const rr = k % 2 ? r * 0.84 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (k) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.closePath();
}

export function seasonStyle(cfg: SeasonCfg): StyleDef {
  return {
    dur: cfg.dur ?? 0.75,
    transition(prev, next) {
      if (next.type === 'photo' && prev.type === 'photo') return cfg.photoFx[(next.i ?? 0) % cfg.photoFx.length];
      return cfg.into[next.type] ?? 'fade';
    },
    overlay: cfg.overlay ? (c, tl, t) => cfg.overlay!(c, tl.theme, t) : undefined,
    scenes: {
      intro(c, tl, s, lt) {
        const th = tl.theme, d = tl.listing;
        const t = s.start + lt;
        cfg.backdrop(c, th, t, lt, 'intro');
        cfg.hero(c, tl, s, lt, t);
        const who = d.seller === 'owner' ? tr(' · direct de la proprietar') : '';
        drawText(c, (dealLabel(tl) + who).toUpperCase(), 70, 1010, { size: 32, weight: 800, color: second(th), alpha: eo(seg(lt, 0, 0.4)), shadow: true });
        const h = kinetic(c, d.hook, 70, 1060, { size: 100, font: th.head, weight: th.headWeight, color: th.ink, t: lt, t0: 0.25, maxW: 940, lh: 1.04, from: 'up', shadow: true });
        const loc = location(tl);
        if (loc) drawText(c, loc, 70, 1060 + h + 20, { size: 42, weight: 600, color: th.ink, alpha: eo(seg(lt, 0.8, 1.2)), shadow: true });
        priceChip(c, tl, 70, 1060 + h + 100, eo(seg(lt, 1.2, 1.6)));
      },

      photo(c, tl, s, lt) {
        const th = tl.theme;
        const img = s.photo!.img;
        const i = s.i ?? 0, n = tl.photos.length;
        const u = lt / s.dur;
        const t = s.start + lt;
        const cap = s.cap || location(tl);
        const pan = lerp(i % 2 ? 0.75 : 0.25, i % 2 ? 0.3 : 0.7, eio(u));
        if (cfg.frame === 'full') {
          coverRect(c, img, 0, 0, W, H, pan, lerp(1.04, 1.14, u));
          scrim(c, th.bg, H, 1250, 0.92);
          if (cap) drawText(c, cap, 70, 1470, { size: 62, font: th.head, weight: th.headWeight, color: th.ink, maxW: 900, alpha: eo(seg(lt, 0.25, 0.7)), shadow: true, lh: 1.04 });
          priceChip(c, tl, 70, 1700, eo(seg(lt, 0.4, 0.8)));
          drawText(c, `${pad2(i + 1)} / ${pad2(n)}`, W - 70, 1714, { size: 36, weight: 800, color: second(th), align: 'right' });
          return;
        }
        // celelalte rame stau pe fundalul temei, peste o variantă încețoșată a pozei
        c.fillStyle = th.bg;
        c.fillRect(0, 0, W, H);
        c.save();
        c.filter = 'blur(30px)';
        c.globalAlpha = 0.5;
        coverRect(c, img, -40, -40, W + 80, H + 80, 0.5, 1.2);
        c.restore();
        c.fillStyle = withAlpha(th.bg, 0.5);
        c.fillRect(0, 0, W, H);
        const zoom = lerp(1, 1.08, u);
        const pop = eob(seg(lt, 0, 0.5), 1.2);
        if (cfg.frame === 'polaroid') {
          const pw = 900, ph = 1020, top = 330;
          const rot = (((i % 2 ? 1 : -1) * 2.6 + Math.sin(lt * 0.9) * 0.6) * Math.PI) / 180;
          c.save();
          c.translate(540, top + ph / 2);
          c.rotate(rot);
          c.save();
          c.shadowColor = 'rgba(0,0,0,.45)';
          c.shadowBlur = 50;
          c.shadowOffsetY = 20;
          c.fillStyle = '#FBF8F1';
          c.fillRect(-pw / 2, -ph / 2, pw, ph);
          c.restore();
          coverRect(c, img, -pw / 2 + 30, -ph / 2 + 30, pw - 60, 820, pan, zoom);
          if (cap) drawText(c, cap, 0, ph / 2 - 140, { size: 56, font: th.head, weight: th.headWeight, color: '#2A2A2A', align: 'center', maxW: pw - 80, alpha: eo(seg(lt, 0.3, 0.8)), lh: 1 });
          cfg.icon(c, pw / 2 - 40, -ph / 2 + 30, 1.3, th, t);
          c.restore();
        } else if (cfg.frame === 'arch') {
          const aw = 880, ah = 1120, ax = 100, ay = 300 + (1 - pop) * 80;
          c.save();
          c.shadowColor = 'rgba(0,0,0,.4)';
          c.shadowBlur = 50;
          archPath(c, ax - 16, ay - 16, aw + 32, ah + 32);
          c.fillStyle = th.acc;
          c.fill();
          c.restore();
          c.save();
          archPath(c, ax, ay, aw, ah);
          c.clip();
          coverRect(c, img, ax, ay, aw, ah, pan, zoom);
          c.restore();
          if (cap) drawText(c, cap, 540, ay + ah + 50, { size: 58, font: th.head, weight: th.headWeight, color: th.ink, align: 'center', maxW: 940, alpha: eo(seg(lt, 0.3, 0.8)), shadow: true, lh: 1.04 });
          cfg.icon(c, 540, ay - 10, 1.4, th, t);
        } else {
          const cw = 940, ch = 1160, cy = 300 + (1 - pop) * 80;
          c.save();
          c.shadowColor = withAlpha(th.acc, 0.55);
          c.shadowBlur = 70;
          c.fillStyle = th.acc;
          roundRect(c, 70 - 10, cy - 10, cw + 20, ch + 20, 52);
          c.fill();
          c.restore();
          photoCard(c, img, 70, cy, cw, ch, 44, pan, zoom);
          if (cap) drawText(c, cap, 70, cy + ch + 46, { size: 58, font: th.head, weight: th.headWeight, color: th.ink, maxW: 940, alpha: eo(seg(lt, 0.3, 0.8)), shadow: true, lh: 1.04 });
          cfg.icon(c, 70 + cw - 30, cy + 30, 1.4, th, t);
        }
        priceChip(c, tl, 70, 1700, eo(seg(lt, 0.4, 0.8)));
        drawText(c, `${pad2(i + 1)} / ${pad2(n)}`, W - 70, 1714, { size: 36, weight: 800, color: second(th), align: 'right', shadow: true });
      },

      stats(c, tl, s, lt) {
        const th = tl.theme;
        const t = s.start + lt;
        cfg.backdrop(c, th, t, lt, 'stats');
        drawText(c, tr('PE SCURT'), 70, 300, { size: 32, weight: 800, color: second(th), alpha: eo(seg(lt, 0, 0.3)), shadow: true });
        let y = 350;
        const big = headline(tl);
        if (big) {
          const p = eob(seg(lt, 0, 0.6), 1.4);
          drawText(c, fmt(countUp(big.value, lt, 0.1, 1.1)) + big.unit, 70, y + (1 - p) * 60, { size: 210, font: th.head, weight: th.headWeight, color: th.acc, lh: 1, alpha: Math.min(1, p * 2), shadow: true });
          drawText(c, big.label, 74, y + 232, { size: 42, weight: 600, color: th.ink, alpha: eo(seg(lt, 0.5, 0.9)), shadow: true });
          y += 370;
        }
        facts(tl).forEach((f, k) => {
          const q = eob(seg(lt, 0.8 + k * 0.22, 1.3 + k * 0.22), 1.3);
          if (q <= 0) return;
          const x = lerp(-700, 70, q);
          c.save();
          c.globalAlpha = Math.min(1, q * 2);
          c.font = '700 46px "Inter", sans-serif';
          const w = c.measureText(f).width + 150;
          c.fillStyle = withAlpha(th.bg, 0.78);
          roundRect(c, x, y, w, 92, 46);
          c.fill();
          c.strokeStyle = withAlpha(th.acc, 0.8);
          c.lineWidth = 3;
          c.stroke();
          cfg.icon(c, x + 52, y + 46, 0.62, th, t + k);
          c.fillStyle = th.ink;
          c.textBaseline = 'middle';
          c.fillText(f, x + 100, y + 49);
          c.restore();
          y += 116;
        });
      },

      price(c, tl, s, lt) {
        const th = tl.theme, d = tl.listing;
        const t = s.start + lt;
        cfg.backdrop(c, th, t, lt, 'price');
        const label = tr(d.rent ? 'Chirie lunară' : 'Preț');
        const final = `${fmt(d.price)} ${d.cur}`;
        const txt = `${fmt(countUp(d.price, lt, 0.2, 1.2))} ${d.cur}`;
        const sqm = perSqm(tl);
        if (cfg.price === 'burst') {
          const q = eob(seg(lt, 0, 0.6), 1.5);
          c.save();
          c.translate(540, 900);
          c.rotate((1 - q) * -0.8 + Math.sin(lt * 1.5) * 0.03);
          c.scale(q, q);
          c.save();
          c.shadowColor = 'rgba(0,0,0,.45)';
          c.shadowBlur = 50;
          starburst(c, 0, 0, 470, 22, lt * 0.15);
          c.fillStyle = th.acc;
          c.fill();
          c.restore();
          starburst(c, 0, 0, 430, 22, lt * 0.15);
          c.strokeStyle = withAlpha('#ffffff', 0.6);
          c.lineWidth = 6;
          c.stroke();
          const fg = th.bg;
          drawText(c, label.toUpperCase(), 0, -170, { size: 54, font: th.head, weight: th.headWeight, color: fg, align: 'center', maxW: 2000 });
          drawText(c, txt, 0, -90, { size: fitSize(c, final, th.head, th.headWeight, 150, 700), font: th.head, weight: th.headWeight, color: fg, align: 'center', maxW: 2000, lh: 1 });
          if (sqm) drawText(c, `${fmt(sqm)} ${d.cur} / m²`, 0, 120, { size: 40, weight: 700, color: fg, align: 'center', maxW: 2000, alpha: eo(seg(lt, 1.2, 1.6)) });
          c.restore();
          return;
        }
        if (cfg.price === 'tag') {
          // eticheta cade, se leagănă pe sfoară și se oprește
          const drop = eob(seg(lt, 0, 0.7), 1.3);
          const hx = 540, hy = lerp(-200, 700, drop);
          const swing = (Math.sin(lt * 2.4) * 4 * (1 - eo(seg(lt, 0.6, 3))) * Math.PI) / 180;
          c.strokeStyle = th.acc;
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(hx, 0);
          c.lineTo(hx, hy);
          c.stroke();
          c.save();
          c.translate(hx, hy);
          c.rotate(swing);
          const tw = 820, th2 = 460;
          c.save();
          c.shadowColor = 'rgba(0,0,0,.4)';
          c.shadowBlur = 40;
          c.shadowOffsetY = 16;
          c.fillStyle = '#FBF8F1';
          c.beginPath();
          c.moveTo(-90, 0);
          c.lineTo(90, 0);
          c.lineTo(tw / 2, 120);
          c.lineTo(tw / 2, th2);
          c.lineTo(-tw / 2, th2);
          c.lineTo(-tw / 2, 120);
          c.closePath();
          c.fill();
          c.restore();
          cfg.icon(c, 0, 46, 0.7, th, t);
          drawText(c, label, 0, 110, { size: 44, font: th.head, weight: th.headWeight, color: th.acc, align: 'center', maxW: 2000 });
          drawText(c, txt, 0, 180, { size: fitSize(c, final, th.head, th.headWeight, 130, tw - 80), font: th.head, weight: th.headWeight, color: '#1f1f1f', align: 'center', maxW: 2000, lh: 1 });
          if (sqm) drawText(c, `${fmt(sqm)} ${d.cur} / m²`, 0, 360, { size: 38, weight: 600, color: '#5a5a5a', align: 'center', maxW: 2000, alpha: eo(seg(lt, 1.2, 1.6)) });
          c.restore();
          return;
        }
        // card simplu, care urcă și se așază
        const q = eob(seg(lt, 0, 0.6), 1.3);
        const cy = lerp(1300, 640, q);
        c.save();
        c.globalAlpha = Math.min(1, q * 2);
        c.save();
        c.shadowColor = withAlpha(th.acc, 0.5);
        c.shadowBlur = 80;
        c.fillStyle = withAlpha(th.bg, 0.9);
        roundRect(c, 90, cy, 900, 560, 56);
        c.fill();
        c.restore();
        c.strokeStyle = th.acc;
        c.lineWidth = 6;
        roundRect(c, 90, cy, 900, 560, 56);
        c.stroke();
        cfg.icon(c, 540, cy, 1.6, th, t);
        drawText(c, label, 540, cy + 110, { size: 48, font: th.head, weight: th.headWeight, color: th.acc, align: 'center', maxW: 2000 });
        drawText(c, txt, 540, cy + 190, { size: fitSize(c, final, th.head, th.headWeight, 140, 800), font: th.head, weight: th.headWeight, color: th.ink, align: 'center', maxW: 2000, lh: 1 });
        if (sqm) drawText(c, `${fmt(sqm)} ${d.cur} / m²`, 540, cy + 400, { size: 40, weight: 600, color: th.ink, align: 'center', maxW: 2000, alpha: eo(seg(lt, 1.2, 1.6)) * 0.8 });
        c.restore();
      },

      outro(c, tl, s, lt) {
        const th = tl.theme;
        cfg.backdrop(c, th, s.start + lt, lt, 'outro');
        c.fillStyle = withAlpha(th.bg, 0.35);
        c.fillRect(0, 0, W, H);
        drawOutro(c, tl, lt, false, 300);
        drawText(c, tr(cfg.greeting), W / 2, 1440, { size: fitSize(c, tr(cfg.greeting), th.head, th.headWeight, 72, 940), font: th.head, weight: th.headWeight, color: th.acc, align: 'center', maxW: 2000, alpha: eo(seg(lt, 1.1, 1.6)), shadow: true });
      },
    },
  };
}

/* ---------- unelte pentru fundaluri ---------- */

/** Gradient vertical pe tot cadrul. */
export function vgrad(c: Ctx, stops: [number, string][]) {
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

/** Un disc luminos cu halou (lună, soare). */
export function glowDisc(c: Ctx, x: number, y: number, r: number, color: string, halo: string) {
  const g = c.createRadialGradient(x, y, r * 0.7, x, y, r * 2.8);
  g.addColorStop(0, halo);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** Dealuri unduite, de la `base` până jos. */
export function hills(c: Ctx, base: number, amp: number, freq: number, phase: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, base - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.35);
  c.lineTo(W, H);
  c.closePath();
  c.fill();
}

/** Particule care cad (sau urcă, dacă `speed` e negativ), deterministe pentru un `t` dat. */
export function particles(t: number, n: number, seed: number, speed: [number, number], draw: (x: number, y: number, k: number, sub: number) => void) {
  // un generator separat pentru fiecare particulă, ca forma lor să nu se schimbe de la un cadru la altul
  let s = seed;
  const next = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let k = 0; k < n; k++) {
    const x0 = next() * W, y0 = next() * H, sp = speed[0] + next() * (speed[1] - speed[0]);
    const amp = 20 + next() * 60, f = 0.4 + next(), ph = next() * 6.28;
    const span = H + 160;
    let y = (y0 + t * sp) % span;
    if (y < 0) y += span;
    y -= 80;
    const x = x0 + Math.sin(t * f + ph) * amp;
    draw(x, y, k, next());
  }
}

/* Cinematic: hârtie caldă, albastru adânc și portocaliu. Pinul cade pe poză, camerele intră pe rând
   prin cădere, lamă pe diagonală, iris, jaluzele și fantă de lumină; prețul numără și aterizează. */
import { bigPin, chip, countUp, coverRect, eio, eo, eob, fitSize, kinetic, lerp, photoCard, ring, scrim, seg, withAlpha } from '../fx';
import type { Transition } from '../types';
import { H, W, drawText, fmt, type Ctx } from '../util';
import { dealLabel, facts, headline, location, pad2, perSqm, type StyleDef } from './common';
import { tr } from '../i18n';

const PHOTO_FX: Transition[] = ['drop', 'blade', 'iris', 'blinds', 'slit', 'flip'];

function kicker(c: Ctx, text: string, x: number, y: number, color: string, alpha: number) {
  drawText(c, text.toUpperCase(), x, y, { size: 30, weight: 800, color, alpha });
}

export const cinema: StyleDef = {
  dur: 0.7,
  transition(prev, next) {
    if (next.type === 'photo' && prev.type === 'photo') return PHOTO_FX[(next.i ?? 0) % PHOTO_FX.length];
    if (next.type === 'photo') return 'blade';
    if (next.type === 'stats') return 'slit';
    if (next.type === 'price') return 'iris';
    return 'fade';
  },
  scenes: {
    intro(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      const u = lt / s.dur;
      coverRect(c, s.photo!.img, 0, 0, W, H, lerp(0.35, 0.6, u), lerp(1.04, 1.14, eo(u)));
      scrim(c, th.bg, 0, 1000);
      const who = d.seller === 'owner' ? tr(' · direct de la proprietar') : '';
      kicker(c, dealLabel(tl) + who, 70, 290, th.acc, eo(seg(lt, 0, 0.4)));
      const h = kinetic(c, d.hook, 70, 345, { size: 104, font: th.head, weight: th.headWeight, color: th.ink, t: lt, t0: 0.15, maxW: 940, lh: 1.02 });
      const loc = location(tl);
      if (loc) {
        const a = eo(seg(lt, 0.6, 1.0));
        drawText(c, loc, 70 + (1 - a) * 30, 345 + h + 22, { size: 40, weight: 600, color: th.ink, alpha: a });
      }
      // pinul cade din cer, se turtește la aterizare și se ridică la loc
      const px = 540, py = 1290;
      const f = seg(lt, 0.45, 1.0);
      if (f > 0) {
        const land = seg(lt, 1.0, 1.55);
        const sq = land > 0 && land < 1 ? Math.sin(land * Math.PI) * Math.exp(-land * 2.5) : 0;
        ring(c, px, py, lt - 1.0, 1.3, th.acc, 220);
        ring(c, px, py, lt - 1.65, 1.3, th.acc, 220);
        c.save();
        c.translate(px, lerp(-300, py, f * f));
        c.scale(1 + 0.12 * sq, 1 - 0.16 * sq);
        bigPin(c, 0, 0, 1.25, th.acc, th.bg);
        c.restore();
        const here = eob(seg(lt, 1.0, 1.5), 1.6);
        if (here > 0) {
          c.save();
          c.translate(px + 110, py - 200);
          c.scale(here, here);
          drawText(c, tr('Aici.'), 0, 0, { size: 110, font: th.head, weight: th.headWeight, color: '#ffffff', shadow: true, alpha: Math.min(1, here) });
          c.restore();
        }
      }
      if (d.price) chip(c, `${fmt(d.price)} ${d.cur}${d.rent ? tr('/lună') : ''}`, 70, 1440, { size: 44, bg: th.bg, fg: th.ink, alpha: eo(seg(lt, 1.4, 1.8)) });
    },

    photo(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      const img = s.photo!.img;
      const i = s.i ?? 0, n = tl.photos.length;
      const u = lt / s.dur;
      // fundalul: aceeași poză, estompată sub o pânză de hârtie
      c.save();
      c.filter = 'blur(26px)';
      coverRect(c, img, -40, -40, W + 80, H + 80, 0.5, 1.1);
      c.restore();
      c.fillStyle = withAlpha(th.bg, 0.55);
      c.fillRect(0, 0, W, H);
      scrim(c, th.bg, 0, 760, 0.96);
      kicker(c, `${pad2(i + 1)} / ${pad2(n)}${d.zone ? ' · ' + d.zone : ''}`, 70, 280, th.acc, eo(seg(lt, 0, 0.3)));
      if (s.cap) kinetic(c, s.cap, 70, 330, { size: 86, font: th.head, weight: th.headWeight, color: th.ink, t: lt, t0: 0.1, maxW: 940, lh: 1.02 });
      // poza mare, ca un card, cu o panoramare lentă
      const breathe = 1 + 0.008 * Math.sin(lt * 2.1);
      c.save();
      c.translate(540, 1075);
      c.rotate(((i % 2 ? 1 : -1) * 0.8 * Math.PI) / 180);
      c.scale(breathe, breathe);
      photoCard(c, img, -500, -385, 1000, 770, 28, lerp(0.15, 0.85, eio(u)), lerp(1, 1.06, u));
      c.restore();
      if (d.price) chip(c, `${fmt(d.price)} ${d.cur}${d.rent ? tr('/lună') : ''}`, 80, 1350, { size: 40, bg: withAlpha(th.ink, 0.85), fg: '#ffffff', alpha: eo(seg(lt, 0.35, 0.7)) });
    },

    stats(c, tl, _s, lt) {
      const th = tl.theme;
      c.fillStyle = th.bg;
      c.fillRect(0, 0, W, H);
      c.save();
      c.globalAlpha = 0.16;
      c.drawImage(tl.blurFirst, 0, 0, W, H);
      c.restore();
      kicker(c, tr('Pe scurt'), 70, 300, th.acc, eo(seg(lt, 0, 0.3)));
      let y = 350;
      const big = headline(tl);
      if (big) {
        const p = eob(seg(lt, 0, 0.6), 1.4);
        drawText(c, fmt(countUp(big.value, lt, 0.1, 1.1)) + big.unit, 70, y + (1 - p) * 60, { size: 220, font: th.head, weight: th.headWeight, color: th.acc2 ?? th.acc, lh: 1, alpha: Math.min(1, p * 2) });
        drawText(c, big.label, 74, y + 240, { size: 42, weight: 600, color: th.ink, alpha: eo(seg(lt, 0.5, 0.9)) });
        y += 380;
      }
      facts(tl).forEach((f, k) => {
        const q = eo(seg(lt, 0.8 + k * 0.22, 1.3 + k * 0.22));
        c.save();
        c.globalAlpha = q;
        c.fillStyle = th.acc;
        c.beginPath();
        c.arc(84, y + 30, 11, 0, Math.PI * 2);
        c.fill();
        c.restore();
        y += drawText(c, f, 120 + (1 - q) * 40, y, { size: 46, weight: 600, color: th.ink, alpha: q, maxW: 880 }) + 30;
      });
    },

    price(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      c.fillStyle = th.bg;
      c.fillRect(0, 0, W, H);
      const last = tl.photos[tl.photos.length - 1].img;
      coverRect(c, last, 0, 0, W, 1000, 0.5, lerp(1.12, 1.03, eo(lt / s.dur)));
      const g = c.createLinearGradient(0, 150, 0, 1000);
      g.addColorStop(0, withAlpha(th.bg, 0.15));
      g.addColorStop(0.96, th.bg);
      c.fillStyle = g;
      c.fillRect(0, 0, W, 1000);
      const dp = eob(seg(lt, 0, 0.6), 1.8);
      bigPin(c, 118, lerp(170, 456, dp), 0.62, th.acc, th.bg, Math.min(1, dp * 3));
      kicker(c, tr(d.rent ? 'Chirie lunară' : 'Preț'), 70, 490, th.acc, eo(seg(lt, 0.05, 0.4)));
      const p = eob(seg(lt, 0, 0.7), 1.5);
      const txt = `${fmt(countUp(d.price, lt, 0.1, 1.1))} ${d.cur}`;
      const size = fitSize(c, `${fmt(d.price)} ${d.cur}`, th.head, th.headWeight, 190, 940);
      drawText(c, txt, 70, 540 + (1 - p) * 60, { size, font: th.head, weight: th.headWeight, color: th.acc2 ?? th.acc, lh: 1, maxW: 2000, alpha: Math.min(1, p * 2) });
      const sqm = perSqm(tl);
      let y = 540 + size + 40;
      if (sqm) {
        drawText(c, `${fmt(sqm)} ${d.cur} / m²`, 74, y, { size: 46, weight: 600, color: th.ink, alpha: eo(seg(lt, 1.1, 1.5)) });
        y += 90;
      }
      [d.hook, location(tl)].filter(Boolean).forEach((r, k) => {
        const q = eo(seg(lt, 1.3 + k * 0.25, 1.8 + k * 0.25));
        c.save();
        c.globalAlpha = q;
        c.fillStyle = th.acc;
        c.beginPath();
        c.arc(84, y + 28, 10, 0, Math.PI * 2);
        c.fill();
        c.restore();
        y += drawText(c, r, 116 + (1 - q) * 40, y, { size: 44, weight: 600, color: th.ink, alpha: q, maxW: 880 }) + 26;
      });
    },
  },
};

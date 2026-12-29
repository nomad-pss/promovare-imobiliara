/* Crăciun: noapte de iarnă cu lună mare, sanie cu reni, ninsoare continuă, ghirlandă de beculețe,
   poze ca polaroide cu fundă, bulgări care se lipesc de ecran și prețul pe o etichetă de cadou. */
import { countUp, coverRect, eio, eo, eob, fitSize, kinetic, lerp, rng, seg, withAlpha } from '../fx';
import { drawOutro } from '../outro';
import type { Theme } from '../types';
import { H, W, drawText, fmt, roundRect, type Ctx } from '../util';
import { dealLabel, facts, headline, location, pad2, perSqm, type StyleDef } from './common';
import { tr } from '../i18n';

const gold = (th: Theme) => th.acc2 ?? '#E8B04A';
const NIGHT = '#0A1A28';

function sky(c: Ctx) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#081624');
  g.addColorStop(0.6, '#163452');
  g.addColorStop(1, '#24507a');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

function moon(c: Ctx, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6);
  g.addColorStop(0, 'rgba(255,246,224,.35)');
  g.addColorStop(1, 'rgba(255,246,224,0)');
  c.fillStyle = g;
  c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  c.fillStyle = '#FFF6E0';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  const rr = rng(4);
  c.fillStyle = 'rgba(180,160,120,.14)';
  for (let k = 0; k < 7; k++) {
    c.beginPath();
    c.arc(x + (rr() - 0.5) * r * 1.2, y + (rr() - 0.5) * r * 1.2, r * (0.08 + rr() * 0.16), 0, Math.PI * 2);
    c.fill();
  }
}

/** Un șir de brazi ninși, cu pământul acoperit de zăpadă dedesubt. */
function trees(c: Ctx, base: number, seed: number, color: string, scale: number, snowGround: boolean) {
  const r = rng(seed);
  let x = -60;
  while (x < W + 60) {
    const h = (180 + r() * 180) * scale, w = h * 0.55;
    for (let tier = 0; tier < 3; tier++) {
      const ty = base - h + tier * h * 0.28;
      const tw = w * (0.55 + tier * 0.25);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, ty);
      c.lineTo(x - tw / 2, ty + h * 0.42);
      c.lineTo(x + tw / 2, ty + h * 0.42);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(235,243,250,.85)';
      c.beginPath();
      c.moveTo(x, ty);
      c.lineTo(x - tw * 0.18, ty + h * 0.12);
      c.lineTo(x + tw * 0.18, ty + h * 0.12);
      c.closePath();
      c.fill();
    }
    x += w * (0.55 + r() * 0.4);
  }
  if (snowGround) {
    const g = c.createLinearGradient(0, base, 0, H);
    g.addColorStop(0, '#dfe9f3');
    g.addColorStop(1, '#b9cbe0');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, base + 10);
    for (let k = 0; k <= 10; k++) c.lineTo((k / 10) * W, base + 10 - Math.sin(k * 1.3 + seed) * 14);
    c.lineTo(W, H);
    c.lineTo(0, H);
    c.closePath();
    c.fill();
  }
}

/** Sania cu patru reni, în siluetă; (x, y) e capătul din spate al saniei. */
function sleigh(c: Ctx, x: number, y: number, s: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = NIGHT;
  c.strokeStyle = NIGHT;
  c.lineWidth = 4;
  c.lineCap = 'round';
  // sania și Moșul
  c.beginPath();
  c.moveTo(-10, 0);
  c.quadraticCurveTo(-10, -50, 40, -50);
  c.lineTo(120, -50);
  c.lineTo(110, 0);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-20, 14);
  c.lineTo(130, 14);
  c.quadraticCurveTo(150, 14, 150, -4);
  c.stroke();
  c.beginPath();
  c.arc(55, -70, 26, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(38, -88);
  c.lineTo(62, -130);
  c.lineTo(76, -88);
  c.closePath();
  c.fill();
  // renii, cu picioarele în galop
  for (let k = 0; k < 4; k++) {
    const rx = 200 + k * 95, ry = -40 - k * 6 + Math.sin(t * 9 + k) * 4;
    c.beginPath();
    c.ellipse(rx, ry, 34, 13, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(rx + 26, ry - 6);
    c.lineTo(rx + 40, ry - 30);
    c.stroke();
    c.beginPath();
    c.arc(rx + 44, ry - 34, 9, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(rx + 42, ry - 42);
    c.lineTo(rx + 36, ry - 60);
    c.moveTo(rx + 38, ry - 52);
    c.lineTo(rx + 28, ry - 58);
    c.stroke();
    const sw = Math.sin(t * 12 + k * 1.7) * 12;
    c.beginPath();
    c.moveTo(rx - 22, ry + 8);
    c.lineTo(rx - 30 - sw, ry + 34);
    c.moveTo(rx + 20, ry + 8);
    c.lineTo(rx + 28 + sw, ry + 34);
    c.stroke();
  }
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(118, -40);
  c.lineTo(500, -64);
  c.stroke();
  c.restore();
}

/** O fundă roșie, cu centrul în (x, y). */
function bow(c: Ctx, x: number, y: number, s: number, color: string, wiggle: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.rotate(wiggle);
  c.fillStyle = color;
  c.strokeStyle = 'rgba(0,0,0,.25)';
  c.lineWidth = 3;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.ellipse(dir * 42, -6, 46, 26, dir * -0.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(dir * 8, 10);
    c.lineTo(dir * 38, 78);
    c.lineTo(dir * 18, 70);
    c.lineTo(dir * 2, 82);
    c.closePath();
    c.fill();
  }
  c.beginPath();
  c.arc(0, 0, 18, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

/** Panglică roșie cu capetele crestate; întoarce lățimea. */
function ribbon(c: Ctx, text: string, x: number, y: number, color: string, alpha: number) {
  c.font = '700 44px "Inter", sans-serif';
  const w = c.measureText(text).width + 120, h = 84;
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + w, y);
  c.lineTo(x + w - 26, y + h / 2);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.lineTo(x + 26, y + h / 2);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  c.textBaseline = 'middle';
  c.fillText(text, x + 60, y + h / 2 + 2);
  c.restore();
  return w;
}

function snow(c: Ctx, t: number) {
  const r = rng(9);
  c.fillStyle = '#ffffff';
  for (let k = 0; k < 150; k++) {
    const x0 = r() * W, y0 = r() * H, sp = 50 + r() * 120, sz = 2 + r() * 5;
    const amp = 15 + r() * 45, f = 0.5 + r(), ph = r() * 6.28;
    const y = ((y0 + t * sp) % (H + 40)) - 20;
    const x = x0 + Math.sin(t * f + ph) * amp;
    c.globalAlpha = 0.45 + (sz / 7) * 0.5;
    c.beginPath();
    c.arc(x, y, sz, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Ghirlanda de beculețe de sus; beculețele pâlpâie lin, fără să clipească brusc. */
function garland(c: Ctx, t: number) {
  const y = (x: number) => 150 + 70 * (1 - Math.pow((x - W / 2) / (W / 2 + 30), 2));
  c.strokeStyle = '#1d3a2a';
  c.lineWidth = 4;
  c.beginPath();
  for (let x = -20; x <= W + 20; x += 20) (x === -20 ? c.moveTo(x, y(x)) : c.lineTo(x, y(x)));
  c.stroke();
  const colors = ['#ff4d4d', '#ffcc4d', '#4dd17a', '#fff3d6'];
  let k = 0;
  for (let x = 40; x < W; x += 88, k++) {
    const by = y(x) + 18;
    const glow = 0.6 + 0.4 * Math.sin(t * 2.2 + k * 1.3);
    const col = colors[k % 4];
    const g = c.createRadialGradient(x, by, 2, x, by, 34);
    g.addColorStop(0, withAlpha(col, 0.7 * glow));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(x - 34, by - 34, 68, 68);
    c.fillStyle = col;
    c.globalAlpha = 0.65 + 0.35 * glow;
    c.beginPath();
    c.ellipse(x, by, 10, 15, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#2a2a2a';
    c.fillRect(x - 6, by - 20, 12, 8);
  }
}

export const xmas: StyleDef = {
  dur: 0.75,
  transition(prev, next) {
    if (next.type === 'photo' && prev.type === 'photo') return 'splat';
    if (next.type === 'photo') return 'drop';
    if (next.type === 'stats') return 'iris';
    if (next.type === 'price') return 'drop';
    return 'fade';
  },
  overlay(c, _tl, t) {
    snow(c, t);
    garland(c, t);
  },
  scenes: {
    intro(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      sky(c);
      moon(c, 720, 600, 200);
      const p = seg(lt, 0.2, s.dur);
      sleigh(c, lerp(-700, W + 200, p), lerp(760, 470, p) + Math.sin(p * Math.PI) * -60, 0.9, s.start + lt);
      trees(c, 1520, 7, '#0e2a40', 1.1, false);
      trees(c, 1660, 13, NIGHT, 1.3, true);
      drawText(c, dealLabel(tl).toUpperCase(), 70, 920, { size: 32, weight: 800, color: gold(th), alpha: eo(seg(lt, 0, 0.4)) });
      const h = kinetic(c, d.hook, 70, 970, { size: 100, font: th.head, weight: th.headWeight, color: th.ink, t: lt, t0: 0.2, maxW: 940, lh: 1.04, from: 'up', shadow: true });
      const loc = location(tl);
      if (loc) drawText(c, loc, 70, 970 + h + 20, { size: 42, weight: 600, color: th.ink, alpha: eo(seg(lt, 0.7, 1.1)), shadow: true });
    },

    photo(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      const img = s.photo!.img;
      const i = s.i ?? 0, n = tl.photos.length;
      const u = lt / s.dur;
      c.fillStyle = th.bg;
      c.fillRect(0, 0, W, H);
      c.save();
      c.filter = 'blur(30px)';
      c.globalAlpha = 0.55;
      coverRect(c, img, -40, -40, W + 80, H + 80, 0.5, 1.2);
      c.restore();
      c.fillStyle = withAlpha(th.bg, 0.45);
      c.fillRect(0, 0, W, H);
      // polaroidul, ușor înclinat, care se leagănă
      const pw = 900, ph = 1020, top = 400;
      const rot = (((i % 2 ? 1 : -1) * 2.4 + Math.sin(lt * 0.9) * 0.7) * Math.PI) / 180;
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
      coverRect(c, img, -pw / 2 + 30, -ph / 2 + 30, pw - 60, 820, lerp(0.2, 0.8, eio(u)), lerp(1, 1.06, u));
      const cap = s.cap || location(tl);
      if (cap) {
        const a = eo(seg(lt, 0.3, 0.8));
        drawText(c, cap, 0, ph / 2 - 140, { size: 56, font: th.head, weight: th.headWeight, color: '#2A2A2A', align: 'center', maxW: pw - 80, alpha: a, lh: 1 });
      }
      bow(c, -pw / 2 + 40, -ph / 2 + 30, 1.1, th.acc, Math.sin(lt * 3) * 0.06);
      c.restore();
      if (d.price) {
        c.font = '800 40px "Inter", sans-serif';
        const label = `${fmt(d.price)} ${d.cur}${d.rent ? tr('/lună') : ''}`;
        const w = c.measureText(label).width + 56;
        c.save();
        c.globalAlpha = eo(seg(lt, 0.4, 0.8));
        c.fillStyle = gold(th);
        roundRect(c, 70, 1470, w, 76, 38);
        c.fill();
        c.fillStyle = th.bg;
        c.textBaseline = 'middle';
        c.fillText(label, 98, 1510);
        c.restore();
      }
      drawText(c, `${pad2(i + 1)} / ${pad2(n)}`, W - 70, 1484, { size: 36, weight: 800, color: gold(th), align: 'right' });
    },

    stats(c, tl, _s, lt) {
      const th = tl.theme;
      sky(c);
      moon(c, 880, 380, 90);
      drawText(c, tr('PE SCURT'), 70, 300, { size: 32, weight: 800, color: gold(th), alpha: eo(seg(lt, 0, 0.3)) });
      let y = 350;
      const big = headline(tl);
      if (big) {
        const p = eob(seg(lt, 0, 0.6), 1.4);
        drawText(c, fmt(countUp(big.value, lt, 0.1, 1.1)) + big.unit, 70, y + (1 - p) * 60, { size: 210, font: th.head, weight: th.headWeight, color: gold(th), lh: 1, alpha: Math.min(1, p * 2), shadow: true });
        drawText(c, big.label, 74, y + 232, { size: 42, weight: 600, color: th.ink, alpha: eo(seg(lt, 0.5, 0.9)) });
        y += 360;
      }
      facts(tl).forEach((f, k) => {
        const q = eob(seg(lt, 0.8 + k * 0.22, 1.35 + k * 0.22), 1.3);
        if (q <= 0) return;
        ribbon(c, f, lerp(-900, 50, q), y, k % 2 ? '#b83a3a' : th.acc, Math.min(1, q * 2));
        y += 112;
      });
    },

    price(c, tl, s, lt) {
      const th = tl.theme, d = tl.listing;
      sky(c);
      moon(c, 540, 470, 170);
      const p = seg(lt, 0.1, s.dur);
      sleigh(c, lerp(-700, W + 200, p), lerp(560, 380, p), 0.7, s.start + lt);
      trees(c, 1700, 17, NIGHT, 1.2, true);
      // eticheta de cadou cade, se leagănă pe sfoară și se oprește
      const drop = eob(seg(lt, 0, 0.7), 1.3);
      const hx = 540, hy = lerp(-200, 760, drop);
      const swing = (Math.sin(lt * 2.4) * 4 * (1 - eo(seg(lt, 0.6, 3))) * Math.PI) / 180;
      c.strokeStyle = gold(th);
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(hx, 0);
      c.lineTo(hx, hy);
      c.stroke();
      c.save();
      c.translate(hx, hy);
      c.rotate(swing);
      const tw = 820, th2 = 440;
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
      c.fillStyle = th.bg;
      c.beginPath();
      c.arc(0, 40, 16, 0, Math.PI * 2);
      c.fill();
      drawText(c, tr(d.rent ? 'Chirie lunară' : 'Preț'), 0, 110, { size: 44, font: th.head, weight: th.headWeight, color: th.acc, align: 'center', maxW: 2000 });
      const txt = `${fmt(countUp(d.price, lt, 0.2, 1.2))} ${d.cur}`;
      drawText(c, txt, 0, 180, { size: fitSize(c, `${fmt(d.price)} ${d.cur}`, th.head, th.headWeight, 130, tw - 80), font: th.head, weight: th.headWeight, color: th.bg, align: 'center', maxW: 2000, lh: 1 });
      const sqm = perSqm(tl);
      if (sqm) drawText(c, `${fmt(sqm)} ${d.cur} / m²`, 0, 350, { size: 38, weight: 600, color: '#5a5a5a', align: 'center', maxW: 2000, alpha: eo(seg(lt, 1.2, 1.6)) });
      c.restore();
    },

    outro(c, tl, _s, lt) {
      const th = tl.theme;
      sky(c);
      drawOutro(c, tl, lt, false, 300);
      drawText(c, tr('Sărbători fericite!'), W / 2, 1420, { size: 66, font: th.head, weight: th.headWeight, color: gold(th), align: 'center', maxW: 2000, alpha: eo(seg(lt, 1.1, 1.6)), shadow: true });
    },
  },
};

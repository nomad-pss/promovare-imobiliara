import { eio, eo, ei, eob, lerp, rng, seg, withAlpha } from './fx';
import { seasonComposite } from './transitions-season';
import type { Theme, Transition } from './types';
import { H, W, clamp, type Ctx } from './util';

type Src = HTMLCanvasElement;

/** Tranzițiile simple, care merg bine și scurte (0,45 s); restul au nevoie de puțin mai mult timp. */
export const QUICK: Transition[] = ['fade', 'slide', 'zoom', 'flash'];

/** Cât durează o tranziție, în secunde. */
export const transitionDur = (kind: Transition) => (QUICK.includes(kind) ? 0.45 : 0.7);

/**
 * Compune trecerea de la cadrul `a` (scena care se termină) la cadrul `b` (scena care începe).
 * `p` merge liniar de la 0 la 1 pe durata tranziției.
 */
export function composite(kind: Transition, c: Ctx, a: Src, b: Src, p: number, th: Theme) {
  p = clamp(p);
  if (seasonComposite(kind, c, a, b, p, th)) return;
  const acc = th.acc;
  switch (kind) {
    case 'slide': {
      const e = eo(p);
      c.drawImage(a, -W * 0.35 * e, 0);
      c.drawImage(b, W * (1 - e), 0);
      return;
    }
    case 'zoom': {
      const e = eo(p);
      c.drawImage(a, 0, 0);
      c.save();
      c.globalAlpha = e;
      const z = 1.18 - 0.18 * e;
      c.translate(W / 2, H / 2);
      c.scale(z, z);
      c.drawImage(b, -W / 2, -H / 2);
      c.restore();
      return;
    }
    case 'flash': {
      c.drawImage(p < 0.5 ? a : b, 0, 0);
      c.save();
      c.globalAlpha = 1 - Math.abs(p - 0.5) * 2;
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      c.restore();
      return;
    }

    /* Cadrul nou cade de sus, cu o ușoară rotație, și aterizează cu balans. */
    case 'drop': {
      c.drawImage(a, 0, 0);
      c.fillStyle = `rgba(0,0,0,${0.4 * eo(p)})`;
      c.fillRect(0, 0, W, H);
      const q = eob(seg(p, 0, 0.85), 1.3);
      c.save();
      c.translate(W / 2, lerp(-H * 0.6, H / 2, q));
      c.rotate(((lerp(-9, 0, q) + 1.2 * Math.sin(p * 9) * (1 - p)) * Math.PI) / 180);
      const s = lerp(0.86, 1, eo(p));
      c.scale(s, s);
      c.shadowColor = 'rgba(0,0,0,.45)';
      c.shadowBlur = 80;
      c.shadowOffsetY = 30;
      c.drawImage(b, -W / 2, -H / 2);
      c.restore();
      return;
    }

    /* O tăietură pe diagonală, cu o lamă colorată pe margine. */
    case 'blade': {
      c.drawImage(a, 0, 0);
      const e = eio(p);
      const slant = 700;
      const top = e * (W + slant + 80) - 40;
      const bot = top - slant;
      c.save();
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(top, 0);
      c.lineTo(bot, H);
      c.lineTo(0, H);
      c.closePath();
      c.clip();
      const s = lerp(1.08, 1, eo(p));
      c.translate(W / 2, H / 2);
      c.scale(s, s);
      c.drawImage(b, -W / 2, -H / 2);
      c.restore();
      if (e > 0 && e < 1) {
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(top - 20, 0);
        c.lineTo(top + 34, 0);
        c.lineTo(bot + 34, H);
        c.lineTo(bot - 20, H);
        c.closePath();
        c.fill();
      }
      return;
    }

    /* Cadrul nou se deschide ca un iris din centru, cu un inel pe margine. */
    case 'iris': {
      c.drawImage(a, 0, 0);
      const e = eio(p);
      const R = Math.hypot(W, H) * 0.56;
      const r = e * R;
      const cx = W / 2, cy = H * 0.46;
      c.save();
      c.beginPath();
      c.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2);
      c.clip();
      const s = lerp(1.14, 1, eo(p));
      c.translate(W / 2, H / 2);
      c.scale(s, s);
      c.drawImage(b, -W / 2, -H / 2);
      c.restore();
      if (e > 0 && e < 0.98) {
        c.save();
        c.globalAlpha = 1 - e;
        c.strokeStyle = acc;
        c.lineWidth = 18;
        c.beginPath();
        c.arc(cx, cy, r + 9, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      return;
    }

    /* Opt jaluzele care intră pe rând, din părți opuse. */
    case 'blinds': {
      c.drawImage(a, 0, 0);
      const n = 8, h = H / n;
      for (let i = 0; i < n; i++) {
        const q = eo(seg(p, i * 0.05, 0.62 + i * 0.05));
        const dir = i % 2 ? 1 : -1;
        const x = dir * W * 1.06 * (1 - q);
        c.drawImage(b, 0, i * h, W, h, x, i * h, W, h);
      }
      return;
    }

    /* Benzile se întorc pe rând, de sus în jos, ca niște plăci (efect 3D). */
    case 'flip': {
      const n = 8, h = H / n;
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < n; i++) {
        const f = eio(seg(p, i * 0.045, 0.66 + i * 0.045));
        const ang = f * Math.PI;
        const k = Math.cos(ang);
        const src = k >= 0 ? a : b;
        const sy = Math.max(0.01, Math.abs(k));
        c.save();
        c.translate(0, i * h + h / 2);
        c.scale(1, sy);
        c.drawImage(src, 0, i * h, W, h, 0, -h / 2, W, h);
        c.fillStyle = `rgba(0,0,0,${0.45 * Math.sin(ang)})`;
        c.fillRect(0, -h / 2, W, h);
        c.restore();
      }
      return;
    }

    /* O fantă de lumină se deschide din mijloc și dezvăluie cadrul nou. */
    case 'slit': {
      c.drawImage(a, 0, 0);
      const o = eio(p);
      const w = o * W;
      c.save();
      c.beginPath();
      c.rect(W / 2 - w / 2, 0, w, H);
      c.clip();
      const s = lerp(1.12, 1, eo(p));
      c.translate(W / 2, H / 2);
      c.scale(s, s);
      c.drawImage(b, -W / 2, -H / 2);
      c.restore();
      const glow = Math.sin(Math.PI * seg(p, 0, 0.85)) * 0.9;
      if (glow > 0) {
        for (const x of [W / 2 - w / 2, W / 2 + w / 2]) {
          const g = c.createLinearGradient(x - 90, 0, x + 90, 0);
          g.addColorStop(0, 'rgba(255,246,228,0)');
          g.addColorStop(0.5, `rgba(255,246,228,${glow})`);
          g.addColorStop(1, 'rgba(255,246,228,0)');
          c.fillStyle = g;
          c.fillRect(x - 90, 0, 180, H);
        }
      }
      return;
    }

    /* Zbor printr-un portal: cadrul vechi trece pe lângă noi, cel nou crește dintr-o ramă luminoasă. */
    case 'portal': {
      const e = eio(p);
      c.save();
      const za = 1 + 1.6 * ei(p);
      c.translate(W / 2, H / 2);
      c.scale(za, za);
      c.drawImage(a, -W / 2, -H / 2);
      c.restore();
      c.fillStyle = `rgba(0,0,0,${0.5 * e})`;
      c.fillRect(0, 0, W, H);
      const s = lerp(0.12, 1, e);
      const w = W * s, h = H * s;
      const x = (W - w) / 2, y = (H - h) / 2;
      const r = lerp(60, 0, e);
      c.save();
      c.shadowColor = acc;
      c.shadowBlur = 70 * (1 - e) + 10;
      c.strokeStyle = withAlpha(acc, 1 - e * 0.9);
      c.lineWidth = 10;
      c.beginPath();
      c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
      c.stroke();
      c.clip();
      c.drawImage(b, x, y, w, h);
      c.restore();
      // a doua ramă, mai mică, sugerează adâncimea tunelului
      const s2 = lerp(0.02, 0.5, e);
      if (e < 0.9) {
        c.save();
        c.globalAlpha = 0.6 * (1 - e);
        c.strokeStyle = acc;
        c.lineWidth = 6;
        c.strokeRect((W - W * s2) / 2, (H - H * s2) / 2, W * s2, H * s2);
        c.restore();
      }
      return;
    }

    /* Salt în hiperspațiu: linii de viteză radiale, un flash, apoi cadrul nou se așază. */
    case 'warp': {
      if (p < 0.5) {
        const q = ei(p / 0.5);
        c.save();
        c.translate(W / 2, H / 2);
        c.scale(1 + 1.2 * q, 1 + 1.2 * q);
        c.drawImage(a, -W / 2, -H / 2);
        c.restore();
      } else {
        const q = eo((p - 0.5) / 0.5);
        c.save();
        c.translate(W / 2, H / 2);
        const s = lerp(1.4, 1, q);
        c.scale(s, s);
        c.drawImage(b, -W / 2, -H / 2);
        c.restore();
      }
      const r = rng(11);
      const lines = Math.sin(Math.PI * p);
      c.save();
      c.strokeStyle = '#ffffff';
      c.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const ang = r() * Math.PI * 2;
        const d0 = 120 + r() * 600;
        const len = (200 + r() * 900) * lines;
        c.globalAlpha = 0.25 + 0.6 * lines * r();
        c.lineWidth = 2 + r() * 5;
        c.beginPath();
        c.moveTo(W / 2 + Math.cos(ang) * d0, H / 2 + Math.sin(ang) * d0);
        c.lineTo(W / 2 + Math.cos(ang) * (d0 + len), H / 2 + Math.sin(ang) * (d0 + len));
        c.stroke();
      }
      c.restore();
      c.save();
      c.globalAlpha = Math.max(0, 1 - Math.abs(p - 0.5) * 6) * 0.7;
      const fl = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, H * 0.7);
      fl.addColorStop(0, '#fff8ea');
      fl.addColorStop(1, withAlpha(acc, 0.8));
      c.fillStyle = fl;
      c.fillRect(0, 0, W, H);
      c.restore();
      return;
    }

    /* Un bulgăre de zăpadă se lipește de ecran, apoi se topește și dezvăluie cadrul nou. */
    case 'splat': {
      const fly = seg(p, 0, 0.32);
      const grow = eo(seg(p, 0.32, 0.55));
      const melt = eio(seg(p, 0.55, 1));
      c.drawImage(p < 0.55 ? a : b, 0, 0);
      if (p < 0.32) {
        // bulgărele zboară din colț spre centru și crește
        const x = lerp(W + 120, W / 2, eo(fly));
        const y = lerp(H * 0.85, H * 0.45, eo(fly)) - Math.sin(Math.PI * fly) * 260;
        const rr = lerp(40, 150, fly);
        const g = c.createRadialGradient(x - rr * 0.35, y - rr * 0.35, rr * 0.1, x, y, rr);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#c9d6e3');
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, rr, 0, Math.PI * 2);
        c.fill();
        return;
      }
      const R = lerp(160, 1500, grow) * lerp(1, 1.1, melt);
      const r = rng(5);
      const bumps = Array.from({ length: 14 }, () => 0.82 + r() * 0.3);
      c.save();
      c.globalAlpha = 1 - melt;
      c.fillStyle = '#f4f8fc';
      c.beginPath();
      const steps = 70;
      for (let k = 0; k <= steps; k++) {
        const th2 = (k / steps) * Math.PI * 2;
        const f = bumps[k % bumps.length];
        const rr = R * (f + 0.06 * Math.sin(th2 * 7));
        const x = W / 2 + Math.cos(th2) * rr;
        const y = H * 0.45 + Math.sin(th2) * rr;
        if (k) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.closePath();
      c.fill();
      // stropi în jurul petei
      for (let k = 0; k < 18; k++) {
        const ang = r() * Math.PI * 2;
        const d = R * (1.05 + r() * 0.35);
        c.beginPath();
        c.arc(W / 2 + Math.cos(ang) * d, H * 0.45 + Math.sin(ang) * d, 10 + r() * 34, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      return;
    }

    case 'fade':
    default: {
      c.drawImage(a, 0, 0);
      c.save();
      c.globalAlpha = eio(p);
      c.drawImage(b, 0, 0);
      c.restore();
    }
  }
}

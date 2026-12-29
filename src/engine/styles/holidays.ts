/* Teme de sărbători: Halloween, Revelion, Valentine's / Dragobete și Black Friday. */
import { eo, eob, lerp, rng, seg } from '../fx';
import { bat, heartPath } from '../transitions-season';
import type { Theme } from '../types';
import { H, W, type Ctx } from '../util';
import { glowDisc, hills, particles, seasonStyle, vgrad } from './season';
import { tr } from '../i18n';

/* ================= Halloween ================= */

function pumpkin(c: Ctx, x: number, y: number, s: number, glow: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (glow > 0) {
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 220);
    g.addColorStop(0, `rgba(255,150,40,${0.45 * glow})`);
    g.addColorStop(1, 'rgba(255,150,40,0)');
    c.fillStyle = g;
    c.fillRect(-220, -220, 440, 440);
  }
  c.fillStyle = '#e8701a';
  for (const [dx, w] of [[-52, 62], [52, 62], [-22, 60], [22, 60], [0, 58]] as const) {
    c.beginPath();
    c.ellipse(dx, 0, w, 86, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = 'rgba(120,40,0,.45)';
  c.lineWidth = 4;
  for (const dx of [-38, 0, 38]) {
    c.beginPath();
    c.ellipse(dx, 0, 22, 84, 0, -1.2, 1.2);
    c.stroke();
  }
  c.fillStyle = '#4a6b2a';
  c.beginPath();
  c.moveTo(-10, -80);
  c.quadraticCurveTo(-4, -120, 18, -128);
  c.lineTo(14, -78);
  c.closePath();
  c.fill();
  // fața, luminată din interior
  c.fillStyle = `rgba(255,${200 + 40 * glow},90,${0.6 + 0.4 * glow})`;
  c.beginPath();
  c.moveTo(-58, -20);
  c.lineTo(-24, -20);
  c.lineTo(-40, -50);
  c.closePath();
  c.moveTo(58, -20);
  c.lineTo(24, -20);
  c.lineTo(40, -50);
  c.closePath();
  c.moveTo(-8, 4);
  c.lineTo(8, 4);
  c.lineTo(0, -12);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-70, 22);
  for (let k = 0; k <= 8; k++) c.lineTo(-70 + k * 17.5, 22 + (k % 2 ? 22 : 0));
  c.lineTo(70, 22);
  c.quadraticCurveTo(0, 90, -70, 22);
  c.fill();
  c.restore();
}

function deadTree(c: Ctx, x: number, base: number, h: number, color: string) {
  c.save();
  c.strokeStyle = color;
  c.lineCap = 'round';
  const r = rng(Math.round(x));
  const branch = (bx: number, by: number, len: number, ang: number, w: number, depth: number) => {
    const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(ex, ey);
    c.stroke();
    if (depth <= 0) return;
    branch(ex, ey, len * (0.6 + r() * 0.15), ang - 0.4 - r() * 0.4, w * 0.62, depth - 1);
    branch(ex, ey, len * (0.55 + r() * 0.15), ang + 0.35 + r() * 0.4, w * 0.62, depth - 1);
  };
  branch(x, base, h * 0.4, -Math.PI / 2, 26, 5);
  c.restore();
}

function graves(c: Ctx, base: number) {
  c.fillStyle = '#1c1426';
  for (const [x, w, h] of [[120, 90, 130], [300, 70, 100], [820, 100, 150], [980, 70, 96]] as const) {
    c.beginPath();
    c.moveTo(x - w / 2, base);
    c.lineTo(x - w / 2, base - h + w / 2);
    c.arc(x, base - h + w / 2, w / 2, Math.PI, 0);
    c.lineTo(x + w / 2, base);
    c.closePath();
    c.fill();
  }
}

function fog(c: Ctx, t: number, y: number) {
  for (let k = 0; k < 7; k++) {
    const x = ((k * 260 + t * (30 + k * 8)) % (W + 600)) - 300;
    const g = c.createRadialGradient(x, y + Math.sin(k) * 40, 10, x, y, 340);
    g.addColorStop(0, 'rgba(200,190,230,.16)');
    g.addColorStop(1, 'rgba(200,190,230,0)');
    c.fillStyle = g;
    c.fillRect(x - 340, y - 340, 680, 680);
  }
}

const halloween = seasonStyle({
  frame: 'card',
  price: 'card',
  greeting: 'Halloween fericit!',
  photoFx: ['bats', 'flash', 'bats', 'iris'],
  into: { photo: 'bats', stats: 'iris', price: 'flash', outro: 'fade' },
  backdrop(c, _th, t, _lt, where) {
    vgrad(c, [[0, '#0d0614'], [0.55, '#2a1238'], [1, '#3d1a2e']]);
    const big = where === 'intro' || where === 'price';
    glowDisc(c, big ? 540 : 860, big ? 470 : 360, big ? 250 : 120, '#f6e3b4', 'rgba(255,200,120,.3)');
    hills(c, 1560, 50, 0.004, 1, '#120a1a');
    deadTree(c, 150, 1560, 560, '#120a1a');
    graves(c, 1600);
    fog(c, t, 1600);
  },
  hero(c, _tl, _s, lt, t) {
    // liliecii trec prin fața lunii
    const r = rng(3);
    for (let k = 0; k < 7; k++) {
      const x = lerp(-200, W + 200, (lt * (0.18 + r() * 0.1) + r()) % 1.2);
      bat(c, x, 300 + r() * 360 + Math.sin(t * 3 + k) * 20, 0.8 + r() * 0.6, t * 4 + k * 0.3);
    }
    const q = eob(seg(lt, 0.3, 0.9), 1.6);
    if (q > 0) pumpkin(c, 820, lerp(1100, 860, q), 1.2, 0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 5.3));
  },
  icon(c, x, y, s, _th, t) {
    pumpkin(c, x, y, s * 0.32, 0.5 + 0.3 * Math.sin(t * 7));
  },
  overlay(c, _th, t) {
    // pânză de păianjen în colț și un păianjen care urcă și coboară pe fir
    c.save();
    c.strokeStyle = 'rgba(230,225,240,.35)';
    c.lineWidth = 2;
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * (Math.PI / 2);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 260, Math.sin(a) * 260);
      c.stroke();
    }
    for (let r = 50; r <= 250; r += 50) {
      c.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * (Math.PI / 2);
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (k) c.quadraticCurveTo(Math.cos(a - 0.13) * r * 0.86, Math.sin(a - 0.13) * r * 0.86, px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    }
    const sy = 150 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 120;
    c.beginPath();
    c.moveTo(W - 120, 0);
    c.lineTo(W - 120, sy);
    c.stroke();
    c.fillStyle = '#0b0610';
    c.beginPath();
    c.ellipse(W - 120, sy + 14, 14, 18, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#0b0610';
    c.lineWidth = 3;
    for (const d of [-1, 1])
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(W - 120, sy + 8 + k * 6);
        c.quadraticCurveTo(W - 120 + d * 26, sy - 4 + k * 8, W - 120 + d * 34, sy + 16 + k * 9);
        c.stroke();
      }
    c.restore();
  },
});

/* ================= Revelion ================= */

/** Un foc de artificii care explodează la `t0` și se stinge în ~1,6 s. */
function firework(c: Ctx, x: number, y: number, t: number, t0: number, color: string, size = 260) {
  const q = (t - t0) / 1.6;
  if (q < -0.35 || q > 1) return;
  c.save();
  if (q < 0) {
    // racheta urcă
    const rise = 1 + q / 0.35;
    const ry = lerp(H, y, eo(rise));
    c.strokeStyle = 'rgba(255,240,200,.8)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, ry);
    c.lineTo(x, ry + 90);
    c.stroke();
    c.restore();
    return;
  }
  const r = rng(Math.round(x * 7 + t0 * 13));
  const R = size * eo(q);
  c.globalAlpha = 1 - q;
  c.fillStyle = color;
  for (let k = 0; k < 44; k++) {
    const a = (k / 44) * Math.PI * 2 + r() * 0.1;
    const d = R * (0.7 + r() * 0.3);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + q * q * 80;
    c.beginPath();
    c.arc(px, py, 5 * (1 - q) + 2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function skyline(c: Ctx, base: number, t: number) {
  const r = rng(5);
  let x = 0;
  while (x < W) {
    const w = 70 + r() * 110, h = 110 + r() * 230;
    c.fillStyle = '#070a1a';
    c.fillRect(x, base - h, w, h + 400);
    for (let wy = base - h + 24; wy < base - 20; wy += 38)
      for (let wx = x + 14; wx < x + w - 20; wx += 30) {
        const on = r() > 0.55 || (r() > 0.8 && Math.sin(t * 0.7 + wx) > 0);
        if (!on) continue;
        c.fillStyle = 'rgba(255,214,140,.75)';
        c.fillRect(wx, wy, 14, 18);
      }
    x += w + 6;
  }
}

const NY_COLORS = ['#f4c542', '#ff4f8b', '#5fd3ff', '#ffffff', '#9b7bff'];

const newyear = seasonStyle({
  frame: 'full',
  price: 'card',
  greeting: 'La mulți ani!',
  photoFx: ['burst', 'blade', 'burst', 'zoom'],
  into: { photo: 'burst', stats: 'slit', price: 'burst', outro: 'fade' },
  backdrop(c, _th, t, _lt, _where) {
    vgrad(c, [[0, '#050818'], [0.6, '#121a44'], [1, '#2a1f55']]);
    // artificii la intervale regulate, în locuri diferite
    for (let k = 0; k < 6; k++) {
      const period = 2.4;
      const t0 = Math.floor((t - k * 0.4) / period) * period + k * 0.4;
      const r = rng(Math.floor(t0 * 10) + k);
      firework(c, 150 + r() * 780, 250 + r() * 600, t, t0 + 0.35, NY_COLORS[(k + Math.floor(t0)) % NY_COLORS.length], 180 + r() * 140);
    }
    skyline(c, 1790, t);
  },
  hero(c, _tl, _s, lt, _t) {
    const year = new Date().getMonth() >= 9 ? new Date().getFullYear() + 1 : new Date().getFullYear();
    const q = eob(seg(lt, 0.2, 0.8), 1.8);
    if (q <= 0) return;
    c.save();
    c.translate(540, 640);
    c.scale(q, q);
    c.font = '900 300px "Playfair Display", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const g = c.createLinearGradient(0, -150, 0, 150);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(0.5, '#f4c542');
    g.addColorStop(1, '#b8862b');
    c.shadowColor = 'rgba(244,197,66,.6)';
    c.shadowBlur = 60;
    c.fillStyle = g;
    c.fillText(String(year), 0, 0);
    c.restore();
  },
  icon(c, x, y, s, th, t) {
    // o steluță cu patru raze, care sclipește
    const k = 1 + 0.15 * Math.sin(t * 6);
    c.save();
    c.translate(x, y);
    c.scale(s * k, s * k);
    c.fillStyle = th.acc;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 9 : 30;
      if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.restore();
  },
  overlay(c, _th, t) {
    particles(t, 70, 11, [120, 260], (x, y, k, sub) => {
      c.save();
      c.translate(x, y);
      c.rotate(t * (2 + sub * 4) + k);
      c.scale(1, Math.cos(t * (3 + sub * 3) + k));
      c.fillStyle = NY_COLORS[k % NY_COLORS.length];
      c.globalAlpha = 0.85;
      c.fillRect(-9, -5, 18, 10);
      c.restore();
    });
  },
});

/* ================= Valentine's / Dragobete ================= */

const love = seasonStyle({
  frame: 'arch',
  price: 'card',
  greeting: 'O casă pentru doi',
  photoFx: ['heart', 'zoom', 'heart', 'fade'],
  into: { photo: 'heart', stats: 'fade', price: 'heart', outro: 'fade' },
  backdrop(c, _th, t, _lt, _where) {
    vgrad(c, [[0, '#3a0f26'], [0.6, '#6b1a3d'], [1, '#8f2a4f']]);
    // lumini difuze (bokeh)
    const r = rng(2);
    for (let k = 0; k < 16; k++) {
      const x = r() * W, y = r() * H, rr = 40 + r() * 120;
      const a = 0.08 + 0.06 * Math.sin(t * (0.6 + r()) + k);
      const g = c.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, `rgba(255,190,210,${a})`);
      g.addColorStop(1, 'rgba(255,190,210,0)');
      c.fillStyle = g;
      c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  },
  hero(c, tl, s, lt, t) {
    // o inimă mare care bate, cu prima poză înăuntru
    const q = eob(seg(lt, 0, 0.7), 1.5);
    if (q <= 0) return;
    const beat = 1 + 0.05 * Math.max(0, Math.sin(t * 7)) * Math.max(0, Math.sin(t * 3.5));
    const r = 330 * q * beat;
    c.save();
    c.shadowColor = 'rgba(255,79,123,.6)';
    c.shadowBlur = 60;
    heartPath(c, 540, 560, r + 16);
    c.fillStyle = tl.theme.acc;
    c.fill();
    c.restore();
    c.save();
    heartPath(c, 540, 560, r);
    c.clip();
    const img = s.photo?.img ?? tl.photos[0]?.img;
    if (img) {
      const sc = Math.max((r * 2.8) / img.width, (r * 2.2) / img.height);
      c.drawImage(img, 540 - (img.width * sc) / 2, 540 - (img.height * sc) / 2, img.width * sc, img.height * sc);
    }
    c.restore();
  },
  icon(c, x, y, s, th, t) {
    const k = 1 + 0.12 * Math.max(0, Math.sin(t * 7));
    heartPath(c, x, y, 24 * s * k);
    c.fillStyle = th.acc;
    c.fill();
  },
  overlay(c, th, t) {
    particles(t, 26, 4, [-140, -60], (x, y, k, sub) => {
      c.save();
      c.globalAlpha = 0.35 + sub * 0.45;
      heartPath(c, x, y, 10 + sub * 22);
      c.fillStyle = k % 3 ? th.acc : '#ffc2d1';
      c.fill();
      c.restore();
    });
  },
});

/* ================= Black Friday ================= */

function tape(c: Ctx, y: number, h: number, angle: number, t: number, text: string, th: Theme) {
  c.save();
  c.translate(W / 2, y);
  c.rotate(angle);
  c.fillStyle = th.acc;
  c.fillRect(-W, -h / 2, W * 2, h);
  c.font = `400 ${h * 0.62}px "Archivo Black", sans-serif`;
  c.fillStyle = '#0a0a0a';
  c.textBaseline = 'middle';
  const unit = c.measureText(text + '   ✦   ').width;
  const off = -((t * 160) % unit);
  for (let x = -W + off; x < W; x += unit) c.fillText(text + '   ✦   ', x, 4);
  c.restore();
}

const blackfriday = seasonStyle({
  frame: 'card',
  price: 'burst',
  greeting: 'Sună acum!',
  photoFx: ['tear', 'flash', 'tear', 'slide'],
  into: { photo: 'tear', stats: 'blade', price: 'tear', outro: 'fade' },
  backdrop(c, th, t, _lt, where) {
    c.fillStyle = '#0a0a0a';
    c.fillRect(0, 0, W, H);
    // puncte de semitonuri
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 0; y < H; y += 36) for (let x = (y / 36) % 2 ? 18 : 0; x < W; x += 36) {
      c.beginPath();
      c.arc(x, y, 5, 0, Math.PI * 2);
      c.fill();
    }
    c.save();
    c.font = '400 330px "Archivo Black", sans-serif';
    c.fillStyle = 'rgba(255,255,255,.04)';
    c.fillText('BLACK', -20, 700);
    c.fillText('FRIDAY', -20, 1030);
    c.restore();
    if (where !== 'outro') tape(c, 1760, 110, -0.06, t, 'BLACK FRIDAY', th);
  },
  hero(c, tl, _s, lt, _t) {
    const th = tl.theme;
    // „BLACK FRIDAY” cade din cameră, cu o mică zguduitură la impact
    for (const [k, word] of ['BLACK', 'FRIDAY'].entries()) {
      const q = seg(lt, 0.1 + k * 0.25, 0.4 + k * 0.25);
      if (q <= 0) continue;
      const s = lerp(3, 1, eo(q));
      const shake = q >= 1 ? Math.sin(lt * 60) * 8 * Math.max(0, 1 - (lt - 0.4 - k * 0.25) * 4) : 0;
      c.save();
      c.translate(540 + shake, 420 + k * 230);
      c.scale(s, s);
      c.globalAlpha = Math.min(1, q * 3);
      c.font = '400 220px "Archivo Black", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = k ? th.acc : '#ffffff';
      c.fillText(word, 0, 0);
      c.restore();
    }
    tape(c, 900, 90, 0.05, lt, tr('PREȚ DE VĂZUT'), th);
  },
  icon(c, x, y, s, th, _t) {
    // fulger
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = th.acc;
    c.beginPath();
    c.moveTo(6, -32);
    c.lineTo(-18, 4);
    c.lineTo(-2, 4);
    c.lineTo(-8, 32);
    c.lineTo(18, -6);
    c.lineTo(2, -6);
    c.closePath();
    c.fill();
    c.restore();
  },
  overlay(c, th, t) {
    // banda de sus, care rulează continuu
    c.save();
    c.fillStyle = th.acc;
    c.fillRect(0, 0, W, 70);
    c.font = '400 40px "Archivo Black", sans-serif';
    c.fillStyle = '#0a0a0a';
    c.textBaseline = 'middle';
    const text = 'BLACK FRIDAY   ✦   ';
    const unit = c.measureText(text).width;
    for (let x = -((t * 120) % unit); x < W; x += unit) c.fillText(text, x, 38);
    c.restore();
  },
});

export { blackfriday, halloween, love, newyear };

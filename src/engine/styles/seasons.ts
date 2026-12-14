/* Teme de anotimp: Primăvară (1 Martie, mărțișor și ghiocei), Paște, Vară și Toamnă. */
import { eio, eo, eob, lerp, rng, seg } from '../fx';
import { leaf, petal } from '../transitions-season';
import type { Theme } from '../types';
import { H, W, type Ctx } from '../util';
import { glowDisc, hills, particles, seasonStyle, vgrad } from './season';

/* ================= Primăvară / 1 Martie ================= */

/** Șnurul de mărțișor, alb cu roșu răsucit, de la (x0, y0) la (x1, y1), cu o curbură `sag`. */
function cord(c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number) {
  const pt = (u: number) => {
    const x = lerp(x0, x1, u), y = lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag;
    return [x, y] as const;
  };
  c.save();
  c.lineCap = 'round';
  c.lineWidth = 9;
  c.strokeStyle = '#ffffff';
  c.beginPath();
  for (let u = 0; u <= 1.001; u += 0.02) {
    const [x, y] = pt(u);
    if (u) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.stroke();
  // răsucirea roșie: segmente scurte, la distanțe egale
  c.strokeStyle = '#d6304a';
  c.lineWidth = 9;
  const n = 34;
  for (let k = 0; k < n; k++) {
    const [ax, ay] = pt(k / n), [bx, by] = pt((k + 0.45) / n);
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
  }
  c.restore();
  return pt;
}

/** Un ghiocel: tulpină verde și floarea albă aplecată, care crește după `g` (0..1). */
function snowdrop(c: Ctx, x: number, base: number, h: number, g: number, sway: number) {
  if (g <= 0) return;
  const top = base - h * eo(g);
  c.save();
  c.strokeStyle = '#4f8f3a';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + sway * 0.4, (base + top) / 2, x + sway, top);
  c.quadraticCurveTo(x + sway + 26, top - 10, x + sway + 30, top + 18);
  c.stroke();
  c.fillStyle = '#6fae4f';
  c.beginPath();
  c.ellipse(x - 10, base - h * 0.25, 8, h * 0.28, -0.2, 0, Math.PI * 2);
  c.fill();
  if (g > 0.6) {
    const f = eo((g - 0.6) / 0.4);
    c.translate(x + sway + 30, top + 22);
    c.scale(f, f);
    c.fillStyle = '#ffffff';
    for (const a of [-0.45, 0, 0.45]) {
      c.save();
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, 22, 11, 26, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = '#8cc46a';
    c.beginPath();
    c.arc(0, -2, 8, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function blossom(c: Ctx, x: number, y: number, s: number, color: string, center: string) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = color;
  for (let k = 0; k < 5; k++) {
    c.rotate((Math.PI * 2) / 5);
    c.beginPath();
    c.ellipse(0, -16, 11, 16, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = center;
  c.beginPath();
  c.arc(0, 0, 8, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

const spring = seasonStyle({
  frame: 'polaroid',
  price: 'tag',
  greeting: 'O primăvară frumoasă!',
  photoFx: ['petals', 'drop', 'petals', 'blinds'],
  into: { photo: 'petals', stats: 'iris', price: 'drop', outro: 'fade' },
  backdrop(c, _th, t, lt, where) {
    vgrad(c, [[0, '#fbf7ec'], [0.6, '#eef5e2'], [1, '#d6e8c4']]);
    glowDisc(c, 880, 300, 90, '#fff1c7', 'rgba(255,230,160,.35)');
    hills(c, 1640, 40, 0.004, 2, '#a9cf86');
    hills(c, 1740, 30, 0.006, 5, '#86b866');
    const r = rng(6);
    const grow = where === 'intro' ? seg(lt, 0.1, 1.6) : 1;
    for (let k = 0; k < 9; k++) {
      const x = 60 + k * 118 + r() * 40;
      snowdrop(c, x, 1800 + r() * 40, 160 + r() * 110, grow - r() * 0.2, Math.sin(t * 1.4 + k) * 8);
    }
  },
  hero(c, tl, _s, lt, t) {
    // mărțișorul atârnă de sus și se leagănă, cu o inimioară roșie
    const q = eob(seg(lt, 0, 0.8), 1.2);
    const swing = Math.sin(t * 1.6) * 30 * (0.4 + 0.6 * (1 - eo(seg(lt, 0.8, 3))));
    const pt = cord(c, 120, -10, 960, -10, lerp(80, 520, q));
    const [mx, my] = pt(0.5);
    c.save();
    c.translate(mx + swing * 0.3, my + 10);
    c.rotate((swing * Math.PI) / 1800);
    c.strokeStyle = '#d6304a';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 90);
    c.stroke();
    c.translate(0, 150);
    c.fillStyle = tl.theme.acc;
    c.shadowColor = 'rgba(0,0,0,.2)';
    c.shadowBlur = 20;
    c.beginPath();
    c.moveTo(0, 62);
    c.bezierCurveTo(-84, 8, -64, -64, 0, -26);
    c.bezierCurveTo(64, -64, 84, 8, 0, 62);
    c.fill();
    c.restore();
    for (let k = 0; k < 4; k++) blossom(c, 160 + k * 250, 700 + Math.sin(k * 2) * 60, 1.2 * eo(seg(lt, 0.6 + k * 0.15, 1.1 + k * 0.15)), k % 2 ? '#ffd1dc' : '#ffffff', '#f2c14e');
  },
  icon(c, x, y, s, _th, _t) {
    blossom(c, x, y, s * 0.95, '#ffd1dc', '#d6304a');
  },
  overlay(c, _th, t) {
    particles(t, 34, 15, [60, 140], (x, y, k, sub) => petal(c, x, y, 0.6 + sub * 0.8, t * (1 + sub * 2) + k, k % 3 ? '#ffd1dc' : '#ffffff'));
  },
});

/* ================= Paște ================= */

/** Un ou încondeiat, cu benzi și zig-zag-uri, centrat în (x, y). */
function egg(c: Ctx, x: number, y: number, s: number, base: string, line: string, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0, -70);
  c.bezierCurveTo(44, -70, 56, 10, 52, 26);
  c.bezierCurveTo(46, 62, 22, 72, 0, 72);
  c.bezierCurveTo(-22, 72, -46, 62, -52, 26);
  c.bezierCurveTo(-56, 10, -44, -70, 0, -70);
  c.closePath();
  c.fillStyle = base;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = line;
  c.lineWidth = 6;
  for (const yy of [-30, 30]) {
    c.beginPath();
    c.moveTo(-60, yy);
    c.lineTo(60, yy);
    c.stroke();
  }
  c.beginPath();
  for (let k = 0; k <= 12; k++) c.lineTo(-60 + k * 10, k % 2 ? -10 : 10);
  c.stroke();
  c.fillStyle = line;
  for (const xx of [-28, 0, 28]) {
    c.beginPath();
    c.arc(xx, -50 + Math.abs(xx) * 0.4, 5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(xx, 50, 5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.25)';
  c.beginPath();
  c.ellipse(-20, -32, 10, 22, -0.4, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function bunting(c: Ctx, t: number) {
  const cols = ['#f6b8c8', '#bfe3c5', '#c9b8f2', '#ffe08a', '#a9d8f2'];
  const y = (x: number) => 110 + 50 * (1 - Math.pow((x - W / 2) / (W / 2 + 40), 2));
  c.save();
  c.strokeStyle = '#8a7a6a';
  c.lineWidth = 3;
  c.beginPath();
  for (let x = -20; x <= W + 20; x += 20) (x === -20 ? c.moveTo(x, y(x)) : c.lineTo(x, y(x)));
  c.stroke();
  let k = 0;
  for (let x = 30; x < W; x += 80, k++) {
    const sw = Math.sin(t * 2 + k) * 4;
    c.fillStyle = cols[k % cols.length];
    c.beginPath();
    c.moveTo(x - 30, y(x - 30));
    c.lineTo(x + 30, y(x + 30));
    c.lineTo(x + sw, y(x) + 70);
    c.closePath();
    c.fill();
  }
  c.restore();
}

function butterfly(c: Ctx, x: number, y: number, s: number, flap: number, color: string) {
  const w = 0.25 + 0.75 * Math.abs(Math.sin(flap));
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = color;
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d * w, 1);
    c.beginPath();
    c.ellipse(16, -10, 18, 14, -0.4, 0, Math.PI * 2);
    c.ellipse(12, 12, 12, 10, 0.4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.fillStyle = '#3a2f2a';
  c.fillRect(-2, -16, 4, 32);
  c.restore();
}

const EGGS: [string, string][] = [['#d6304a', '#ffe08a'], ['#7a5cc9', '#ffffff'], ['#3f9e6a', '#ffe08a'], ['#f2a33a', '#7a3b1c'], ['#3d7fd1', '#ffffff']];

const easter = seasonStyle({
  frame: 'card',
  price: 'card',
  greeting: 'Paște fericit!',
  photoFx: ['crack', 'iris', 'crack', 'drop'],
  into: { photo: 'crack', stats: 'iris', price: 'crack', outro: 'fade' },
  backdrop(c, _th, t, _lt, _where) {
    vgrad(c, [[0, '#eaf4fb'], [0.55, '#fbf3e6'], [1, '#d9edc4']]);
    hills(c, 1620, 36, 0.005, 1, '#bfe0a0');
    hills(c, 1720, 26, 0.007, 4, '#9fcf7e');
    const r = rng(9);
    for (let k = 0; k < 6; k++) {
      const [b, l] = EGGS[k % EGGS.length];
      egg(c, 90 + k * 180 + r() * 40, 1790 + r() * 50, 0.9, b, l, Math.sin(t + k) * 0.05 + (r() - 0.5) * 0.4);
    }
    // iarba din față
    c.strokeStyle = '#7fb85f';
    c.lineWidth = 4;
    for (let x = 0; x < W; x += 14) {
      c.beginPath();
      c.moveTo(x, H);
      c.quadraticCurveTo(x + 6, H - 50, x + 10 + Math.sin(t * 2 + x) * 6, H - 70 - (x % 5) * 6);
      c.stroke();
    }
  },
  hero(c, tl, _s, lt, t) {
    // un ou mare roșu se clatină, crapă și iese un puișor
    const wob = lt < 1.2 ? Math.sin(lt * 18) * 0.12 * Math.min(1, lt * 2) : 0;
    const q = eob(seg(lt, 0, 0.5), 1.4);
    const ex = 540, ey = 600;
    egg(c, ex, ey, 3.4 * q, tl.theme.acc, '#ffe08a', wob);
    const cr = seg(lt, 1.1, 1.4);
    if (cr > 0) {
      c.save();
      c.strokeStyle = '#3a2416';
      c.lineWidth = 8;
      c.beginPath();
      const n = Math.ceil(cr * 8);
      for (let k = 0; k <= n; k++) c.lineTo(ex - 150 + k * 37.5, ey - 120 + (k % 2 ? -26 : 26));
      c.stroke();
      c.restore();
    }
    const chick = eob(seg(lt, 1.4, 1.9), 1.8);
    if (chick > 0) {
      c.save();
      c.translate(ex, ey - 150 - chick * 60);
      c.scale(chick, chick);
      c.fillStyle = '#ffd94a';
      c.beginPath();
      c.arc(0, 0, 62, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#2a2a2a';
      c.beginPath();
      c.arc(-20, -10, 7, 0, Math.PI * 2);
      c.arc(20, -10, 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f2862e';
      c.beginPath();
      c.moveTo(-12, 8);
      c.lineTo(12, 8);
      c.lineTo(0, 22 + Math.max(0, Math.sin(t * 10)) * 6);
      c.closePath();
      c.fill();
      c.restore();
    }
  },
  icon(c, x, y, s, th, t) {
    egg(c, x, y, s * 0.42, th.acc, '#ffe08a', Math.sin(t * 2) * 0.1);
  },
  overlay(c, _th, t) {
    bunting(c, t);
    const r = rng(14);
    for (let k = 0; k < 4; k++) {
      const p = (t * (0.05 + r() * 0.04) + r()) % 1;
      const x = lerp(-80, W + 80, p), y = 500 + r() * 900 + Math.sin(t * 1.3 + k) * 80;
      butterfly(c, x, y, 1.1 + r() * 0.6, t * 12 + k, EGGS[k % EGGS.length][0]);
    }
  },
});

/* ================= Vară ================= */

function sun(c: Ctx, x: number, y: number, r: number, t: number) {
  c.save();
  c.translate(x, y);
  c.rotate(t * 0.15);
  c.fillStyle = 'rgba(255,200,80,.35)';
  for (let k = 0; k < 14; k++) {
    c.rotate((Math.PI * 2) / 14);
    c.beginPath();
    c.moveTo(-14, -r * 1.15);
    c.lineTo(0, -r * 1.75);
    c.lineTo(14, -r * 1.15);
    c.closePath();
    c.fill();
  }
  c.restore();
  glowDisc(c, x, y, r, '#ffcf4a', 'rgba(255,190,80,.45)');
}

function sea(c: Ctx, top: number, t: number) {
  const layers: [string, number, number][] = [['#1fb5c8', 0, 22], ['#178fb0', 60, 18], ['#126f93', 130, 14]];
  for (const [col, dy, amp] of layers) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) c.lineTo(x, top + dy + Math.sin(x * 0.012 + t * 1.6 + dy) * amp);
    c.lineTo(W, H);
    c.closePath();
    c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,.6)';
  c.lineWidth = 4;
  c.beginPath();
  for (let x = 0; x <= W; x += 20) (x ? c.lineTo(x, top + Math.sin(x * 0.012 + t * 1.6) * 22) : c.moveTo(x, top + Math.sin(t * 1.6) * 22));
  c.stroke();
}

function palm(c: Ctx, x: number, base: number, h: number, t: number) {
  c.save();
  c.strokeStyle = '#5a3b26';
  c.lineWidth = 26;
  c.lineCap = 'round';
  const tx = x + 80, ty = base - h;
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + 10, base - h * 0.6, tx, ty);
  c.stroke();
  c.fillStyle = '#2f7d4f';
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.5 + Math.sin(t * 1.2 + k) * 0.05;
    c.save();
    c.translate(tx, ty);
    c.rotate(a);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(120, -50, 240, 30);
    c.quadraticCurveTo(120, -10, 0, 0);
    c.fill();
    c.restore();
  }
  c.restore();
}

const summer = seasonStyle({
  frame: 'full',
  price: 'burst',
  greeting: 'Vară frumoasă!',
  photoFx: ['wave', 'slide', 'wave', 'zoom'],
  into: { photo: 'wave', stats: 'wave', price: 'zoom', outro: 'fade' },
  backdrop(c, _th, t, lt, where) {
    vgrad(c, [[0, '#7fd3f0'], [0.5, '#bfe8f5'], [1, '#ffe6b8']]);
    const rise = where === 'intro' ? eo(seg(lt, 0, 1.4)) : 1;
    sun(c, 780, lerp(900, 380, rise), 130, t);
    c.fillStyle = '#f4d9a0';
    c.fillRect(0, 1700, W, 220);
    sea(c, 1480, t);
    // palmierul stă în colțul de jos, departe de titlu; în intro lăsăm loc textului
    if (where === 'stats' || where === 'price') palm(c, 930, 1760, 520, t);
    // pescăruși
    c.strokeStyle = '#2b3a46';
    c.lineWidth = 5;
    for (let k = 0; k < 3; k++) {
      const x = ((t * (50 + k * 15) + k * 330) % (W + 200)) - 100, y = 520 + k * 90 + Math.sin(t * 2 + k) * 14;
      const f = Math.sin(t * 6 + k) * 10;
      c.beginPath();
      c.moveTo(x - 30, y - f);
      c.quadraticCurveTo(x - 14, y - 16, x, y);
      c.quadraticCurveTo(x + 14, y - 16, x + 30, y - f);
      c.stroke();
    }
  },
  hero(_c, _tl, _s, _lt, _t) {
    /* soarele care răsare e în fundal */
  },
  icon(c, x, y, s, _th, t) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(t);
    c.fillStyle = '#ffb21e';
    for (let k = 0; k < 8; k++) {
      c.rotate(Math.PI / 4);
      c.fillRect(-3, -32, 6, 12);
    }
    c.beginPath();
    c.arc(0, 0, 17, 0, Math.PI * 2);
    c.fill();
    c.restore();
  },
  overlay(c, _th, t) {
    // sclipiri de lumină care apar și dispar lin
    const r = rng(19);
    for (let k = 0; k < 12; k++) {
      const x = r() * W, y = r() * H, ph = r() * 6;
      const a = Math.max(0, Math.sin(t * 1.5 + ph)) * 0.55;
      if (a <= 0.02) continue;
      c.save();
      c.globalAlpha = a;
      c.fillStyle = '#ffffff';
      c.translate(x, y);
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const rr = i % 2 ? 3 : 16;
        if (i) c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else c.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      c.closePath();
      c.fill();
      c.restore();
    }
  },
});

/* ================= Toamnă ================= */

const LEAF_COLS = ['#d9622b', '#e8a33d', '#b8401f', '#c9a227', '#8c3b1c'];

/** Copacul de toamnă: trunchiul pornește de la ground (jos), coroana e centrată la crown. */
function autumnTree(c: Ctx, x: number, ground: number, crown: number, t: number) {
  c.save();
  c.fillStyle = '#3a2416';
  c.beginPath();
  c.moveTo(x - 34, ground);
  c.lineTo(x - 18, crown + 120);
  c.lineTo(x + 18, crown + 120);
  c.lineTo(x + 34, ground);
  c.fill();
  const r = rng(23);
  for (let k = 0; k < 26; k++) {
    const a = r() * Math.PI * 2, d = r() * 220;
    const cx = x + Math.cos(a) * d * 1.2 + Math.sin(t * 0.8 + k) * 4, cy = crown + Math.sin(a) * d * 0.7;
    c.fillStyle = LEAF_COLS[k % LEAF_COLS.length];
    c.globalAlpha = 0.92;
    c.beginPath();
    c.arc(cx, cy, 70 + r() * 50, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** O căsuță cu fereastră luminată și fum din coș: acasă, la căldură. */
function cottage(c: Ctx, x: number, base: number, t: number, th: Theme) {
  c.save();
  c.fillStyle = '#2b1a10';
  c.fillRect(x - 160, base - 200, 320, 200);
  c.beginPath();
  c.moveTo(x - 200, base - 190);
  c.lineTo(x, base - 340);
  c.lineTo(x + 200, base - 190);
  c.closePath();
  c.fill();
  c.fillRect(x + 80, base - 330, 40, 90);
  const glow = 0.85 + 0.15 * Math.sin(t * 3);
  c.fillStyle = `rgba(255,190,90,${glow})`;
  c.fillRect(x - 110, base - 150, 80, 70);
  c.fillRect(x + 30, base - 150, 80, 70);
  const g = c.createRadialGradient(x, base - 115, 10, x, base - 115, 260);
  g.addColorStop(0, withGlow(0.25 * glow));
  g.addColorStop(1, withGlow(0));
  c.fillStyle = g;
  c.fillRect(x - 260, base - 375, 520, 520);
  c.fillStyle = th.acc;
  c.fillRect(x - 30, base - 110, 60, 110);
  // fumul care urcă și se risipește
  for (let k = 0; k < 6; k++) {
    const q = ((t * 0.35 + k / 6) % 1);
    c.fillStyle = `rgba(230,220,210,${0.35 * (1 - q)})`;
    c.beginPath();
    c.arc(x + 100 + Math.sin(q * 6 + k) * 20 + q * 60, base - 340 - q * 260, 20 + q * 40, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
const withGlow = (a: number) => `rgba(255,190,90,${a})`;

const autumn = seasonStyle({
  frame: 'polaroid',
  price: 'tag',
  greeting: 'O toamnă caldă, acasă',
  photoFx: ['leaves', 'blinds', 'leaves', 'drop'],
  into: { photo: 'leaves', stats: 'slit', price: 'leaves', outro: 'fade' },
  backdrop(c, th, t, _lt, where) {
    vgrad(c, [[0, '#3a1f14'], [0.5, '#7a3a1c'], [1, '#c96a2b']]);
    glowDisc(c, 300, 760, 150, '#ffd08a', 'rgba(255,170,90,.35)');
    hills(c, 1560, 60, 0.003, 3, '#4a2614');
    if (where === 'intro') {
      autumnTree(c, 860, 1620, 640, t);
      cottage(c, 420, 1700, t, th);
    }
    hills(c, 1700, 30, 0.006, 1, '#2b1a10');
  },
  hero(c, _tl, _s, lt, t) {
    // o rafală scutură câteva frunze din copac
    const r = rng(41);
    for (let k = 0; k < 14; k++) {
      const q = seg(lt, 0.3 + r() * 0.8, 2.6 + r());
      if (q <= 0 || q >= 1) continue;
      const x = 860 + (r() - 0.4) * 300 - eio(q) * (300 + r() * 500);
      const y = 640 + (r() - 0.5) * 200 + q * 900 + Math.sin(q * 10 + k) * 40;
      leaf(c, x, y, 1.3 + r(), t * 3 + k, LEAF_COLS[k % LEAF_COLS.length]);
    }
  },
  icon(c, x, y, s, _th, t) {
    leaf(c, x, y, s * 0.95, Math.sin(t * 2) * 0.3, '#d9622b');
  },
  overlay(c, _th, t) {
    particles(t, 22, 27, [70, 150], (x, y, k, sub) => leaf(c, x, y, 0.7 + sub * 0.9, t * (0.8 + sub * 1.6) + k, LEAF_COLS[k % LEAF_COLS.length]));
  },
});

export { autumn, easter, spring, summer };

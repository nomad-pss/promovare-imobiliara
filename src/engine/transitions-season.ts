/* Tranzițiile temelor de sezon: lilieci, artificii, inimă, frunze, petale, val, hârtie ruptă, ou crăpat.
   Fiecare primește cadrul care se termină (`a`), cadrul nou (`b`) și progresul `p` de la 0 la 1. */
import { eio, ei, eo, lerp, rng, seg, withAlpha } from './fx';
import type { Theme, Transition } from './types';
import { H, W, type Ctx } from './util';

type Src = HTMLCanvasElement;

/** Desenează tranziția dacă e una de sezon; întoarce false pentru celelalte. */
export function seasonComposite(kind: Transition, c: Ctx, a: Src, b: Src, p: number, th: Theme): boolean {
  switch (kind) {
    case 'bats':
      bats(c, a, b, p);
      return true;
    case 'burst':
      burst(c, a, b, p, th);
      return true;
    case 'heart':
      heartIris(c, a, b, p, th);
      return true;
    case 'leaves':
      sweep(c, a, b, p, 'leaves');
      return true;
    case 'petals':
      sweep(c, a, b, p, 'petals');
      return true;
    case 'wave':
      wave(c, a, b, p);
      return true;
    case 'tear':
      tear(c, a, b, p, th);
      return true;
    case 'crack':
      crack(c, a, b, p);
      return true;
    default:
      return false;
  }
}

/* ---------- forme mici, refolosite și în decorul temelor ---------- */

/** Un liliac în siluetă, cu aripile care bat după `flap` (0..1). */
export function bat(c: Ctx, x: number, y: number, s: number, flap: number, color = '#0b0610') {
  const up = Math.sin(flap * Math.PI * 2);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2);
  c.fill();
  // urechile
  c.beginPath();
  c.moveTo(-7, -12);
  c.lineTo(-5, -24);
  c.lineTo(-1, -13);
  c.moveTo(7, -12);
  c.lineTo(5, -24);
  c.lineTo(1, -13);
  c.fill();
  for (const d of [-1, 1]) {
    const tip = -10 - up * 34;
    c.beginPath();
    c.moveTo(d * 6, -6);
    c.quadraticCurveTo(d * 40, tip - 10, d * 70, tip);
    c.quadraticCurveTo(d * 58, tip + 14, d * 54, tip + 22);
    c.quadraticCurveTo(d * 44, tip + 12, d * 38, tip + 24);
    c.quadraticCurveTo(d * 28, tip + 14, d * 22, tip + 24);
    c.quadraticCurveTo(d * 14, 6, d * 6, 6);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Calea unei inimi cu vârful jos, centrată în (x, y), lată de aproximativ 2·r. */
export function heartPath(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y + r * 0.95);
  c.bezierCurveTo(x - r * 1.35, y + r * 0.1, x - r * 1.05, y - r * 1.05, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 1.05, y - r * 1.05, x + r * 1.35, y + r * 0.1, x, y + r * 0.95);
  c.closePath();
}

/** O frunză de toamnă (formă de arțar simplificată), rotită cu `rot`. */
export function leaf(c: Ctx, x: number, y: number, s: number, rot: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.fillStyle = color;
  c.beginPath();
  const pts = [[0, -30], [8, -14], [24, -20], [18, -4], [30, 4], [12, 8], [14, 22], [0, 14], [-14, 22], [-12, 8], [-30, 4], [-18, -4], [-24, -20], [-8, -14]];
  pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(60,30,10,.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 14);
  c.lineTo(0, 34);
  c.moveTo(0, 14);
  c.lineTo(0, -22);
  c.stroke();
  c.restore();
}

/** O petală (elipsă cu vârf), rotită cu `rot`. */
export function petal(c: Ctx, x: number, y: number, s: number, rot: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -22);
  c.bezierCurveTo(16, -14, 14, 14, 0, 20);
  c.bezierCurveTo(-14, 14, -16, -14, 0, -22);
  c.fill();
  c.restore();
}

/* ---------- tranzițiile ---------- */

/* Un stol de lilieci traversează ecranul; în spatele lor apare cadrul nou. */
function bats(c: Ctx, a: Src, b: Src, p: number) {
  const front = lerp(-260, W + 260, eio(p));
  c.drawImage(a, 0, 0);
  c.save();
  c.beginPath();
  c.moveTo(0, 0);
  for (let y = 0; y <= H; y += 40) c.lineTo(front - 120 + Math.sin(y * 0.012 + p * 8) * 60, y);
  c.lineTo(0, H);
  c.closePath();
  c.clip();
  c.drawImage(b, 0, 0);
  c.restore();
  // umbra stolului
  const g = c.createLinearGradient(front - 320, 0, front + 160, 0);
  g.addColorStop(0, 'rgba(10,4,16,0)');
  g.addColorStop(0.55, 'rgba(10,4,16,.75)');
  g.addColorStop(1, 'rgba(10,4,16,0)');
  c.fillStyle = g;
  c.fillRect(front - 320, 0, 480, H);
  const r = rng(31);
  for (let k = 0; k < 46; k++) {
    const y = r() * H;
    const lag = r() * 260 - 130;
    const x = front + lag + Math.sin(p * 10 + k) * 20;
    bat(c, x, y + Math.sin(p * 14 + k * 2) * 30, 0.7 + r() * 0.9, p * 7 + r(), '#0b0610');
  }
}

/* O rachetă urcă, explodează, iar cadrul nou apare din explozie cu margini în stea. */
function burst(c: Ctx, a: Src, b: Src, p: number, th: Theme) {
  const cx = W / 2, cy = H * 0.42;
  const gold = th.acc2 && th.acc2 !== th.acc ? th.acc : '#f4c542';
  const rise = seg(p, 0, 0.28);
  const open = eo(seg(p, 0.25, 0.9));
  c.drawImage(a, 0, 0);
  if (p < 0.28) {
    const y = lerp(H + 40, cy, eo(rise));
    c.save();
    c.strokeStyle = withAlpha('#fff3c4', 0.9);
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx, y);
    c.lineTo(cx + Math.sin(rise * 20) * 6, y + 160);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(cx, y, 9, 0, Math.PI * 2);
    c.fill();
    c.restore();
    return;
  }
  const R = open * Math.hypot(W, H) * 0.62;
  c.save();
  c.beginPath();
  const n = 18;
  for (let k = 0; k <= n * 2; k++) {
    const ang = (k / (n * 2)) * Math.PI * 2 + p;
    const rr = k % 2 ? R * 0.78 : R;
    const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
    if (k) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.closePath();
  c.clip();
  c.drawImage(b, 0, 0);
  c.restore();
  // scânteile exploziei
  const fade = 1 - seg(p, 0.55, 1);
  const r = rng(12);
  c.save();
  c.lineCap = 'round';
  for (let k = 0; k < 60; k++) {
    const ang = r() * Math.PI * 2;
    const sp = 0.6 + r() * 0.5;
    const d1 = R * sp, d0 = Math.max(0, d1 - 90 - r() * 90);
    c.strokeStyle = withAlpha(k % 3 === 0 ? '#ffffff' : k % 3 === 1 ? gold : th.acc2 ?? gold, fade);
    c.lineWidth = 3 + r() * 4;
    c.beginPath();
    c.moveTo(cx + Math.cos(ang) * d0, cy + Math.sin(ang) * d0);
    c.lineTo(cx + Math.cos(ang) * d1, cy + Math.sin(ang) * d1);
    c.stroke();
  }
  // fulgerul de lumină din momentul exploziei
  const flash = Math.max(0, 1 - Math.abs(p - 0.3) * 8) * 0.6;
  if (flash > 0) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, 700);
    g.addColorStop(0, `rgba(255,248,220,${flash})`);
    g.addColorStop(1, 'rgba(255,248,220,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

/* Cadrul nou se deschide dintr-o inimă care bate o dată și apoi crește. */
function heartIris(c: Ctx, a: Src, b: Src, p: number, th: Theme) {
  c.drawImage(a, 0, 0);
  const beat = 1 + 0.18 * Math.sin(seg(p, 0, 0.3) * Math.PI);
  const r = lerp(0, 1500, ei(seg(p, 0.15, 1))) + 90 * seg(p, 0, 0.15) * beat;
  const cx = W / 2, cy = H * 0.46;
  c.save();
  heartPath(c, cx, cy, Math.max(1, r));
  c.clip();
  c.drawImage(b, 0, 0);
  c.restore();
  if (p < 0.95) {
    c.save();
    c.globalAlpha = 1 - p;
    c.strokeStyle = th.acc;
    c.lineWidth = 16;
    heartPath(c, cx, cy, Math.max(1, r) + 10);
    c.stroke();
    c.restore();
  }
}

/* Un vârtej de frunze (sau petale) mătură ecranul; în urma lui rămâne cadrul nou. */
function sweep(c: Ctx, a: Src, b: Src, p: number, kind: 'leaves' | 'petals') {
  const e = eio(p);
  c.drawImage(a, 0, 0);
  c.save();
  c.beginPath();
  if (kind === 'leaves') {
    // frontul merge din stânga-sus spre dreapta-jos, pe diagonală
    const d = lerp(-600, W + H + 600, e);
    c.moveTo(0, 0);
    c.lineTo(Math.max(0, d), 0);
    c.lineTo(0, Math.max(0, d));
  } else {
    // petalele cad de sus în jos, cu marginea ondulată
    const y0 = lerp(-300, H + 300, e);
    c.moveTo(0, 0);
    c.lineTo(W, 0);
    for (let x = W; x >= 0; x -= 40) c.lineTo(x, y0 + Math.sin(x * 0.015 + p * 6) * 70);
  }
  c.closePath();
  c.clip();
  c.drawImage(b, 0, 0);
  c.restore();
  const r = rng(kind === 'leaves' ? 21 : 22);
  const cols = kind === 'leaves' ? ['#d9622b', '#e8a33d', '#b8401f', '#c9a227', '#8c3b1c'] : ['#ffd1dc', '#ffffff', '#ffb3c6', '#fbe3ea'];
  for (let k = 0; k < 90; k++) {
    const t = r();
    let x: number, y: number;
    if (kind === 'leaves') {
      const d = lerp(-600, W + H + 600, e) + (r() - 0.5) * 380;
      x = t * d;
      y = d - x;
      x += Math.sin(p * 9 + k) * 40;
    } else {
      x = t * W;
      y = lerp(-300, H + 300, e) + (r() - 0.5) * 360 + Math.sin(x * 0.015 + p * 6) * 70;
    }
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
    const rot = p * (6 + r() * 8) + r() * 6;
    const col = cols[k % cols.length];
    if (kind === 'leaves') leaf(c, x, y, 1 + r() * 1.3, rot, col);
    else petal(c, x, y, 0.9 + r() * 1.1, rot, col);
  }
}

/* Un val urcă de jos, cu spumă pe creastă, și lasă în urmă cadrul nou. */
function wave(c: Ctx, a: Src, b: Src, p: number) {
  const e = eio(p);
  const top = lerp(H + 200, -260, e);
  const edge = (x: number) => top + Math.sin(x * 0.009 + p * 9) * 60 + Math.sin(x * 0.023 - p * 5) * 26;
  c.drawImage(a, 0, 0);
  c.save();
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, edge(x));
  c.lineTo(W, H);
  c.closePath();
  c.clip();
  c.drawImage(b, 0, 0);
  // apa care se retrage de pe cadrul nou
  const g = c.createLinearGradient(0, top, 0, top + 700);
  g.addColorStop(0, 'rgba(31,181,200,.75)');
  g.addColorStop(1, 'rgba(31,181,200,0)');
  c.fillStyle = g;
  c.fillRect(0, top - 80, W, 800);
  c.restore();
  // spuma
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.95)';
  c.lineWidth = 22;
  c.lineJoin = 'round';
  c.beginPath();
  for (let x = 0; x <= W; x += 20) (x ? c.lineTo(x, edge(x)) : c.moveTo(x, edge(x)));
  c.stroke();
  const r = rng(8);
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let k = 0; k < 40; k++) {
    const x = r() * W;
    c.beginPath();
    c.arc(x, edge(x) + 14 + r() * 40, 4 + r() * 10, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Marginea zimțată a unei rupturi, de sus în jos, în jurul lui x = mid. */
function jagged(seed: number, mid: number, amp: number, steps = 26) {
  const r = rng(seed);
  return Array.from({ length: steps + 1 }, (_, k) => [mid + (r() - 0.5) * amp * 2, (k / steps) * H] as [number, number]);
}

/* Cadrul vechi se rupe ca o hârtie pe mijloc, iar jumătățile zboară în lateral. */
function tear(c: Ctx, a: Src, b: Src, p: number, th: Theme) {
  c.drawImage(b, 0, 0);
  const e = ei(seg(p, 0.12, 1));
  const shake = p < 0.12 ? Math.sin(p * 200) * 8 : 0;
  const edge = jagged(41, W / 2, 46);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * e * W * 0.75 + shake, e * 120);
    c.rotate(side * e * 0.18);
    c.beginPath();
    c.moveTo(side < 0 ? -40 : W + 40, -40);
    edge.forEach(([x, y]) => c.lineTo(x, y));
    c.lineTo(side < 0 ? -40 : W + 40, H + 40);
    c.closePath();
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 40;
    c.fillStyle = '#000';
    c.fill();
    c.restore();
    c.clip();
    c.drawImage(a, 0, 0);
    // marginea albă a hârtiei rupte
    c.strokeStyle = th.acc;
    c.lineWidth = 14;
    c.beginPath();
    edge.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
    c.strokeStyle = '#f7f3ea';
    c.lineWidth = 6;
    c.stroke();
    c.restore();
  }
}

/* Cadrul vechi crapă ca o coajă de ou: crăpătura se întinde, apoi jumătățile se desfac. */
function crack(c: Ctx, a: Src, b: Src, p: number) {
  const r = rng(77);
  const mid = H * 0.48;
  const pts: [number, number][] = [];
  const n = 16;
  for (let k = 0; k <= n; k++) pts.push([(k / n) * W, mid + (k % 2 ? -1 : 1) * (40 + r() * 50)]);
  const grow = seg(p, 0, 0.4);
  const open = ei(seg(p, 0.4, 1));
  const wob = p < 0.4 ? Math.sin(p * 60) * 0.006 * (1 - grow) : 0;
  c.drawImage(b, 0, 0);
  for (const half of [-1, 1]) {
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(wob + half * open * 0.12);
    c.translate(-W / 2, -H / 2 + half * open * H * 0.7);
    c.beginPath();
    c.moveTo(-40, half < 0 ? -40 : H + 40);
    pts.forEach(([x, y]) => c.lineTo(x, y));
    c.lineTo(W + 40, half < 0 ? -40 : H + 40);
    c.closePath();
    c.clip();
    c.drawImage(a, 0, 0);
    c.restore();
  }
  if (open < 1) {
    // crăpătura care se desenează de la stânga la dreapta
    c.save();
    c.globalAlpha = 1 - open;
    c.strokeStyle = '#2b2118';
    c.lineWidth = 8;
    c.lineJoin = 'miter';
    c.beginPath();
    const upto = grow * n;
    pts.forEach(([x, y], k) => {
      if (k > upto + 1) return;
      const f = Math.min(1, upto - k + 1);
      if (!k) c.moveTo(x, y);
      else {
        const [px, py] = pts[k - 1];
        c.lineTo(lerp(px, x, f), lerp(py, y, f));
      }
    });
    c.stroke();
    c.restore();
  }
}

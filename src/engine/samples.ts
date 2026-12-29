import type { Photo } from './types';
import { makeCanvas, roundRect } from './util';
import { tr } from './i18n';

const PALETTES = [
  ['#e8dfd3', '#b8895a', '#3f5d73', 'Living'],
  ['#dfe7ec', '#9b7552', '#8a5a6b', 'Dormitor'],
  ['#efe9de', '#7a604a', '#4f7a5a', 'Bucătărie'],
  ['#e3ebe5', '#a2805c', '#c06b3e', 'Birou'],
];

/** Desenează o cameră stilizată, folosită ca imagine de exemplu până se încarcă pozele reale. */
function sampleRoom(k: number): HTMLCanvasElement {
  const c = makeCanvas(1200, 1600);
  const g = c.getContext('2d')!;
  const [wall, floor, sofa, label] = PALETTES[k];
  g.fillStyle = wall;
  g.fillRect(0, 0, 1200, 1060);
  const fl = g.createLinearGradient(0, 1060, 0, 1600);
  fl.addColorStop(0, floor);
  fl.addColorStop(1, '#4a3424');
  g.fillStyle = fl;
  g.fillRect(0, 1060, 1200, 540);
  g.strokeStyle = 'rgba(0,0,0,.12)';
  g.lineWidth = 3;
  for (let x = -600; x < 1800; x += 110) {
    g.beginPath();
    g.moveTo(600 + (x - 600) * 0.35, 1060);
    g.lineTo(x, 1600);
    g.stroke();
  }
  const sky = g.createLinearGradient(0, 200, 0, 780);
  sky.addColorStop(0, '#7fb8f0');
  sky.addColorStop(1, '#e3f2ff');
  g.fillStyle = sky;
  g.fillRect(640, 200, 420, 580);
  g.fillStyle = '#8fb58a';
  g.beginPath();
  g.ellipse(760, 800, 260, 90, 0, Math.PI, 0);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 18;
  g.strokeRect(640, 200, 420, 580);
  g.beginPath();
  g.moveTo(850, 200);
  g.lineTo(850, 780);
  g.moveTo(640, 490);
  g.lineTo(1060, 490);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.fillRect(600, 180, 40, 640);
  g.fillRect(1060, 180, 40, 640);
  g.fillStyle = sofa;
  roundRect(g, 90, 830, 620, 250, 40);
  g.fill();
  roundRect(g, 90, 760, 620, 140, 40);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)';
  roundRect(g, 140, 780, 170, 110, 26);
  g.fill();
  roundRect(g, 330, 780, 170, 110, 26);
  g.fill();
  g.strokeStyle = '#333';
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(1140, 1180);
  g.lineTo(1140, 560);
  g.stroke();
  g.fillStyle = '#f4d58d';
  g.beginPath();
  g.moveTo(1080, 560);
  g.lineTo(1200, 560);
  g.lineTo(1170, 470);
  g.lineTo(1110, 470);
  g.fill();
  g.fillStyle = '#c8b8a0';
  roundRect(g, 860, 1090, 120, 140, 16);
  g.fill();
  g.fillStyle = '#4f8a4a';
  for (const [a, b, r] of [[920, 1040, 70], [880, 990, 50], [960, 980, 55], [920, 930, 45]]) {
    g.beginPath();
    g.arc(a, b, r, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.font = '600 34px Inter, sans-serif';
  g.textAlign = 'right';
  g.fillText(tr('imagine exemplu · {x}', { x: tr(label) }), 1170, 1570);
  return c;
}

export function samplePhotos(): Photo[] {
  return [0, 1, 2, 3].map((k) => ({ img: sampleRoom(k), cap: '' }));
}

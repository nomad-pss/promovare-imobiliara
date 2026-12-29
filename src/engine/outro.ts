import type { Timeline } from './types';
import { W, appear, drawText, onColor, roundRect, type Ctx } from './util';
import { tr } from './i18n';

/** Rolul celui care publică, afișat sub nume. */
export const roleLabel = (tl: Timeline) =>
  tl.listing.seller === 'agent' ? tr('Agent imobiliar') : tl.listing.seller === 'owner' ? tr('Direct de la proprietar') : '';

/**
 * Cardul final: trei poze, „Programează o vizionare”, telefonul și numele.
 * `fill` = false lasă fundalul neatins, ca un stil să-și deseneze propriul fundal dedesubt.
 */
export function drawOutro(c: Ctx, tl: Timeline, lt: number, fill = true, top = 260) {
  const th = tl.theme;
  const d = tl.listing;
  const hf = th.head;
  const hw = th.headWeight;
  const bebas = hf === 'Bebas Neue';
  if (fill) {
    c.fillStyle = th.bg;
    c.fillRect(0, 0, W, 1920);
  }
  const n = Math.min(3, tl.photos.length);
  const tw = (W - 160 - (n - 1) * 20) / n;
  for (let k = 0; k < n; k++) {
    const a = appear(lt, k * 0.12, 0.5);
    const x = 80 + k * (tw + 20);
    const y = top - (1 - a) * 40;
    const img = tl.photos[k].img;
    const sc = Math.max(tw / img.width, (tw * 1.25) / img.height);
    c.save();
    c.globalAlpha = a;
    roundRect(c, x, y, tw, tw * 1.25, 24);
    c.clip();
    c.drawImage(img, x + (tw - img.width * sc) / 2, y + (tw * 1.25 - img.height * sc) / 2, img.width * sc, img.height * sc);
    c.restore();
  }
  const y0 = top + 40 + tw * 1.25;
  const a1 = appear(lt, 0.35, 0.5), a2 = appear(lt, 0.6, 0.5), a3 = appear(lt, 0.85, 0.5);
  const h = drawText(c, tr('Programează o vizionare'), 80, y0, { size: bebas ? 150 : 100, font: hf, weight: hw, color: th.ink, alpha: a1, dy: (1 - a1) * 40, lh: 1.02 });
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
    const role = roleLabel(tl);
    const ny = y0 + h + 220;
    drawText(c, d.agent, 80, ny, { size: 50, weight: 600, color: th.ink, alpha: a3 });
    if (role) drawText(c, role, 80, ny + 66, { size: 38, weight: 500, color: th.ink, alpha: a3 * 0.75 });
  }
}

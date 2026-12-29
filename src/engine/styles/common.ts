import type { Scene, SceneType, Timeline, Transition } from '../types';
import type { Ctx } from '../util';
import { tr } from '../i18n';

export type SceneFn = (c: Ctx, tl: Timeline, s: Scene, lt: number) => void;

/** Un stil: scenele lui proprii, alegerea tranzițiilor și un decor desenat peste tot video-ul. */
export interface StyleDef {
  /** Durata tranzițiilor, în secunde. */
  dur: number;
  /** Tranziția dintre scena `prev` și scena `next` (a `i`-a din timeline). */
  transition(prev: Scene, next: Scene, i: number): Transition;
  /** Scenele desenate de stil; cele lipsă folosesc varianta clasică. */
  scenes: Partial<Record<SceneType, SceneFn>>;
  /** Decor continuu (ninsoare, ghirlandă), desenat la timpul absolut `t`, peste scene și tranziții. */
  overlay?(c: Ctx, tl: Timeline, t: number): void;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');
export const dealLabel = (tl: Timeline) => tr(tl.listing.rent ? 'De închiriat' : 'De vânzare');
export const location = (tl: Timeline) => [tl.listing.zone, tl.listing.city].filter(Boolean).join(', ');
export const num = (s: string) => parseFloat(String(s).replace(',', '.')) || 0;

/** Cifra mare din scena „pe scurt”: suprafața, altfel numărul de camere. */
export function headline(tl: Timeline) {
  const d = tl.listing;
  if (num(d.area)) return { value: num(d.area), unit: ' m²', label: tr('suprafață utilă') };
  if (num(d.rooms)) return { value: num(d.rooms), unit: '', label: tr('camere') };
  return null;
}

/** Rândurile scenei „pe scurt”, fără cifra mare. */
export function facts(tl: Timeline, max = 6) {
  const d = tl.listing;
  const big = headline(tl);
  return [
    d.rooms && !(big && big.unit === '') && tr('{n} camere', { n: d.rooms }),
    d.floor && tr('Etaj {n}', { n: d.floor }),
    d.year && tr('Construit în {n}', { n: d.year }),
    ...d.feat,
  ]
    .filter(Boolean)
    .slice(0, max) as string[];
}

/** Prețul pe metru pătrat, doar la vânzare. */
export function perSqm(tl: Timeline) {
  const a = num(tl.listing.area);
  return a && !tl.listing.rent && tl.listing.price ? tl.listing.price / a : 0;
}

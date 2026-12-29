import type { Listing, Photo, Scene, Theme, Timeline } from './types';
import { blurOf } from './util';
import { tr } from './i18n';

/** Textele automate pentru pozele fără text propriu: camere, suprafață, etaj, an, apoi dotările. */
function autoCaptions(d: Listing): string[] {
  return [
    d.rooms && tr('{n} camere', { n: d.rooms }),
    d.area && tr('{n} m² utili', { n: d.area }),
    d.floor && tr('Etaj {n}', { n: d.floor }),
    d.year && tr('Construit în {n}', { n: d.year }),
    ...d.feat,
  ].filter(Boolean) as string[];
}

/** Construiește succesiunea de scene: intro → poze → cifre-cheie → preț → final. */
export function buildTimeline(listing: Listing, theme: Theme, photos: Photo[]): Timeline {
  if (!photos.length) throw new Error(tr('Este nevoie de cel puțin o poză.'));
  const auto = autoCaptions(listing);
  const scenes: Scene[] = [];
  let t = 0;
  const add = (s: Omit<Scene, 'start'>) => {
    scenes.push({ ...s, start: t });
    t += s.dur;
  };
  add({ type: 'intro', dur: 2.8, photo: photos[0] });
  let a = 0;
  photos.forEach((p, i) => add({ type: 'photo', dur: theme.pace, photo: p, i, cap: p.cap || auto[a++] || '' }));
  add({ type: 'stats', dur: 2.9 });
  if (listing.price) add({ type: 'price', dur: 2.6 });
  add({ type: 'outro', dur: 3.2 });
  return {
    scenes,
    total: t,
    listing,
    theme,
    photos,
    blurFirst: blurOf(photos[0].img),
    blurLast: blurOf(photos[photos.length - 1].img),
  };
}

import type { Theme } from './types';

/** Fonturile disponibile pentru titluri și grosimea folosită pentru fiecare. */
export const HEAD_FONTS: Record<string, number> = {
  'Archivo Black': 400,
  'Bebas Neue': 400,
  'Playfair Display': 700,
  Fraunces: 700,
  Montserrat: 800,
  'Plus Jakarta Sans': 800,
  Unbounded: 800,
  Creepster: 400,
  Pacifico: 400,
  Righteous: 400,
};

export const THEMES: Record<string, Theme> = {
  cinematic: { name: 'Cinematic', desc: 'Pinul cade pe poză, camerele intră prin cădere, lamă, iris și jaluzele', bg: '#F6F3EE', ink: '#1B2330', acc: '#E2703A', acc2: '#1F5C99', head: 'Plus Jakarta Sans', headWeight: 800, trans: 'blade', pace: 2.6, kb: 0.1, card: true, style: 'cinema' },
  orbita: { name: 'Orbită', desc: 'De pe altă planetă: HUD de navă, ținte, portaluri, hiperspațiu', bg: '#0B1219', ink: '#F4EFE6', acc: '#E8A33D', acc2: '#4FB3A9', head: 'Unbounded', headWeight: 800, trans: 'portal', pace: 2.4, kb: 0.1, card: false, style: 'space' },
  craciun: { name: 'Crăciun', desc: 'Ninsoare, beculețe, sanie, polaroide și bulgări de zăpadă', bg: '#10263A', ink: '#F7F3EA', acc: '#D64545', acc2: '#E8B04A', head: 'Fraunces', headWeight: 700, trans: 'splat', pace: 2.6, kb: 0.1, card: true, style: 'xmas' },
  revelion: { name: 'Revelion', desc: 'Artificii, confetti, anul nou în aur', bg: '#0b0f24', ink: '#fff8e8', acc: '#f4c542', acc2: '#ff4f8b', head: 'Playfair Display', headWeight: 700, trans: 'burst', pace: 2.5, kb: 0.1, card: false, style: 'newyear', music: 'party' },
  valentine: { name: 'Valentine', desc: 'Inimi care bat, arcade, Dragobete', bg: '#3a0f26', ink: '#fff0f4', acc: '#ff4f7b', acc2: '#ffc2d1', head: 'Pacifico', headWeight: 400, trans: 'heart', pace: 2.7, kb: 0.1, card: false, style: 'love', music: 'love' },
  primavara: { name: 'Primăvară', desc: '1 Martie: mărțișor, ghiocei, petale', bg: '#fbf7ec', ink: '#22301f', acc: '#d6304a', acc2: '#4f8f3a', head: 'Fraunces', headWeight: 700, trans: 'petals', pace: 2.6, kb: 0.1, card: true, style: 'spring', music: 'spring' },
  paste: { name: 'Paște', desc: 'Ouă încondeiate, puișor, fluturi', bg: '#fbf3e6', ink: '#2d2a3a', acc: '#d6304a', acc2: '#7a5cc9', head: 'Fraunces', headWeight: 700, trans: 'crack', pace: 2.6, kb: 0.1, card: true, style: 'easter', music: 'easter' },
  vara: { name: 'Vară', desc: 'Soare, mare, palmieri, valuri', bg: '#fff3d6', ink: '#183047', acc: '#ff7a3d', acc2: '#1f8fb0', head: 'Pacifico', headWeight: 400, trans: 'wave', pace: 2.4, kb: 0.12, card: true, style: 'summer', music: 'tropical' },
  toamna: { name: 'Toamnă', desc: 'Frunze care cad, căsuță caldă', bg: '#2b1a10', ink: '#fbeedd', acc: '#e3833b', acc2: '#f2c14e', head: 'Playfair Display', headWeight: 700, trans: 'leaves', pace: 2.7, kb: 0.1, card: true, style: 'autumn', music: 'autumn' },
  halloween: { name: 'Halloween', desc: 'Lilieci, dovleac, lună plină, ceață', bg: '#140a1c', ink: '#f4ead8', acc: '#ff7a1a', acc2: '#b98cff', head: 'Creepster', headWeight: 400, trans: 'bats', pace: 2.5, kb: 0.1, card: false, style: 'halloween', music: 'spooky' },
  blackfriday: { name: 'Black Friday', desc: 'Negru cu galben, bandă care rulează, hârtie ruptă', bg: '#0a0a0a', ink: '#ffffff', acc: '#ffd400', acc2: '#ffd400', head: 'Archivo Black', headWeight: 400, trans: 'tear', pace: 2.0, kb: 0.14, card: false, style: 'blackfriday', music: 'drive' },
  dinamic: { name: 'Dinamic', desc: 'Tăieturi rapide, glisări, galben', bg: '#111111', ink: '#ffffff', acc: '#ffd400', head: 'Archivo Black', headWeight: 400, trans: 'slide', pace: 1.8, kb: 0.16, card: false },
  lux: { name: 'Lux', desc: 'Lent, elegant, auriu pe negru', bg: '#0c0b0a', ink: '#f6f1e7', acc: '#c9a45c', head: 'Playfair Display', headWeight: 700, trans: 'fade', pace: 3, kb: 0.1, card: false },
  cozy: { name: 'Cozy', desc: 'Cald, prietenos, zoom-uri moi', bg: '#3b2a20', ink: '#fff7ee', acc: '#ff8a5b', head: 'Fraunces', headWeight: 700, trans: 'zoom', pace: 2.6, kb: 0.12, card: true },
  minimal: { name: 'Minimal', desc: 'Curat, alb, albastru', bg: '#ffffff', ink: '#111111', acc: '#2f6bff', head: 'Montserrat', headWeight: 800, trans: 'fade', pace: 2.4, kb: 0.08, card: true },
  viral: { name: 'Viral', desc: 'Foarte rapid, flash-uri, roz', bg: '#000000', ink: '#ffffff', acc: '#ff2d55', head: 'Bebas Neue', headWeight: 400, trans: 'flash', pace: 1.5, kb: 0.18, card: false },
  custom: { name: 'Temă proprie', desc: 'Descrii tu stilul', bg: '#1d3557', ink: '#f1faee', acc: '#e9c46a', head: 'Archivo Black', headWeight: 400, trans: 'fade', pace: 2.5, kb: 0.12, card: false },
};

/** Încarcă fonturile temei înainte de randare, ca textul de pe canvas să nu apară cu fontul de rezervă. */
export async function loadThemeFonts(t: Theme): Promise<void> {
  const fonts = [`${t.headWeight} 100px "${t.head}"`, '600 50px "Inter"', '800 50px "Inter"'];
  if (t.style === 'space') fonts.push('700 40px "JetBrains Mono"');
  try {
    await Promise.all(fonts.map((f) => document.fonts.load(f)));
  } catch {
    /* fontul de rezervă e acceptabil */
  }
}

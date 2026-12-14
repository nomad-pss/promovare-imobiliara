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
};

export const THEMES: Record<string, Theme> = {
  cinematic: { name: 'Cinematic', desc: 'Pinul cade pe poză, camerele intră prin cădere, lamă, iris și jaluzele', bg: '#F6F3EE', ink: '#1B2330', acc: '#E2703A', acc2: '#1F5C99', head: 'Plus Jakarta Sans', headWeight: 800, trans: 'blade', pace: 2.6, kb: 0.1, card: true, style: 'cinema' },
  orbita: { name: 'Orbită', desc: 'De pe altă planetă: HUD de navă, ținte, portaluri, hiperspațiu', bg: '#0B1219', ink: '#F4EFE6', acc: '#E8A33D', acc2: '#4FB3A9', head: 'Unbounded', headWeight: 800, trans: 'portal', pace: 2.4, kb: 0.1, card: false, style: 'space' },
  craciun: { name: 'Crăciun', desc: 'Ninsoare, beculețe, sanie, polaroide și bulgări de zăpadă', bg: '#10263A', ink: '#F7F3EA', acc: '#D64545', acc2: '#E8B04A', head: 'Fraunces', headWeight: 700, trans: 'splat', pace: 2.6, kb: 0.1, card: true, style: 'xmas' },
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

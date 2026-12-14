/* Transformă o descriere scrisă liber („elegant, alb cu albastru, calm”) în parametrii unei teme,
   fără AI: caută cuvinte-cheie pentru culori, stare și ritm. Se folosește când AI-ul nu e disponibil. */

export interface ThemeGuess {
  bg?: string;
  ink?: string;
  acc?: string;
  head?: string;
  trans?: string;
  pace?: string;
  card?: boolean;
  /** Ce a recunoscut din descriere, pentru mesajul afișat. */
  found: string[];
}

const COLORS: [RegExp, string, string][] = [
  [/\bnegru|neagr|întunecat|intunecat|dark\b/, '#111111', 'negru'],
  [/\balb\b|\balbă|\balba\b|deschis|luminos/, '#f7f5f0', 'alb'],
  [/bleumarin|navy/, '#14213d', 'bleumarin'],
  [/albastr|azur/, '#2f6bff', 'albastru'],
  [/turcoaz|turquoise/, '#1fb5ac', 'turcoaz'],
  [/verde|natur|pădure|padure/, '#2e7d4f', 'verde'],
  [/roșu|rosu|roșie|rosie/, '#d64545', 'roșu'],
  [/\broz\b/, '#ff4f8b', 'roz'],
  [/\bmov\b|violet|lavand/, '#7b5cff', 'mov'],
  [/portocal|orange/, '#f07a2e', 'portocaliu'],
  [/galben/, '#ffd400', 'galben'],
  [/auri|\baur\b|gold/, '#c9a45c', 'auriu'],
  [/\bbej|nisip|crem/, '#efe6d6', 'bej'],
  [/maro|lemn|cafea/, '#5a3b26', 'maro'],
  [/\bgri\b|grafit/, '#3a3f45', 'gri'],
];

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

export function guessTheme(text: string): ThemeGuess {
  const q = ' ' + text.toLowerCase() + ' ';
  const g: ThemeGuess = { found: [] };

  // culorile, în ordinea în care apar în descriere: prima = fundal, a doua = accent
  const hits = COLORS.map(([re, hex, name]) => ({ i: q.search(re), hex, name }))
    .filter((h) => h.i >= 0)
    .sort((a, b) => a.i - b.i);
  if (hits[0]) {
    g.bg = hits[0].hex;
    g.found.push(`fundal ${hits[0].name}`);
  }
  if (hits[1]) {
    g.acc = hits[1].hex;
    g.found.push(`accent ${hits[1].name}`);
  }
  // stiluri care implică niște culori, folosite doar dacă descrierea nu numește culori
  if (!hits.length && /mediteran|marin|mare\b|plaj/.test(q)) {
    g.bg = '#f7f5f0';
    g.acc = '#2f6bff';
    g.found.push('mediteranean (alb cu albastru)');
  }
  if (g.bg) g.ink = lum(g.bg) > 0.55 ? '#141414' : '#f6f3ee';
  if (g.bg && !g.acc) g.acc = lum(g.bg) > 0.55 ? '#2f6bff' : '#ffd400';

  // starea: font, tranziție, ritm
  const mood = (re: RegExp, name: string, p: Omit<ThemeGuess, 'found'>) => {
    if (re.test(q)) {
      Object.assign(g, p);
      g.found.push(name);
    }
  };
  mood(/elegant|lux|premium|clasic|rafinat/, 'elegant', { head: 'Playfair Display', trans: 'fade', pace: '3.2' });
  mood(/modern|minimal|curat|simplu/, 'modern', { head: 'Montserrat', trans: 'fade', card: true });
  mood(/cald|cozy|primitor|familial|rustic/, 'cald', { head: 'Fraunces', trans: 'zoom', card: true });
  mood(/dinamic|energic|rapid|tânăr|tanar|viral|îndrăzneț|indraznet/, 'dinamic', { head: 'Archivo Black', trans: 'slide', pace: '1.7' });
  mood(/cinematic|film/, 'cinematic', { head: 'Plus Jakarta Sans', trans: 'blade' });
  mood(/spațiu|spatiu|futurist|sf\b|tehno|tech/, 'futurist', { head: 'Unbounded', trans: 'portal' });
  mood(/crăciun|craciun|iarn|zăpad|zapad|sărbăt|sarbat/, 'de iarnă', { head: 'Fraunces', trans: 'splat' });

  // indicațiile explicite bat starea generală
  if (/calm|lent|liniștit|linistit|relax/.test(q)) {
    g.pace = '3.2';
    g.found.push('lent');
  }
  if (/tranziții line|tranzitii line|\bline\b|soft|delicat/.test(q)) {
    g.trans = 'fade';
    g.found.push('tranziții line');
  }
  if (/\bcard/.test(q)) g.card = true;
  return g;
}

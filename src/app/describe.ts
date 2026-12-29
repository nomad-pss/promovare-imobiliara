/* Transformă o descriere scrisă liber („Halloween, tranziții înfricoșătoare”, „elegant, alb cu albastru”)
   în parametrii unei teme, fără AI: caută cuvinte-cheie pentru atmosferă, culori, tranziții și ritm.
   Ignoră diacriticele și tolerează greșelile obișnuite de tastare. Se folosește când AI-ul nu e disponibil. */

import { tr } from '../engine';

export interface ThemeGuess {
  bg?: string;
  ink?: string;
  acc?: string;
  head?: string;
  trans?: string;
  pace?: string;
  card?: boolean;
  /** Muzica generată potrivită atmosferei (cheie din presetările de muzică). */
  music?: string;
  /** Tema animată completă (decor, tranziții, sunete), dacă atmosfera are una. */
  style?: string;
  /** Ce a recunoscut din descriere, pentru mesajul afișat. */
  found: string[];
  /** true dacă nu a recunoscut nimic și a ales o atmosferă după text. */
  guessed?: boolean;
}

type Look = Omit<ThemeGuess, 'found' | 'guessed'> & { name: string; re: RegExp };

/** Atmosfere complete: fiecare stabilește culori, font, tranziție, ritm și muzică. */
const LOOKS: Look[] = [
  { name: 'Halloween', style: 'halloween', re: /h[aoe]l+[oaeu]*w+[ei]+n|dovle|bostan|vraji|fantom|stafi|vampir|zombi|schelet|liliac|halowin/, bg: '#120a16', ink: '#f4ead8', acc: '#ff7a1a', head: 'Creepster', trans: 'flash', pace: '2.5', card: false, music: 'spooky' },
  { name: 'înfricoșător', style: 'halloween', re: /infrico|inspaimant|sperie|sperios|groaz|horror|scary|spooky|creepy|macabr|sinistr|terifi|bantui/, bg: '#0d0d10', ink: '#ece6dc', acc: '#b3121c', head: 'Creepster', trans: 'flash', pace: '2.5', card: false, music: 'spooky' },
  { name: 'misterios', re: /mister|myster|enigm|noapte|night|nocturn|umbr|shadow|gotic|gothic/, bg: '#151226', ink: '#e9e4f5', acc: '#8f6bff', head: 'Playfair Display', trans: 'iris', pace: '3.2', card: false, music: 'spooky' },
  { name: 'de Crăciun', style: 'xmas', re: /craciun|mos ?craci|braz|xmas|christmas/, bg: '#10263A', ink: '#F7F3EA', acc: '#D64545', head: 'Fraunces', trans: 'splat', pace: '2.5', card: true, music: 'xmas' },
  { name: 'Revelion', style: 'newyear', re: /revelion|anul nou|an nou|artific|new year|petrecer|party|confetti/, bg: '#0b0f24', ink: '#fff8e8', acc: '#f4c542', head: 'Playfair Display', trans: 'burst', pace: '2.5', card: false, music: 'party' },
  { name: 'Paște', style: 'easter', re: /\bpaste\b|\bpastelui\b|easter|\boua\b|\bou\b|iepuras|pui+sor|inviere/, bg: '#fbf3e6', ink: '#2d2a3a', acc: '#d6304a', head: 'Fraunces', trans: 'crack', pace: '2.5', card: true, music: 'easter' },
  { name: 'Black Friday', style: 'blackfriday', re: /black ?friday|reducer|promoti|ofert|sale\b|discount/, bg: '#0a0a0a', ink: '#ffffff', acc: '#ffd400', head: 'Archivo Black', trans: 'tear', pace: '1.7', card: false, music: 'drive' },
  { name: 'Valentine', style: 'love', re: /valentin|dragobet/, bg: '#3a0f26', ink: '#fff0f4', acc: '#ff4f7b', head: 'Pacifico', trans: 'heart', pace: '3.2', card: false, music: 'love' },
  { name: 'de iarnă', re: /iarn|winter|zapad|snow|ninsoar|ninge|\bger\b|\bschi\b|\bski\b/, bg: '#e9f1f7', ink: '#14263a', acc: '#2f7fd1', head: 'Fraunces', trans: 'splat', pace: '2.5', card: true, music: 'xmas' },
  { name: 'de vară', style: 'summer', re: /\bvara\b|vacant|vacation|holiday|plaj|beach|tropic|soare|\bsun|insor|summer/, bg: '#fff4dc', ink: '#1d2b36', acc: '#ff8a3d', head: 'Pacifico', trans: 'slide', pace: '2.5', card: true, music: 'drive' },
  { name: 'mediteranean', re: /mediteran|grec|greek|marin|\bmare\b|\bsea\b|ocean|coast|litoral/, bg: '#f7f5f0', ink: '#14263a', acc: '#2f6bff', head: 'Playfair Display', trans: 'fade', pace: '3.2', card: false, music: 'calm' },
  { name: 'de primăvară', style: 'spring', re: /primavar|\bflor|flower|bloom|inflor|spring|gradin|garden|martisor|1 martie|ghiocel/, bg: '#f3f8ec', ink: '#24341f', acc: '#e86a92', head: 'Fraunces', trans: 'zoom', pace: '2.5', card: true, music: 'calm' },
  { name: 'de toamnă', style: 'autumn', re: /toamn|frunz|leaves|autumn|\bfall\b|ruginiu|rust/, bg: '#2c1b12', ink: '#fbeedd', acc: '#e3833b', head: 'Fraunces', trans: 'drop', pace: '2.5', card: true, music: 'calm' },
  { name: 'romantic', style: 'love', re: /romant|iubir|dragost|\blove|cuplu|couple|tandr|tender/, bg: '#2a1220', ink: '#fdeef3', acc: '#ff6f9c', head: 'Pacifico', trans: 'fade', pace: '3.2', card: false, music: 'calm' },
  { name: 'retro', re: /retro|vintage|anii ?[5-9]0|nostalg|old ?school/, bg: '#f1e4c8', ink: '#3a2618', acc: '#d9572b', head: 'Righteous', trans: 'blinds', pace: '2.5', card: true, music: 'drive' },
  { name: 'neon', style: 'space', re: /neon|cyber|synth|futur|\bsf\b|sci ?fi|tehno|\btech|spati|galax|cosm/, bg: '#0a0618', ink: '#f2ecff', acc: '#ff2bd6', head: 'Unbounded', trans: 'warp', pace: '1.7', card: false, music: 'drive' },
  { name: 'industrial', re: /industr|loft|beton|concrete|caramid|brick|urban|\boras|\bcity/, bg: '#1e1f21', ink: '#eeeae4', acc: '#f2a33a', head: 'Bebas Neue', trans: 'blade', pace: '2.5', card: false, music: 'drive' },
  { name: 'scandinav', re: /scandinav|nordic|minimal|simplu|simple|curat|clean|aerisit|airy|luminos|bright/, bg: '#f5f4f0', ink: '#1c1c1c', acc: '#2f6bff', head: 'Montserrat', trans: 'fade', pace: '2.5', card: true, music: 'calm' },
  { name: 'natură', re: /natur|padur|forest|munte|mountain|lemn|wood|\beco\b|ecolog|rustic|la tara|countryside/, bg: '#1f2e22', ink: '#f1efe4', acc: '#9fc35a', head: 'Fraunces', trans: 'zoom', pace: '3.2', card: true, music: 'calm' },
  { name: 'elegant', re: /elegan|\blux|premium|clasic|classic|rafinat|refined|exclusiv|sofisticat|sophisticat|\bvip\b/, bg: '#0c0b0a', ink: '#f6f1e7', acc: '#c9a45c', head: 'Playfair Display', trans: 'fade', pace: '3.2', card: false, music: 'calm' },
  { name: 'cinematic', style: 'cinema', re: /cinemat|\bfilm|epic|dramatic|trailer/, bg: '#F6F3EE', ink: '#1B2330', acc: '#E2703A', head: 'Plus Jakarta Sans', trans: 'blade', pace: '2.5', card: true, music: 'drive' },
  { name: 'cald', re: /vesel|cheerful|colorat|colorful|jucaus|playful|copii|kids|famil|prietenos|friendly|\bcald|\bwarm|cozy|primitor/, bg: '#3b2a20', ink: '#fff7ee', acc: '#ff8a5b', head: 'Fraunces', trans: 'zoom', pace: '2.5', card: true, music: 'drive' },
  { name: 'dinamic', re: /dinamic|dynamic|energ|tanar|young|viral|indraznet|bold|tiktok|trend|modern/, bg: '#111111', ink: '#ffffff', acc: '#ffd400', head: 'Archivo Black', trans: 'slide', pace: '1.7', card: false, music: 'drive' },
  { name: 'business', re: /busines|corporat|birou|investit|profesional|professional|serios|serious|office/, bg: '#14213d', ink: '#f4f6fa', acc: '#e9c46a', head: 'Montserrat', trans: 'slide', pace: '2.5', card: true, music: 'calm' },
];

const COLORS: [RegExp, string, string][] = [
  [/negr|neagr|black/, '#111111', 'negru'],
  [/\balb|white/, '#f7f5f0', 'alb'],
  [/bleumarin|navy/, '#14213d', 'bleumarin'],
  [/albastr|azur|\bblue/, '#2f6bff', 'albastru'],
  [/turcoaz|turquoise/, '#1fb5ac', 'turcoaz'],
  [/verde|green/, '#2e7d4f', 'verde'],
  [/\bros[iu]|\bred\b|visiniu|bordo/, '#d64545', 'roșu'],
  [/\broz\b|pink/, '#ff4f8b', 'roz'],
  [/\bmov\b|violet|lavand|purple/, '#7b5cff', 'mov'],
  [/portocal|orange/, '#ff7a1a', 'portocaliu'],
  [/galben|yellow/, '#ffd400', 'galben'],
  [/auri|\baur\b|gold/, '#c9a45c', 'auriu'],
  [/argint|silver/, '#c0c4c8', 'argintiu'],
  [/\bbej|beige|nisip|\bsand|\bcrem|\bcream/, '#efe6d6', 'bej'],
  [/maro|cafe|ciocolat|brown/, '#5a3b26', 'maro'],
  [/\bgri\b|grafit|gray|grey/, '#3a3f45', 'gri'],
];

const TRANS: [RegExp, string, string][] = [
  [/infrico|sperie|groaz|horror|scary|fulger|socant|brusc/, 'flash', 'tranziții-fulger'],
  [/\bline\b|smooth|soft|delicat|bland|gentle|\blin\b|estomp|fade/, 'fade', 'tranziții line'],
  [/glis|slide/, 'slide', 'glisări'],
  [/zoom/, 'zoom', 'zoom'],
  [/cader|drop/, 'drop', 'cădere'],
  [/\blama|blade|diagonal/, 'blade', 'lamă pe diagonală'],
  [/\biris|cerc|circle/, 'iris', 'iris'],
  [/jaluz|blind/, 'blinds', 'jaluzele'],
  [/placi|intoarc|flip/, 'flip', 'plăci care se întorc'],
  [/fanta/, 'slit', 'fantă de lumină'],
  [/portal/, 'portal', 'portal'],
  [/hiperspati|warp/, 'warp', 'hiperspațiu'],
  [/bulgar|snowball/, 'splat', 'bulgăre de zăpadă'],
  [/lilieci|liliac|\bbat/, 'bats', 'lilieci'],
  [/artific|firework|explozi|explos/, 'burst', 'artificii'],
  [/inim|heart/, 'heart', 'inimă'],
  [/frunz|leaf|leaves/, 'leaves', 'frunze'],
  [/petal/, 'petals', 'petale'],
  [/\bval\b|valuri|wave/, 'wave', 'val'],
  [/rupt|hartie|torn|paper|tear/, 'tear', 'hârtie ruptă'],
  [/crap|coaj|crack|\begg/, 'crack', 'ou crăpat'],
];

/** Litere mici, fără diacritice și fără semne, ca „Înfricoșătoare” și „infricosatoare” să fie același cuvânt. */
const norm = (s: string) =>
  ' ' +
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim() +
  ' ';

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const fromLook = ({ name: _n, re: _r, ...p }: Look) => p;

export function guessTheme(text: string): ThemeGuess {
  const q = norm(text);
  const g: ThemeGuess = { found: [] };

  // 1. atmosfera: prima potrivire, în ordinea din descriere
  const look = LOOKS.map((l) => ({ l, i: q.search(l.re) }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i)[0]?.l;
  if (look) {
    Object.assign(g, fromLook(look));
    g.found.push(tr(look.name));
  }

  // 2. culorile numite: prima = fundal, a doua = accent (bat culorile atmosferei)
  // „Black Friday” e un nume, nu o culoare
  const qc = q.replace(/black ?friday/g, ' ');
  const hits = COLORS.map(([re, hex, name]) => ({ i: qc.search(re), hex, name }))
    .filter((h) => h.i >= 0)
    .sort((a, b) => a.i - b.i);
  if (hits.length >= 2 || (hits.length === 1 && !look)) {
    g.bg = hits[0].hex;
    g.found.push(tr('fundal {x}', { x: tr(hits[0].name) }));
    g.ink = lum(g.bg) > 0.55 ? '#141414' : '#f6f3ee';
    g.acc = hits[1]?.hex ?? (lum(g.bg) > 0.55 ? '#2f6bff' : '#ffd400');
    if (hits[1]) g.found.push(tr('accent {x}', { x: tr(hits[1].name) }));
  } else if (hits.length === 1) {
    g.acc = hits[0].hex;
    g.found.push(tr('accent {x}', { x: tr(hits[0].name) }));
  }

  // 3. tranziția și ritmul cerute explicit
  const tm = TRANS.find(([re]) => re.test(q));
  if (tm && (!look || /tranzit|transition|efect|effect|trecer|taietur|\bcut/.test(q))) {
    g.found.push(tr(tm[2]));
    g.trans = tm[1];
  }
  if (/calm|\blent|\bslow|linistit|quiet|relax|domol|incet/.test(q)) {
    g.pace = '3.2';
    g.found.push(tr('ritm lent'));
  } else if (/rapid|alert|repede|fast|quick/.test(q) && g.pace !== '1.7') {
    g.pace = '1.7';
    g.found.push(tr('ritm rapid'));
  }
  if (/\bcard/.test(q)) g.card = true;

  // 4. nimic recunoscut: alegem o atmosferă după text, ca butonul să facă mereu ceva
  if (!g.found.length && q.trim()) {
    const pick = LOOKS.filter((l) => !l.style && l.music !== 'spooky' && l.music !== 'xmas');
    const l = pick[hash(q) % pick.length];
    Object.assign(g, fromLook(l));
    g.found.push(tr(l.name));
    g.guessed = true;
  }
  return g;
}

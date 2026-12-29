/* Comutarea limbii interfeței (română / engleză).
   Textele fixe din index.html se traduc direct: la pornire se rețin textele originale (în română),
   iar la fiecare schimbare se pun traducerile lor. Părțile generate din cod (poze, teme, mesaje)
   se redesenează de `main.ts` după schimbare. */

import { getLang, setLang, tr, type Lang } from '../engine';

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;
/** Elemente al căror conținut îl scrie codul, nu index.html. */
const SKIP = '#plist, #themes, #cFont, #pinfo, #genMsg, #dlMsg, #musName, #aiMsg, #aiThemeMsg, #copyMsg, #tm, #agentLbl, #aiTheme, script, style, .lang';

const texts: [Text, string][] = [];
const attrs: [Element, string, string][] = [];

/** Reține textele originale din pagină; se apelează o singură dată, la pornire. */
function collect() {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(SKIP) || !n.nodeValue?.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) texts.push([n as Text, n.nodeValue!]);
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest(SKIP)) continue;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v?.trim()) attrs.push([el, a, v]);
    }
  }
}

/** Traduce textul păstrând spațiile de la capete. */
const swap = (raw: string) => {
  const core = raw.trim();
  return raw.replace(core, tr(core));
};

function applyStatic() {
  for (const [n, raw] of texts) n.nodeValue = swap(raw);
  for (const [el, a, raw] of attrs) el.setAttribute(a, swap(raw));
  document.documentElement.lang = getLang();
  document.title = tr('Generator video TikTok imobiliare');
  for (const b of document.querySelectorAll<HTMLButtonElement>('.lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === getLang()));
}

/** Limba de pornire: din adresă (?lang=en), apoi cea aleasă data trecută, apoi limba browserului. */
function initialLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'ro') return q;
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'en' || saved === 'ro') return saved;
  } catch {
    /* fără acces la localStorage */
  }
  return /^ro\b/i.test(navigator.language || 'ro') ? 'ro' : 'en';
}

/**
 * Pregătește comutatorul de limbă. `onChange` primește limba veche și se apelează după fiecare schimbare,
 * ca restul interfeței să se redeseneze în limba nouă.
 */
export function initLang(onChange: (prev: Lang) => void) {
  collect();
  const start = initialLang();
  if (start !== 'ro') {
    setLang(start);
    applyStatic();
    onChange('ro');
  } else applyStatic();

  for (const b of document.querySelectorAll<HTMLButtonElement>('.lang button')) {
    b.onclick = () => {
      const l = b.dataset.lang as Lang;
      const prev = getLang();
      if (l === prev) return;
      setLang(l);
      try {
        localStorage.setItem('lang', l);
      } catch {
        /* fără acces la localStorage */
      }
      applyStatic();
      onChange(prev);
    };
  }
}

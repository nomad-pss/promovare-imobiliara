import './style.css';
import {
  FrameRenderer, HEAD_FONTS, THEMES, buildTimeline, decodeAudioFile, exportVideo, loadThemeFonts, mmss, renderAudio, samplePhotos,
  getLang, tr,
  type ExportResult, type Lang, type Listing, type Seller, type Photo, type Theme, type Timeline, type Transition,
} from '../engine';
import { aiAvailable, askJSON, ready, saveFile } from './platform';
import { guessTheme } from './describe';
import { initLang } from './lang';

const MAX_PHOTOS = 20;
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const val = (id: string) => ($<HTMLInputElement>('#' + id).value || '').trim();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/* ---------- stare ---------- */
const canvas = $<HTMLCanvasElement>('#cv');
const ctx = canvas.getContext('2d')!;
const renderer = new FrameRenderer();
const samples = samplePhotos();
let photos: Photo[] = [];
let themeKey = 'dinamic';
let tl!: Timeline;
let cur = 0;
let playing = false;
let exporting = false;
let raf = 0;
let music: AudioBuffer | null = null;
let result: ExportResult | null = null;

/* ---------- date din formular ---------- */
/** Titlul automat, când câmpul „Titlu scurt” e gol: „Apartament 3 camere” / „3-room apartment”. */
function autoHook(type: string, rooms: string) {
  if (!rooms || /Garsonier|Teren|Studio|Land/i.test(type)) return type;
  return getLang() === 'en' ? `${rooms}-room ${type.toLowerCase()}` : `${type} ${rooms} camere`;
}

function readListing(): Listing {
  const type = val('type');
  const rooms = val('rooms');
  return {
    rent: val('deal') === 'rent',
    type,
    city: val('city'),
    zone: val('zone'),
    price: Number(val('price').replace(/[^\d]/g, '')) || 0,
    cur: val('cur'),
    area: val('area'),
    rooms,
    floor: val('floor'),
    year: val('year'),
    feat: val('feat').split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
    phone: val('phone'),
    seller: val('seller') as Seller,
    agent: val('agent'),
    desc: val('desc'),
    hook: val('hook') || autoHook(type, rooms),
  };
}

function readCustomTheme() {
  const t = THEMES.custom;
  t.bg = val('cBg');
  t.ink = val('cInk');
  t.acc = val('cAcc');
  t.head = val('cFont');
  t.headWeight = HEAD_FONTS[t.head] ?? 700;
  t.trans = val('cTrans') as Transition;
  t.pace = Number(val('cPace'));
  t.card = $<HTMLInputElement>('#cCard').checked;
}

function rebuild() {
  readCustomTheme();
  tl = buildTimeline(readListing(), THEMES[themeKey], photos.length ? photos : samples);
  $<HTMLInputElement>('#scrub').max = String(tl.total);
  cur = Math.min(cur, tl.total);
}

/* ---------- previzualizare ---------- */
const drawAt = (t: number) => renderer.draw(ctx, tl, Math.min(t, tl.total - 0.001));
function syncTime() {
  $<HTMLInputElement>('#scrub').value = String(cur);
  $('#tm').textContent = `${mmss(cur)} / ${mmss(tl.total)}`;
}

let refreshTimer = 0;
function refresh() {
  clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(async () => {
    if (playing) return;
    rebuild();
    await loadThemeFonts(tl.theme);
    drawAt(cur || 1.4);
    syncTime();
  }, 100);
}

/* ---------- sunet ---------- */
// Coloana sonoră (muzică + efecte) se construiește o dată pentru fiecare variantă a video-ului
// și se refolosește la previzualizare și la export.
let musicId = 0;
let soundKey = '';
let soundJob: Promise<AudioBuffer | null> = Promise.resolve(null);
function getSound(): Promise<AudioBuffer | null> {
  const opts = { music, sfx: $<HTMLInputElement>('#sfxOn').checked, score: $<HTMLInputElement>('#scoreOn').checked };
  const th = tl.theme;
  const key = JSON.stringify([tl.scenes.map((s) => [s.type, s.dur, s.start]), th.style, th.music, th.trans, th.pace, musicId, opts.sfx, opts.score]);
  if (key !== soundKey) {
    soundKey = key;
    soundJob = renderAudio(tl, opts).catch(() => null);
  }
  return soundJob;
}

let actx: AudioContext | null = null;
// toate sunetele pornite, ca pauza să le poată opri pe toate
const audioNodes = new Set<AudioBufferSourceNode>();
function startPreviewAudio(at: number, sound: AudioBuffer | null) {
  if (!sound || at >= sound.duration) return;
  actx ??= new AudioContext();
  void actx.resume();
  const src = actx.createBufferSource();
  src.buffer = sound;
  src.connect(actx.destination);
  src.onended = () => audioNodes.delete(src);
  src.start(0, at);
  audioNodes.add(src);
}
function stopPreviewAudio() {
  for (const n of audioNodes) {
    try {
      n.stop();
    } catch {
      /* deja oprit */
    }
  }
  audioNodes.clear();
}

// Fiecare pornire primește un număr; o pornire mai veche, încă în așteptarea sunetului, nu mai pornește nimic.
let playId = 0;

function pause() {
  playing = false;
  playId++;
  cancelAnimationFrame(raf);
  stopPreviewAudio();
  $('#play').textContent = '▶';
}

async function togglePlay() {
  if (exporting) return;
  if (playing) return pause();
  rebuild();
  await loadThemeFonts(tl.theme);
  if (cur >= tl.total - 0.05) cur = 0;
  playing = true;
  const id = ++playId;
  $('#play').textContent = '❚❚';
  const sound = await getSound();
  if (!playing || id !== playId) return;
  const t0 = performance.now() - cur * 1000;
  startPreviewAudio(cur, sound);
  const loop = () => {
    cur = (performance.now() - t0) / 1000;
    if (cur >= tl.total) {
      cur = tl.total;
      drawAt(cur);
      syncTime();
      pause();
      return;
    }
    drawAt(cur);
    syncTime();
    raf = requestAnimationFrame(loop);
  };
  loop();
}
$('#play').onclick = togglePlay;
$<HTMLInputElement>('#scrub').oninput = (e) => {
  if (playing) pause();
  cur = Number((e.target as HTMLInputElement).value);
  drawAt(cur);
  syncTime();
};

/* ---------- export ---------- */
async function generate() {
  if (exporting) return;
  if (playing) pause();
  rebuild();
  await loadThemeFonts(tl.theme);
  exporting = true;
  ($('#genBtn') as HTMLButtonElement).disabled = true;
  ($('#play') as HTMLButtonElement).disabled = true;
  $('#bar').hidden = false;
  $('#res').hidden = true;
  const bar = $('#bar i');
  const msg = $('#genMsg');
  msg.textContent = tr('Se generează…');
  const started = performance.now();
  try {
    msg.textContent = tr('Se pregătește sunetul…');
    const sound = await getSound();
    msg.textContent = tr('Se generează…');
    result = await exportVideo(tl, sound, (f) => {
      bar.style.width = `${f * 100}%`;
    });
    const secs = ((performance.now() - started) / 1000).toFixed(1);
    const mb = (result.blob.size / 1048576).toFixed(1);
    msg.textContent = tr('Gata în {s} s: {d} · {mb} MB · {ext} 1080×1920', { s: secs, d: mmss(tl.total), mb, ext: result.ext.toUpperCase() });
    if (result.method === 'realtime') msg.textContent += tr(' (mod compatibilitate)');
    const out = $<HTMLVideoElement>('#out');
    if (out.src) URL.revokeObjectURL(out.src);
    out.src = URL.createObjectURL(result.blob);
    $('#res').hidden = false;
    $('#dlMsg').textContent = '';
  } catch (e) {
    msg.textContent = tr('Nu am putut genera video-ul: {x}', { x: (e as Error).message });
  } finally {
    exporting = false;
    ($('#genBtn') as HTMLButtonElement).disabled = false;
    ($('#play') as HTMLButtonElement).disabled = false;
  }
}
$('#genBtn').onclick = generate;
$('#dlBtn').onclick = async () => {
  if (!result) return;
  try {
    const r = await saveFile(result.blob, `${tr('video-imobil')}.${result.ext}`);
    $('#dlMsg').textContent = r === 'saved' ? tr('Salvat.') : tr('Descărcare anulată.');
  } catch (e) {
    $('#dlMsg').textContent = (e as Error).message;
  }
};

/* ---------- poze ---------- */
async function addFiles(list: FileList | File[]) {
  const files = [...list].filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - photos.length);
  if (!files.length) return;
  $('#pinfo').textContent = tr('Se încarcă pozele…');
  for (const f of files) {
    try {
      let img = await createImageBitmap(f);
      const m = Math.max(img.width, img.height);
      if (m > 2200) {
        const k = 2200 / m;
        const small = await createImageBitmap(img, { resizeWidth: Math.round(img.width * k), resizeHeight: Math.round(img.height * k), resizeQuality: 'high' });
        img.close();
        img = small;
      }
      photos.push({ img, cap: '', url: URL.createObjectURL(f) });
    } catch {
      /* fișier imagine invalid: îl sărim */
    }
  }
  renderPhotos();
  refresh();
}

function renderPhotos() {
  $('#plist').innerHTML = photos
    .map(
      (p, i) => `<li data-i="${i}"><div class="pimg"><img src="${p.url}" alt="${tr('Poza {n}', { n: i + 1 })}" draggable="false"><span class="grip" title="${tr('Trage pentru a muta')}" aria-hidden="true">⠿</span><span class="pn">${i + 1}</span></div><input class="cap" data-i="${i}" placeholder="${tr('Text pe poză')}" value="${esc(p.cap)}" aria-label="${tr('Text pe poza {n}', { n: i + 1 })}"><div class="pb"><button data-a="l" data-i="${i}" aria-label="${tr('Mută mai devreme')}">←</button><button data-a="r" data-i="${i}" aria-label="${tr('Mută mai târziu')}">→</button><button data-a="x" data-i="${i}" aria-label="${tr('Șterge poza')}">×</button></div></li>`,
    )
    .join('');
  const n = photos.length;
  $('#pinfo').textContent = n
    ? `${n} ${tr(n === 1 ? 'poză' : 'poze')} · ${tr(n >= MAX_PHOTOS ? 'ai atins limita de {n}' : 'poți adăuga până la {n}', { n: MAX_PHOTOS })}. ${tr('Pozele fără text primesc automat camerele, suprafața și dotările.')}`
    : tr('Până încarci pozele tale, previzualizarea folosește 4 imagini de exemplu.');
}

$('#plist').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  const i = Number(b.dataset.i);
  if (b.dataset.a === 'x') {
    const [p] = photos.splice(i, 1);
    if (p.url) URL.revokeObjectURL(p.url);
    if (p.img instanceof ImageBitmap) p.img.close();
  } else {
    const j = b.dataset.a === 'l' ? i - 1 : i + 1;
    if (j < 0 || j >= photos.length) return;
    [photos[i], photos[j]] = [photos[j], photos[i]];
  }
  renderPhotos();
  refresh();
});
/* Reordonare prin tragere, cu Pointer Events (merge și cu mouse, și pe touch).
   Cu mouse-ul se poate trage de toată poza; pe touch doar de mânerul ⠿,
   ca să rămână posibil scroll-ul paginii cu degetul pe poze. */
type Drag = { li: HTMLLIElement; id: number; x0: number; y0: number; dx: number; dy: number; x: number; y: number; on: boolean; raf: number };
let drag: Drag | null = null;
const plist = $('#plist');

function placeDragged(d: Drag) {
  d.li.style.transform = '';
  const r = d.li.getBoundingClientRect();
  d.li.style.transform = `translate(${d.x - d.dx - r.left}px,${d.y - d.dy - r.top}px)`;
}

function dragTick() {
  if (!drag?.on) return;
  const edge = 70;
  const v = drag.y < edge ? -(edge - drag.y) / 4 : drag.y > innerHeight - edge ? (drag.y - (innerHeight - edge)) / 4 : 0;
  if (v) {
    scrollBy(0, v);
    moveOver(drag);
  }
  drag.raf = requestAnimationFrame(dragTick);
}

function moveOver(d: Drag) {
  const over = document.elementFromPoint(d.x, d.y)?.closest<HTMLLIElement>('#plist li');
  if (over && over !== d.li) {
    const items = [...plist.children];
    const after = items.indexOf(d.li) < items.indexOf(over);
    plist.insertBefore(d.li, after ? over.nextSibling : over);
  }
  placeDragged(d);
}

plist.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag) return;
  const t = e.target as HTMLElement;
  const handle = e.pointerType === 'mouse' ? t.closest('.pimg') : t.closest('.grip');
  const li = handle?.closest<HTMLLIElement>('li');
  if (!li) return;
  e.preventDefault();
  const r = li.getBoundingClientRect();
  drag = { li, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, on: false, raf: 0 };
  try {
    plist.setPointerCapture(e.pointerId);
  } catch {
    /* pointer deja eliberat: tragerea continuă fără captură */
  }
});

plist.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!drag.on) {
    if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 6) return;
    drag.on = true;
    drag.li.classList.add('dragging');
    plist.classList.add('sorting');
    drag.raf = requestAnimationFrame(dragTick);
  }
  moveOver(drag);
});

function endDrag(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  cancelAnimationFrame(d.raf);
  if (!d.on) return;
  const order = [...plist.children].map((li) => Number((li as HTMLElement).dataset.i));
  const old = photos;
  photos = order.map((i) => old[i]);
  plist.classList.remove('sorting');
  renderPhotos();
  if (order.some((v, i) => v !== i)) refresh();
}
plist.addEventListener('pointerup', endDrag);
plist.addEventListener('pointercancel', endDrag);

$('#plist').addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (!el.classList.contains('cap')) return;
  photos[Number(el.dataset.i)].cap = el.value;
  refresh();
});

const drop = $('#drop');
const fileInput = $<HTMLInputElement>('#file');
drop.onclick = () => fileInput.click();
drop.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
};
fileInput.onchange = () => {
  if (fileInput.files) void addFiles(fileInput.files);
  fileInput.value = '';
};
drop.ondragover = (e) => {
  e.preventDefault();
  drop.classList.add('on');
};
drop.ondragleave = () => drop.classList.remove('on');
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove('on');
  if (e.dataTransfer?.files) void addFiles(e.dataTransfer.files);
};

/* ---------- teme ---------- */
const swatch = (t: Theme) =>
  `<div class="sw" style="background:${t.bg};color:${t.ink}"><b style="font-family:'${t.head}';font-weight:${t.headWeight}">Aa</b><i style="background:${t.acc}"></i></div>`;
function renderThemes() {
  $('#themes').innerHTML = Object.entries(THEMES)
    .map(([k, t]) => `<button class="th" data-k="${k}" aria-pressed="${k === themeKey}">${swatch(t)}<strong>${esc(tr(t.name))}</strong><small>${esc(tr(t.desc))}</small></button>`)
    .join('');
}
$('#themes').onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.th');
  if (!b) return;
  themeKey = b.dataset.k!;
  $('#customBox').hidden = themeKey !== 'custom';
  renderThemes();
  // în timpul redării: o reiau de unde era, cu tema nouă (imagine și sunet)
  if (playing) {
    pause();
    void togglePlay();
  } else refresh();
};
$('#cFont').innerHTML = Object.keys(HEAD_FONTS).map((f) => `<option>${f}</option>`).join('');
for (const id of ['cBg', 'cInk', 'cAcc', 'cFont', 'cTrans', 'cPace', 'cCard']) {
  $('#' + id).addEventListener('input', () => {
    if (id === 'cTrans') THEMES.custom.style = undefined;
    readCustomTheme();
    renderThemes();
    refresh();
  });
}

/* ---------- muzică ---------- */
const musInput = $<HTMLInputElement>('#mus');
$('#musBtn').onclick = () => musInput.click();
musInput.onchange = async () => {
  const f = musInput.files?.[0];
  musInput.value = '';
  if (!f) return;
  $('#musName').textContent = tr('Se încarcă…');
  try {
    if (playing) pause();
    music = await decodeAudioFile(f);
    musicId++;
    $('#musName').textContent = `${f.name} · ${mmss(music.duration)}`;
    $('#musX').hidden = false;
  } catch {
    music = null;
    musicId++;
    $('#musName').textContent = tr('Fișierul audio nu poate fi citit.');
  }
};
$('#musX').onclick = () => {
  if (playing) pause();
  music = null;
  musicId++;
  $('#musName').textContent = '';
  $('#musX').hidden = true;
};

for (const id of ['sfxOn', 'scoreOn']) $('#' + id).addEventListener('change', () => playing && pause());

/* ---------- AI ---------- */
$('#aiTxt').onclick = async () => {
  const d = readListing();
  const list = photos.length ? photos : samples;
  const btn = $<HTMLButtonElement>('#aiTxt');
  btn.disabled = true;
  $('#aiMsg').textContent = tr('Se scriu textele…');
  try {
    const data = {
      tranzactie: d.rent ? 'închiriere' : 'vânzare', tip: d.type, oras: d.city, zona: d.zone, pret: `${d.price} ${d.cur}`,
      publicat_de: { agency: 'agenție imobiliară', agent: 'agent imobiliar', owner: 'proprietar (fără agenție)' }[d.seller],
      suprafata: d.area, camere: d.rooms, etaj: d.floor, an: d.year, dotari: d.feat, descriere: d.desc,
    };
    const j = await askJSON<{ hook?: string; captions?: string[]; post?: string }>(
      `Ești copywriter imobiliar pentru TikTok în România. Date despre imobil (JSON): ${JSON.stringify(data)}
Scrie în ${getLang() === 'en' ? 'engleză (English, pentru un public internațional; folosește termeni imobiliari uzuali în engleză)' : 'română'}, fără emoji în hook și captions. Răspunde DOAR cu JSON valid de forma:
{"hook":"titlu de deschidere, max 5 cuvinte, atrăgător","captions":[exact ${list.length} texte scurte, max 5 cuvinte fiecare, câte unul pentru fiecare poză în ordine; nu ghici camera din poză, folosește atuurile din date],"post":"descriere pentru postarea TikTok, 2-3 propoziții, cu un apel la acțiune, apoi 6-8 hashtag-uri relevante în ${getLang() === 'en' ? 'engleză' : 'română'}"}`,
    );
    if (j.hook) $<HTMLInputElement>('#hook').value = j.hook;
    (j.captions ?? []).forEach((c, i) => {
      if (list[i] && !list[i].cap) list[i].cap = String(c);
    });
    if (photos.length) renderPhotos();
    if (j.post) {
      $<HTMLTextAreaElement>('#post').value = j.post;
      $('#postBox').hidden = false;
    }
    $('#aiMsg').textContent = tr('Gata. Poți edita orice text.');
    refresh();
  } catch (e) {
    const code = (e as { code?: string })?.code;
    $('#aiMsg').textContent =
      tr(code === 'rate_limited' ? 'Prea multe cereri, încearcă peste un minut.' : code === 'not_granted' ? 'AI nu e disponibil aici.' : 'Nu am putut genera textele. Încearcă din nou.');
  }
  btn.disabled = false;
};

/** Numele temelor animate pe care le poate prelua „Temă proprie”. */
const STYLE_NAMES: Record<string, string> = { halloween: 'Halloween', xmas: 'Crăciun', newyear: 'Revelion', love: 'Valentine', spring: 'Primăvară', easter: 'Paște', summer: 'Vară', autumn: 'Toamnă', blackfriday: 'Black Friday', space: 'Orbită', cinema: 'Cinematic' };

/** Pune valorile în controalele temei proprii și redesenează. */
function applyCustom(v: { bg?: string; ink?: string; acc?: string; head?: string; trans?: string; pace?: string; card?: boolean; music?: string; style?: string }) {
  const hex = (x: unknown): x is string => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
  const set = (id: string, x: string) => ($<HTMLInputElement>('#' + id).value = x);
  const transitions = [...$<HTMLSelectElement>('#cTrans').options].map((o) => o.value);
  if (hex(v.bg)) set('cBg', v.bg);
  if (hex(v.ink)) set('cInk', v.ink);
  if (hex(v.acc)) set('cAcc', v.acc);
  if (typeof v.head === 'string' && HEAD_FONTS[v.head]) set('cFont', v.head);
  if (transitions.includes(String(v.trans))) set('cTrans', String(v.trans));
  if (['1.7', '2.5', '3.2'].includes(String(v.pace))) set('cPace', String(v.pace));
  if (typeof v.card === 'boolean') $<HTMLInputElement>('#cCard').checked = v.card;
  THEMES.custom.music = v.music;
  THEMES.custom.style = v.style && v.style in STYLE_NAMES ? (v.style as Theme['style']) : undefined;
  readCustomTheme();
  renderThemes();
  refresh();
}

$('#aiTheme').onclick = async () => {
  const q = val('cdesc');
  if (!q) {
    $('#aiThemeMsg').textContent = tr('Scrie întâi o descriere.');
    return;
  }
  // fără AI: cuvinte-cheie din descriere
  if (!aiAvailable()) {
    const g = guessTheme(q);
    applyCustom(g);
    const full = g.style && tr(STYLE_NAMES[g.style]);
    $('#aiThemeMsg').textContent = full
      ? tr('Am aplicat tema animată {name}, cu decorul, tranzițiile și sunetele ei{plus}. Poți schimba culorile mai jos; dacă alegi altă tranziție, decorul se oprește.', {
          name: full,
          plus: g.found.length > 1 ? tr(' (plus: {x})', { x: g.found.slice(1).join(', ') }) : '',
        })
      : g.guessed
      ? tr('N-am recunoscut cuvintele, așa că am ales o atmosferă: {x}. Încearcă și Halloween, Crăciun, vară, retro, neon, elegant, romantic, înfricoșător sau culori.', { x: g.found[0] })
      : tr('Am aplicat: {x}. O poți ajusta mai jos.', { x: g.found.join(', ') });
    return;
  }
  const btn = $<HTMLButtonElement>('#aiTheme');
  btn.disabled = true;
  $('#aiThemeMsg').textContent = tr('Se creează tema…');
  try {
    const fonts = Object.keys(HEAD_FONTS).join(', ');
    const transitions = [...$<HTMLSelectElement>('#cTrans').options].map((o) => o.value);
    const j = await askJSON<Record<string, unknown>>(
      `Ești designer de video pentru TikTok imobiliar. Din descrierea utilizatorului: "${q}", alege parametrii unei teme. Răspunde DOAR cu JSON valid: {"bg":"#rrggbb culoare de fundal","ink":"#rrggbb text, contrast puternic cu bg","acc":"#rrggbb accent, distinct de bg","head":"unul din: ${fonts}","trans":"unul din: ${transitions.join(', ')} (drop = cădere, blade = lamă pe diagonală, blinds = jaluzele, flip = plăci care se întorc, slit = fantă de lumină, warp = hiperspațiu, splat = bulgăre de zăpadă, bats = lilieci, burst = artificii, heart = inimă, leaves = frunze, petals = petale, wave = val, tear = hârtie ruptă, crack = ou crăpat)","pace":"unul din: 1.7, 2.5, 3.2 (rapid, normal, lent)","card":true sau false}`,
    );
    applyCustom({ ...j, card: !!j.card } as Parameters<typeof applyCustom>[0]);
    $('#aiThemeMsg').textContent = tr('Tema e gata, o poți ajusta mai jos.');
  } catch {
    const g = guessTheme(q);
    applyCustom(g);
    $('#aiThemeMsg').textContent = tr('AI-ul nu a răspuns; am aplicat după cuvinte-cheie: {x}.', { x: g.found.join(', ') });
  }
  btn.disabled = false;
};

$('#copyPost').onclick = async () => {
  try {
    await navigator.clipboard.writeText(val('post'));
    $('#copyMsg').textContent = tr('Copiat.');
  } catch {
    $<HTMLTextAreaElement>('#post').select();
    $('#copyMsg').textContent = tr('Selectat, apasă Ctrl+C.');
  }
};

/* ---------- cine publică ---------- */
// [eticheta câmpului, sugestia gri din câmpul gol]
const SELLER_LABEL: Record<Seller, [string, string]> = {
  agency: ['Nume agenție', 'ex. Agenția Exemplu'],
  agent: ['Nume agent', 'ex. Andrei Popescu'],
  owner: ['Numele tău', 'ex. Maria Ionescu'],
};
function syncSeller() {
  const [label, ph] = SELLER_LABEL[val('seller') as Seller];
  $('#agentLbl').textContent = tr(label);
  $<HTMLInputElement>('#agent').placeholder = tr(ph);
}
$('#seller').addEventListener('change', syncSeller);
syncSeller();

/* ---------- limbă ---------- */
// Datele de exemplu din formular, în ambele limbi: la schimbarea limbii se traduc doar dacă n-au fost modificate.
const SAMPLE_TEXT: Record<string, Record<Lang, string>> = {
  hook: { ro: 'Apartament nou, 3 camere', en: 'New 3-room apartment' },
  feat: { ro: 'Parcare subterană, Balcon 9 m², Centrală proprie, Lângă parc', en: 'Underground parking, 9 m² balcony, Own central heating, Next to a park' },
  desc: {
    ro: 'Apartament luminos, decomandat, mobilat modern, cu vedere spre parc. Bloc nou cu lift, la 5 minute de Iulius Mall.',
    en: 'Bright apartment with separate rooms, modern furniture and a view of the park. New building with an elevator, 5 minutes from Iulius Mall.',
  },
};

function onLangChange(prev: Lang) {
  const now = getLang();
  for (const [id, v] of Object.entries(SAMPLE_TEXT)) {
    const el = $<HTMLInputElement>('#' + id);
    if (el.value === v[prev]) el.value = v[now];
  }
  for (const id of ['aiMsg', 'aiThemeMsg', 'copyMsg', 'dlMsg', 'genMsg']) $('#' + id).textContent = '';
  $('#aiTheme').textContent = tr(aiAvailable() ? 'Creează tema cu AI' : 'Aplică descrierea');
  syncSeller();
  renderThemes();
  renderPhotos();
  if (playing) pause();
  refresh();
}

/* ---------- pornire ---------- */
initLang(onLangChange);
$('#details').addEventListener('input', refresh);
renderThemes();
renderPhotos();
rebuild();
drawAt(1.4);
syncTime();
void loadThemeFonts(tl.theme).then(() => !playing && drawAt(cur || 1.4));
void document.fonts.ready.then(() => !playing && drawAt(cur || 1.4));
void ready.then(() => {
  if (aiAvailable()) {
    $('#aiBox').hidden = false;
    $('#aiTheme').textContent = tr('Creează tema cu AI');
  }
});

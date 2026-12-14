import './style.css';
import {
  FrameRenderer, HEAD_FONTS, THEMES, buildTimeline, decodeAudioFile, exportVideo, loadThemeFonts, mmss, samplePhotos,
  type ExportResult, type Listing, type Seller, type Photo, type Theme, type Timeline, type Transition,
} from '../engine';
import { aiAvailable, askJSON, ready, saveFile } from './platform';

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
function readListing(): Listing {
  const type = val('type');
  const rooms = val('rooms');
  return {
    rent: val('deal') === 'Închiriere',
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
    hook: val('hook') || [type, rooms && !/Garsonier|Teren/.test(type) ? `${rooms} camere` : ''].filter(Boolean).join(' '),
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

let actx: AudioContext | null = null;
let audioNode: AudioBufferSourceNode | null = null;
function startPreviewAudio(at: number) {
  if (!music) return;
  actx ??= new AudioContext();
  void actx.resume();
  const src = actx.createBufferSource();
  src.buffer = music;
  src.loop = true;
  const gain = actx.createGain();
  const now = actx.currentTime;
  const left = tl.total - at;
  gain.gain.setValueAtTime(0.9, now);
  if (left > 1.6) gain.gain.setValueAtTime(0.9, now + left - 1.6);
  gain.gain.linearRampToValueAtTime(0, now + Math.max(0.05, left));
  src.connect(gain).connect(actx.destination);
  src.start(0, at % music.duration);
  audioNode = src;
}
function stopPreviewAudio() {
  try {
    audioNode?.stop();
  } catch {
    /* deja oprit */
  }
  audioNode = null;
}

function pause() {
  playing = false;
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
  $('#play').textContent = '❚❚';
  const t0 = performance.now() - cur * 1000;
  startPreviewAudio(cur);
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
  msg.textContent = 'Se generează…';
  const started = performance.now();
  try {
    result = await exportVideo(tl, music, (f) => {
      bar.style.width = `${f * 100}%`;
    });
    const secs = ((performance.now() - started) / 1000).toFixed(1);
    const mb = (result.blob.size / 1048576).toFixed(1);
    msg.textContent = `Gata în ${secs} s: ${mmss(tl.total)} · ${mb} MB · ${result.ext.toUpperCase()} 1080×1920`;
    if (result.method === 'realtime') msg.textContent += ' (mod compatibilitate)';
    const out = $<HTMLVideoElement>('#out');
    if (out.src) URL.revokeObjectURL(out.src);
    out.src = URL.createObjectURL(result.blob);
    $('#res').hidden = false;
    $('#dlMsg').textContent = '';
  } catch (e) {
    msg.textContent = `Nu am putut genera video-ul: ${(e as Error).message}`;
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
    const r = await saveFile(result.blob, `video-imobil.${result.ext}`);
    $('#dlMsg').textContent = r === 'saved' ? 'Salvat.' : 'Descărcare anulată.';
  } catch (e) {
    $('#dlMsg').textContent = (e as Error).message;
  }
};

/* ---------- poze ---------- */
async function addFiles(list: FileList | File[]) {
  const files = [...list].filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - photos.length);
  if (!files.length) return;
  $('#pinfo').textContent = 'Se încarcă pozele…';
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
      (p, i) => `<li data-i="${i}"><div class="pimg"><img src="${p.url}" alt="Poza ${i + 1}" draggable="false"><span class="grip" title="Trage pentru a muta" aria-hidden="true">⠿</span><span class="pn">${i + 1}</span></div><input class="cap" data-i="${i}" placeholder="Text pe poză" value="${esc(p.cap)}" aria-label="Text pe poza ${i + 1}"><div class="pb"><button data-a="l" data-i="${i}" aria-label="Mută mai devreme">←</button><button data-a="r" data-i="${i}" aria-label="Mută mai târziu">→</button><button data-a="x" data-i="${i}" aria-label="Șterge poza">×</button></div></li>`,
    )
    .join('');
  const n = photos.length;
  $('#pinfo').textContent = n
    ? `${n} ${n === 1 ? 'poză' : 'poze'} · ${n >= MAX_PHOTOS ? `ai atins limita de ${MAX_PHOTOS}` : `poți adăuga până la ${MAX_PHOTOS}`}. Pozele fără text primesc automat camerele, suprafața și dotările.`
    : 'Până încarci pozele tale, previzualizarea folosește 4 imagini de exemplu.';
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
    .map(([k, t]) => `<button class="th" data-k="${k}" aria-pressed="${k === themeKey}">${swatch(t)}<strong>${esc(t.name)}</strong><small>${esc(t.desc)}</small></button>`)
    .join('');
}
$('#themes').onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.th');
  if (!b) return;
  themeKey = b.dataset.k!;
  $('#customBox').hidden = themeKey !== 'custom';
  renderThemes();
  refresh();
};
$('#cFont').innerHTML = Object.keys(HEAD_FONTS).map((f) => `<option>${f}</option>`).join('');
for (const id of ['cBg', 'cInk', 'cAcc', 'cFont', 'cTrans', 'cPace', 'cCard']) {
  $('#' + id).addEventListener('input', () => {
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
  $('#musName').textContent = 'Se încarcă…';
  try {
    if (playing) pause();
    music = await decodeAudioFile(f);
    $('#musName').textContent = `${f.name} · ${mmss(music.duration)}`;
    $('#musX').hidden = false;
  } catch {
    music = null;
    $('#musName').textContent = 'Fișierul audio nu poate fi citit.';
  }
};
$('#musX').onclick = () => {
  if (playing) pause();
  music = null;
  $('#musName').textContent = 'Fără muzică';
  $('#musX').hidden = true;
};

/* ---------- AI ---------- */
$('#aiTxt').onclick = async () => {
  const d = readListing();
  const list = photos.length ? photos : samples;
  const btn = $<HTMLButtonElement>('#aiTxt');
  btn.disabled = true;
  $('#aiMsg').textContent = 'Se scriu textele…';
  try {
    const data = {
      tranzactie: d.rent ? 'închiriere' : 'vânzare', tip: d.type, oras: d.city, zona: d.zone, pret: `${d.price} ${d.cur}`,
      publicat_de: { agency: 'agenție imobiliară', agent: 'agent imobiliar', owner: 'proprietar (fără agenție)' }[d.seller],
      suprafata: d.area, camere: d.rooms, etaj: d.floor, an: d.year, dotari: d.feat, descriere: d.desc,
    };
    const j = await askJSON<{ hook?: string; captions?: string[]; post?: string }>(
      `Ești copywriter imobiliar pentru TikTok în România. Date despre imobil (JSON): ${JSON.stringify(data)}
Scrie în română, fără emoji în hook și captions. Răspunde DOAR cu JSON valid de forma:
{"hook":"titlu de deschidere, max 5 cuvinte, atrăgător","captions":[exact ${list.length} texte scurte, max 5 cuvinte fiecare, câte unul pentru fiecare poză în ordine; nu ghici camera din poză, folosește atuurile din date],"post":"descriere pentru postarea TikTok, 2-3 propoziții, cu un apel la acțiune, apoi 6-8 hashtag-uri relevante în română"}`,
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
    $('#aiMsg').textContent = 'Gata. Poți edita orice text.';
    refresh();
  } catch (e) {
    const code = (e as { code?: string })?.code;
    $('#aiMsg').textContent =
      code === 'rate_limited' ? 'Prea multe cereri, încearcă peste un minut.' : code === 'not_granted' ? 'AI nu e disponibil aici.' : 'Nu am putut genera textele. Încearcă din nou.';
  }
  btn.disabled = false;
};

$('#aiTheme').onclick = async () => {
  const q = val('cdesc');
  if (!q) {
    $('#aiThemeMsg').textContent = 'Scrie întâi o descriere.';
    return;
  }
  const btn = $<HTMLButtonElement>('#aiTheme');
  btn.disabled = true;
  $('#aiThemeMsg').textContent = 'Se creează tema…';
  try {
    const fonts = Object.keys(HEAD_FONTS).join(', ');
    const j = await askJSON<Record<string, unknown>>(
      `Ești designer de video pentru TikTok imobiliar. Din descrierea utilizatorului: "${q}", alege parametrii unei teme. Răspunde DOAR cu JSON valid: {"bg":"#rrggbb culoare de fundal","ink":"#rrggbb text, contrast puternic cu bg","acc":"#rrggbb accent, distinct de bg","head":"unul din: ${fonts}","trans":"unul din: fade, slide, zoom, flash","pace":"unul din: 1.7, 2.5, 3.2 (rapid, normal, lent)","card":true sau false}`,
    );
    const hex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    const set = (id: string, v: string) => ($<HTMLInputElement>('#' + id).value = v);
    if (hex(j.bg)) set('cBg', j.bg);
    if (hex(j.ink)) set('cInk', j.ink);
    if (hex(j.acc)) set('cAcc', j.acc);
    if (typeof j.head === 'string' && HEAD_FONTS[j.head]) set('cFont', j.head);
    if (['fade', 'slide', 'zoom', 'flash'].includes(String(j.trans))) set('cTrans', String(j.trans));
    if (['1.7', '2.5', '3.2'].includes(String(j.pace))) set('cPace', String(j.pace));
    $<HTMLInputElement>('#cCard').checked = !!j.card;
    readCustomTheme();
    renderThemes();
    refresh();
    $('#aiThemeMsg').textContent = 'Tema e gata, o poți ajusta mai jos.';
  } catch {
    $('#aiThemeMsg').textContent = 'Nu am putut crea tema. Alege manual culorile.';
  }
  btn.disabled = false;
};

$('#copyPost').onclick = async () => {
  try {
    await navigator.clipboard.writeText(val('post'));
    $('#copyMsg').textContent = 'Copiat.';
  } catch {
    $<HTMLTextAreaElement>('#post').select();
    $('#copyMsg').textContent = 'Selectat, apasă Ctrl+C.';
  }
};

/* ---------- cine publică ---------- */
// [eticheta câmpului, numele de exemplu]
const SELLER_LABEL: Record<Seller, [string, string]> = {
  agency: ['Nume agenție', 'Agenția Exemplu'],
  agent: ['Nume agent', 'Andrei Popescu'],
  owner: ['Numele tău', 'Maria Ionescu'],
};
const EXAMPLE_NAMES = Object.values(SELLER_LABEL).map(([, ex]) => ex);
function syncSeller() {
  const [label, ex] = SELLER_LABEL[val('seller') as Seller];
  const name = $<HTMLInputElement>('#agent');
  $('#agentLbl').textContent = label;
  name.placeholder = `ex. ${ex}`;
  // Numele de exemplu se schimbă odată cu rolul; un nume scris de utilizator rămâne neatins.
  if (EXAMPLE_NAMES.includes(name.value.trim())) name.value = ex;
}
$('#seller').addEventListener('change', syncSeller);
syncSeller();

/* ---------- pornire ---------- */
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
    $('#aiTheme').hidden = false;
  }
});

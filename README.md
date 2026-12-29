# Promovare imobiliară: generator video TikTok

Platformă în care proprietarul sau agentul imobiliar completează detaliile unui imobil, încarcă pozele, alege o temă și primește automat un video vertical MP4 (9:16, 1080×1920) pentru TikTok, Instagram Reels și YouTube Shorts.

Totul rulează în browserul utilizatorului: nu există server de randare și nu există costuri de găzduire.

## Limbă

Interfața și textele din video sunt în română sau engleză, după comutatorul RO / EN din antet.
Limba aleasă se păstrează în browser; `?lang=en` în adresă deschide direct varianta în engleză.
Traducerile sunt în `src/engine/i18n.ts` (cheia e textul în română).

*In English:* a free, open-source generator of vertical (9:16) real estate videos for TikTok, Reels and Shorts,
rendered entirely in the browser. Use the RO / EN switch in the header, or open the site with `?lang=en`.

## Pornire

Ai nevoie de [Node.js](https://nodejs.org) 20 sau mai nou.

```bash
npm install
npm run dev          # server local cu reîncărcare automată: http://localhost:5173
npm run build        # site static în dist/
npm run build:single # un singur fișier HTML în dist-single/ (pentru artifact-ul de pe claude.ai)
```

## Structură

```
index.html              # structura paginii
src/
  engine/               # motorul video, fără nicio legătură cu interfața
    types.ts            # tipurile: Listing, Photo, Theme, Scene, Timeline
    themes.ts           # temele (Dinamic, Lux, Cozy, Minimal, Viral, Temă proprie)
    timeline.ts         # construiește succesiunea de scene din date
    scenes.ts           # desenează fiecare scenă și tranzițiile (FrameRenderer)
    export.ts           # export MP4: WebCodecs (rapid) sau MediaRecorder (rezervă)
    audio.ts            # muzica: decodare, repetare, fade-out
    samples.ts          # imagini de exemplu până se încarcă pozele reale
    util.ts             # text, Ken Burns, gradienturi, forme
  app/                  # interfața
    main.ts             # formular, poze, teme, previzualizare, export
    platform.ts         # descărcare + AI (claude.ai sau endpoint propriu)
    style.css
```

## Cum funcționează exportul

1. **WebCodecs (Chrome, Edge, Safari 16.4+, Firefox 130+)**: fiecare cadru se desenează pe canvas și se codează H.264 cu [Mediabunny](https://mediabunny.dev). Nu depinde de ceasul real, așa că un clip de 20 s se generează de obicei în câteva secunde. Audio-ul e AAC; dacă browserul nu are encoder AAC, se încarcă unul în WebAssembly (`@mediabunny/aac-encoder`, doar la nevoie).
2. **MediaRecorder (rezervă)**: pentru browserele fără WebCodecs. Înregistrează în timp real, iar fișierul poate ieși WebM.

## AI (texte și temă proprie)

- Pe claude.ai, ca artifact, AI-ul merge direct prin Claude.
- Pe site-ul propriu, setează `VITE_AI_ENDPOINT` (într-un fișier `.env`) spre o funcție serverless care primește `{ "prompt": "..." }` și întoarce `{ "text": "..." }`. Cheia API (de ex. Gemini, care are nivel gratuit) stă în funcția serverless, niciodată în pagină.

## Publicare gratuită pe GitHub Pages

Workflow-ul din `.github/workflows/deploy.yml` construiește și publică site-ul la fiecare push pe `main`. Activare, o singură dată: **Settings → Pages → Source: GitHub Actions**. Site-ul apare la `https://<utilizator>.github.io/promovare-imobiliara/`.

## Plan

- [x] Prototip (un fișier HTML)
- [x] Proiect Vite + TypeScript, motor separat de interfață
- [x] Export rapid MP4 prin WebCodecs, cu audio AAC
- [ ] Funcție serverless pentru AI (Gemini, nivel gratuit)
- [ ] Conturi și salvarea anunțurilor (Supabase)
- [ ] Voce generată (text-to-speech)
- [ ] Mai multe teme și formate (pătrat 1:1 pentru Facebook)
- [ ] Monetizare: abonament pentru agenții, teme premium, fără watermark

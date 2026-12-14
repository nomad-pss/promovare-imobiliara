# Promovare imobiliară: generator video TikTok

Platformă în care proprietarul sau agentul imobiliar completează detaliile unui imobil, încarcă pozele, alege o temă și primește automat un video vertical (9:16, 1080×1920) pentru TikTok, Instagram Reels și YouTube Shorts.

## Stadiu actual: prototip (`prototip/index.html`)

Un singur fișier HTML, fără server și fără dependențe. Randarea video se face direct în browserul utilizatorului (Canvas + MediaRecorder).

Funcții:
- formular cu detaliile imobilului (tranzacție, tip, oraș, zonă, preț, suprafață, camere, etaj, an, dotări, telefon, agent)
- încărcare de până la 20 de poze (drag & drop), cu reordonare și text pe fiecare poză
- 5 teme predefinite (Dinamic, Lux, Cozy, Minimal, Viral) și temă proprie (culori, font, tranziții, ritm)
- structura video-ului: intro „DE VÂNZARE” → poze cu efect Ken Burns și texte animate → cifre-cheie → preț animat (cu €/m²) → final cu contact
- muzică opțională din MP3, cu fade-out la final
- export MP4 (Chrome, Edge, Safari) sau WebM (Firefox)
- texte și teme generate cu AI (doar în versiunea publicată pe claude.ai)

### Rulare locală

Deschide `prototip/index.html` în Chrome. Atât.

Sau, cu un server local:

```bash
npx serve prototip
```

### Limitări cunoscute
- Înregistrarea se face în timp real: un video de 20 s durează 20 s să se genereze, iar tab-ul trebuie să rămână vizibil.
- Pe Firefox ieșirea e WebM.
- Pozele orizontale se decupează pentru formatul vertical.

## Plan (roadmap)

1. **Structurare proiect**: Vite + TypeScript, motorul video separat (`engine/`) de interfață (`app/`), temele ca fișiere JSON.
2. **Randare mai rapidă**: WebCodecs + mp4-muxer (randare mai rapidă decât timpul real, MP4 peste tot).
3. **Backend gratuit**: Supabase (conturi, salvarea anunțurilor, stocarea pozelor).
4. **AI**: texte de vânzare și teme personalizate prin Gemini API (nivel gratuit), voce opțională (Piper TTS).
5. **Hosting**: Vercel sau Cloudflare Pages (gratuit).
6. **Monetizare** (mai târziu): abonament pentru agenții, video-uri fără watermark, teme premium.

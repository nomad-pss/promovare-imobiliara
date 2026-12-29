/**
 * Legătura cu mediul în care rulează pagina.
 *
 * - Pe claude.ai (ca artifact): descărcarea trece prin capabilitatea `downloads`, iar AI-ul prin `sample`.
 * - Pe site-ul propriu: descărcarea e un link normal, iar AI-ul merge doar dacă e configurat
 *   `VITE_AI_ENDPOINT` (o funcție serverless care primește `{ prompt }` și întoarce `{ text }`).
 */

import { tr } from '../engine/i18n';

type Use = (name: string) => Promise<unknown>;
const claudeUse: Use | undefined = (window as unknown as { claude?: { use?: Use } }).claude?.use;

interface Downloads {
  save(req: { filename: string; data: Blob }): Promise<unknown>;
}
type Sample = ((input: string) => Promise<{ text: string }>) & { json?: (input: string) => Promise<unknown> };

let downloads: Downloads | null = null;
let sample: Sample | null = null;

export const ready: Promise<void> = (async () => {
  if (!claudeUse) return;
  try {
    downloads = (await claudeUse('downloads')) as Downloads | null;
  } catch {
    /* indisponibil */
  }
  try {
    sample = (await claudeUse('sample')) as Sample | null;
  } catch {
    /* indisponibil */
  }
})();

const AI_ENDPOINT: string | undefined = import.meta.env.VITE_AI_ENDPOINT;

export const aiAvailable = () => !!sample || !!AI_ENDPOINT;

/** Trimite un prompt și întoarce un obiect JSON din răspuns. */
export async function askJSON<T>(prompt: string): Promise<T> {
  let text: string;
  if (sample) {
    if (sample.json) {
      try {
        return (await sample.json(prompt)) as T;
      } catch (e) {
        if ((e as { code?: string })?.code === 'not_granted') throw e;
      }
    }
    text = (await sample(prompt)).text;
  } else if (AI_ENDPOINT) {
    const r = await fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
    if (!r.ok) throw new Error(`AI: ${r.status}`);
    text = ((await r.json()) as { text: string }).text;
  } else {
    throw new Error(tr('AI nu e configurat.'));
  }
  const m = text.match(/\{[\s\S]*\}/);
  return JSON.parse(m ? m[0] : text) as T;
}

/** Salvează fișierul: prin claude.ai dacă rulăm acolo, altfel printr-un link de descărcare. */
export async function saveFile(blob: Blob, filename: string): Promise<'saved' | 'declined'> {
  if (downloads) {
    try {
      await downloads.save({ filename, data: blob });
      return 'saved';
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'declined') return 'declined';
      if (code === 'rate_limited') throw new Error(tr('Încearcă din nou peste câteva secunde.'));
      throw new Error(tr('Nu s-a putut salva aici. Deschide pagina pe calculator, în browser.'));
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'saved';
}

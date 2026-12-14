const SAMPLE_RATE = 48000;

/** Decodează un fișier audio (MP3, WAV, OGG…) într-un AudioBuffer. */
export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, SAMPLE_RATE, SAMPLE_RATE);
  return ctx.decodeAudioData(await file.arrayBuffer());
}

/**
 * Pregătește coloana sonoră exact cât video-ul: muzica se repetă dacă e prea scurtă,
 * iar ultimele 1,6 secunde se sting treptat.
 */
export async function renderSoundtrack(music: AudioBuffer, total: number, volume = 0.9): Promise<AudioBuffer> {
  const length = Math.ceil(total * SAMPLE_RATE);
  const ctx = new OfflineAudioContext(2, length, SAMPLE_RATE);
  const src = ctx.createBufferSource();
  src.buffer = music;
  src.loop = true;
  const gain = ctx.createGain();
  const fade = Math.min(1.6, total / 3);
  gain.gain.setValueAtTime(volume, 0);
  gain.gain.setValueAtTime(volume, total - fade);
  gain.gain.linearRampToValueAtTime(0, total);
  src.connect(gain).connect(ctx.destination);
  src.start(0);
  return ctx.startRendering();
}

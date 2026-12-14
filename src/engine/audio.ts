const SAMPLE_RATE = 48000;

/** Decodează un fișier audio (MP3, WAV, OGG…) într-un AudioBuffer. */
export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, SAMPLE_RATE, SAMPLE_RATE);
  return ctx.decodeAudioData(await file.arrayBuffer());
}

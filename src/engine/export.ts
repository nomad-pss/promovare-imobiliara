import {
  AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, canEncodeAudio, canEncodeVideo,
  type AudioCodec,
} from 'mediabunny';

import { FrameRenderer } from './scenes';
import type { Timeline } from './types';
import { FPS, H, W, makeCanvas } from './util';
import { tr } from './i18n';

export interface ExportResult {
  blob: Blob;
  ext: 'mp4' | 'webm';
  /** `fast` = WebCodecs (mai rapid decât timpul real), `realtime` = MediaRecorder (rezervă). */
  method: 'fast' | 'realtime';
}

export type Progress = (fraction: number) => void;

const yieldToUI = () => new Promise<void>((r) => setTimeout(r, 0));

/** Exportă video-ul: încearcă întâi WebCodecs, apoi înregistrarea în timp real. */
/** `sound` = coloana sonoră gata făcută (vezi renderAudio), exact cât video-ul; null = fără sunet. */
export async function exportVideo(tl: Timeline, sound: AudioBuffer | null, onProgress: Progress): Promise<ExportResult> {
  const fast = await fastExportSupport(!!sound);
  if (fast) return exportFast(tl, sound, onProgress, fast.audioCodec);
  return exportRealtime(tl, sound, onProgress);
}

async function fastExportSupport(withAudio: boolean): Promise<{ audioCodec: AudioCodec | null } | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  try {
    if (!(await canEncodeVideo('avc', { width: W, height: H, quality: QUALITY_HIGH, frameRate: FPS }))) return null;
    if (!withAudio) return { audioCodec: null };
    // AAC e formatul audio acceptat peste tot (TikTok, Instagram, WhatsApp). Unele browsere
    // (ex. Firefox, Chromium pe Linux) nu au encoder AAC, așa că încărcăm unul în WebAssembly.
    if (!(await canAacEncode())) {
      try {
        const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
        registerAacEncoder();
      } catch {
        /* rămânem pe Opus */
      }
    }
    if (await canAacEncode()) return { audioCodec: 'aac' };
    if (await canEncodeAudio('opus', { numberOfChannels: 2, sampleRate: 48000, quality: QUALITY_HIGH })) return { audioCodec: 'opus' };
    return null;
  } catch {
    return null;
  }
}

const canAacEncode = () => canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, quality: QUALITY_HIGH });

/** Randare cadru cu cadru prin WebCodecs, direct în MP4 (H.264). Nu depinde de ceasul real. */
async function exportFast(tl: Timeline, sound: AudioBuffer | null, onProgress: Progress, audioCodec: AudioCodec | null): Promise<ExportResult> {
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d')!;
  const renderer = new FrameRenderer();

  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY_HIGH, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: FPS });
  let audio: AudioBufferSource | null = null;
  if (sound && audioCodec) {
    audio = new AudioBufferSource({ codec: audioCodec, quality: QUALITY_HIGH });
    output.addAudioTrack(audio);
  }
  await output.start();

  const frames = Math.round(tl.total * FPS);
  for (let i = 0; i < frames; i++) {
    const t = Math.min(i / FPS, tl.total - 0.001);
    renderer.draw(ctx, tl, t);
    await video.add(i / FPS, 1 / FPS);
    if (i % 6 === 0) {
      onProgress((i / frames) * 0.95);
      await yieldToUI();
    }
  }
  video.close();

  if (audio && sound) {
    await audio.add(sound);
    audio.close();
  }
  await output.finalize();
  onProgress(1);
  const buf = output.target.buffer;
  if (!buf) throw new Error('Exportul nu a produs date.');
  return { blob: new Blob([buf], { type: 'video/mp4' }), ext: 'mp4', method: 'fast' };
}

const RECORDER_TYPES = [
  'video/mp4;codecs=avc1.640028,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

/** Rezervă pentru browserele fără WebCodecs: înregistrează canvas-ul în timp real cu MediaRecorder. */
async function exportRealtime(tl: Timeline, sound: AudioBuffer | null, onProgress: Progress): Promise<ExportResult> {
  if (typeof MediaRecorder === 'undefined') throw new Error(tr('Browserul nu poate genera video. Încearcă Chrome, Edge sau Safari recent.'));
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d')!;
  const renderer = new FrameRenderer();
  const mime = RECORDER_TYPES.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
  const stream = canvas.captureStream(FPS);

  let actx: AudioContext | null = null;
  let src: AudioBufferSourceNode | null = null;
  if (sound) {
    actx = new AudioContext();
    const dest = actx.createMediaStreamDestination();
    src = actx.createBufferSource();
    src.buffer = sound;
    src.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  }

  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 9e6 } : { videoBitsPerSecond: 9e6 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise((r) => (rec.onstop = r));

  renderer.draw(ctx, tl, 0);
  rec.start(250);
  await actx?.resume();
  src?.start();
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= tl.total) {
        renderer.draw(ctx, tl, tl.total - 0.001);
        done();
        return;
      }
      renderer.draw(ctx, tl, t);
      onProgress(t / tl.total);
      requestAnimationFrame(loop);
    };
    loop();
  });
  await new Promise((r) => setTimeout(r, 250));
  rec.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());
  await actx?.close();
  onProgress(1);
  const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm', method: 'realtime' };
}

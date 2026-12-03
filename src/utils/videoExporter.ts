import {
  getDimensions,
  type AspectRatio,
  type BackgroundPresetId,
  type BackgroundType,
  type LyricLine,
  type LyricStyle,
  type OverlayElement,
  type ResolutionKey,
  type TimelineSegment,
} from '../types/karaoke';
import { renderKaraokeFrame } from './karaokeRenderer';
import { getEditedDuration } from './timeline';

export interface ExportVideoOptions {
  aspectRatio: AspectRatio;
  resolution: ResolutionKey;
  audioUrl: string | null;
  duration: number;
  segments: TimelineSegment[];
  lines: LyricLine[];
  style: LyricStyle;
  overlays: OverlayElement[];
  overlayMediaMap: Map<string, HTMLImageElement | HTMLVideoElement>;
  backgroundType: BackgroundType;
  backgroundPreset: BackgroundPresetId;
  backgroundImage: HTMLImageElement | null;
  backgroundVideoUrl: string | null;
  fps?: number;
  signal?: AbortSignal;
  onProgress: (progress: number, currentTime: number) => void;
}

export interface ExportVideoResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
}

export function getSupportedMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];

  for (const c of candidates) {
    if (
      typeof MediaRecorder !== 'undefined' &&
      MediaRecorder.isTypeSupported(c.mimeType)
    ) {
      return c;
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

export async function exportKaraokeVideo(
  options: ExportVideoOptions
): Promise<ExportVideoResult> {
  const {
    aspectRatio,
    resolution,
    audioUrl,
    duration,
    segments,
    lines,
    style,
    overlays,
    overlayMediaMap,
    backgroundType,
    backgroundPreset,
    backgroundImage,
    backgroundVideoUrl,
    fps = 30,
    signal,
    onProgress,
  } = options;

  const { width, height, bitrate } = getDimensions(aspectRatio, resolution);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Não foi possível inicializar o contexto Canvas 2D.');
  }

  let exportAudio: HTMLAudioElement | null = null;
  let audioCtx: AudioContext | null = null;
  let exportVideoBg: HTMLVideoElement | null = null;
  const exportOverlayVideos: HTMLVideoElement[] = [];
  const exportOverlayMap = new Map<string, HTMLImageElement | HTMLVideoElement>(
    overlayMediaMap
  );

  const cleanup = () => {
    if (exportAudio) {
      exportAudio.pause();
      exportAudio.src = '';
    }
    if (exportVideoBg) {
      exportVideoBg.pause();
      exportVideoBg.src = '';
    }
    for (const v of exportOverlayVideos) {
      v.pause();
      v.src = '';
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close();
    }
  };

  try {
    if (backgroundType === 'video' && backgroundVideoUrl) {
      exportVideoBg = document.createElement('video');
      exportVideoBg.src = backgroundVideoUrl;
      exportVideoBg.muted = true;
      exportVideoBg.loop = true;
      exportVideoBg.playsInline = true;
      exportVideoBg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        if (!exportVideoBg) return resolve();
        const onReady = () => resolve();
        exportVideoBg.addEventListener('canplay', onReady, { once: true });
        exportVideoBg.addEventListener('error', onReady, { once: true });
        exportVideoBg.load();
      });
    }

    // Prepare dedicated video elements for any video overlays
    for (const ov of overlays) {
      if (ov.type === 'video' && ov.src) {
        const v = document.createElement('video');
        v.src = ov.src;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.crossOrigin = 'anonymous';
        await new Promise<void>((resolve) => {
          v.addEventListener('canplay', () => resolve(), { once: true });
          v.addEventListener('error', () => resolve(), { once: true });
          v.load();
        });
        exportOverlayVideos.push(v);
        exportOverlayMap.set(ov.id, v);
      }
    }

    const canvasStream = canvas.captureStream(fps);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    let totalDuration = duration;

    if (audioUrl) {
      exportAudio = document.createElement('audio');
      exportAudio.src = audioUrl;
      exportAudio.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        if (!exportAudio) return resolve();
        exportAudio.addEventListener('canplaythrough', () => resolve(), {
          once: true,
        });
        exportAudio.addEventListener(
          'error',
          () => reject(new Error('Erro ao carregar o áudio para exportação.')),
          { once: true }
        );
        exportAudio.load();
      });

      if (exportAudio.duration && Number.isFinite(exportAudio.duration)) {
        totalDuration = exportAudio.duration;
      }

      audioCtx = new AudioContext();
      const source = audioCtx.createMediaElementSource(exportAudio);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
      tracks.push(...dest.stream.getAudioTracks());
    } else if (totalDuration <= 0) {
      const lastSynced = lines.reduce(
        (max, l) => Math.max(max, l.endTime ?? l.startTime ?? 0),
        0
      );
      totalDuration = Math.max(10, lastSynced + 3);
    }

    const combinedStream = new MediaStream(tracks);
    const { mimeType, extension } = getSupportedMimeType();
    const chunks: BlobPart[] = [];

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: bitrate,
    });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    const recordingDone = new Promise<ExportVideoResult>((resolve, reject) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        resolve({ blob, extension, mimeType });
      };
      recorder.onerror = () => {
        reject(new Error('Erro durante a gravação do vídeo.'));
      };
    });

    if (signal?.aborted) {
      throw new DOMException('Exportação cancelada', 'AbortError');
    }

    const activeSegments: TimelineSegment[] =
      segments.length > 0
        ? segments
        : [{ id: 'full', sourceStart: 0, sourceEnd: totalDuration }];
    const editedTotalDuration = Math.max(0.1, getEditedDuration(activeSegments));

    recorder.start(500);
    if (exportVideoBg) {
      await exportVideoBg.play().catch(() => {});
    }
    for (const v of exportOverlayVideos) {
      await v.play().catch(() => {});
    }

    let segIdx = 0;
    let accumulatedEdited = 0;
    let segStartWall = performance.now();

    if (exportAudio) {
      exportAudio.currentTime = activeSegments[0].sourceStart;
      await exportAudio.play();
    }

    await new Promise<void>((resolve, reject) => {
      let rafId = 0;

      const onAbort = () => {
        cancelAnimationFrame(rafId);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        reject(new DOMException('Exportação cancelada', 'AbortError'));
      };

      signal?.addEventListener('abort', onAbort, { once: true });

      const tick = () => {
        if (signal?.aborted) return;

        const seg = activeSegments[segIdx];
        if (!seg) {
          onProgress(100, editedTotalDuration);
          signal?.removeEventListener('abort', onAbort);
          resolve();
          return;
        }

        const sourceTime = exportAudio
          ? exportAudio.currentTime
          : seg.sourceStart + (performance.now() - segStartWall) / 1000;

        renderKaraokeFrame({
          ctx,
          width,
          height,
          currentTime: sourceTime,
          duration: totalDuration,
          lines,
          style,
          overlays,
          overlayMediaMap: exportOverlayMap,
          backgroundType,
          backgroundPreset,
          backgroundImage,
          backgroundVideo: exportVideoBg,
        });

        const currentInSeg = Math.max(0, sourceTime - seg.sourceStart);
        const editedNow = Math.min(
          editedTotalDuration,
          accumulatedEdited + currentInSeg
        );
        const pct = Math.min(99, (editedNow / editedTotalDuration) * 100);
        onProgress(pct, editedNow);

        const segFinished =
          sourceTime >= seg.sourceEnd - 0.03 ||
          Boolean(exportAudio && exportAudio.ended);

        if (segFinished) {
          accumulatedEdited += Math.max(0, seg.sourceEnd - seg.sourceStart);
          segIdx += 1;

          if (segIdx >= activeSegments.length) {
            onProgress(100, editedTotalDuration);
            signal?.removeEventListener('abort', onAbort);
            resolve();
            return;
          }

          const nextSeg = activeSegments[segIdx];
          if (exportAudio) {
            exportAudio.currentTime = nextSeg.sourceStart;
            if (exportAudio.paused) {
              void exportAudio.play().catch(() => {});
            }
          } else {
            segStartWall = performance.now();
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    const result = await recordingDone;
    cleanup();
    return result;
  } catch (err) {
    cleanup();
    throw err;
  }
}

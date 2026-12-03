import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Gauge,
  Move,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AspectRatio,
  BackgroundPresetId,
  BackgroundType,
  LyricLine,
  LyricStyle,
  NormalizedBox,
  OverlayElement,
} from '../types/karaoke';
import { renderKaraokeFrame } from '../utils/karaokeRenderer';
import { formatTimeDisplay } from '../utils/srt';

interface PreviewStageProps {
  aspectRatio: AspectRatio;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  hasAudio: boolean;
  lines: LyricLine[];
  style: LyricStyle;
  overlays: OverlayElement[];
  overlayMediaMap: Map<string, HTMLImageElement | HTMLVideoElement>;
  selectedElementId: string | null;
  backgroundType: BackgroundType;
  backgroundPreset: BackgroundPresetId;
  backgroundImage: HTMLImageElement | null;
  backgroundVideo: HTMLVideoElement | null;
  isSyncMode: boolean;
  onSelectElement: (id: string | null) => void;
  onUpdateLyricsBox: (box: NormalizedBox) => void;
  onUpdateOverlayBox: (id: string, box: NormalizedBox) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onPlaybackRateChange: (rate: number) => void;
}

type DragAction =
  | { kind: 'move'; id: string; startX: number; startY: number; orig: NormalizedBox }
  | {
      kind: 'resize';
      corner: 'nw' | 'ne' | 'sw' | 'se';
      id: string;
      startX: number;
      startY: number;
      orig: NormalizedBox;
    };

export const PreviewStage: React.FC<PreviewStageProps> = ({
  aspectRatio,
  currentTime,
  duration,
  isPlaying,
  volume,
  isMuted,
  playbackRate,
  hasAudio,
  lines,
  style,
  overlays,
  overlayMediaMap,
  selectedElementId,
  backgroundType,
  backgroundPreset,
  backgroundImage,
  backgroundVideo,
  isSyncMode,
  onSelectElement,
  onUpdateLyricsBox,
  onUpdateOverlayBox,
  onTogglePlay,
  onRestart,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onPlaybackRateChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const [showGuides, setShowGuides] = useState(true);
  const dragRef = useRef<DragAction | null>(null);

  const previewWidth = aspectRatio === '16:9' ? 1280 : 720;
  const previewHeight = aspectRatio === '16:9' ? 720 : 1280;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderKaraokeFrame({
      ctx,
      width: previewWidth,
      height: previewHeight,
      currentTime,
      duration,
      lines,
      style,
      overlays,
      overlayMediaMap,
      backgroundType,
      backgroundPreset,
      backgroundImage,
      backgroundVideo,
    });
  }, [
    previewWidth,
    previewHeight,
    currentTime,
    duration,
    lines,
    style,
    overlays,
    overlayMediaMap,
    backgroundType,
    backgroundPreset,
    backgroundImage,
    backgroundVideo,
  ]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const boxEl = stageBoxRef.current;
      if (!drag || !boxEl) return;

      const rect = boxEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      const minW = 0.08;
      const minH = 0.06;

      let next: NormalizedBox = { ...drag.orig };

      if (drag.kind === 'move') {
        next.x = Math.max(-0.1, Math.min(1 - drag.orig.width + 0.1, drag.orig.x + dx));
        next.y = Math.max(-0.1, Math.min(1 - drag.orig.height + 0.1, drag.orig.y + dy));
      } else {
        const { corner, orig } = drag;
        if (corner.includes('e')) {
          next.width = Math.max(minW, Math.min(1 - orig.x, orig.width + dx));
        }
        if (corner.includes('s')) {
          next.height = Math.max(minH, Math.min(1 - orig.y, orig.height + dy));
        }
        if (corner.includes('w')) {
          const maxDelta = orig.width - minW;
          const clampedDx = Math.max(-orig.x, Math.min(maxDelta, dx));
          next.x = orig.x + clampedDx;
          next.width = orig.width - clampedDx;
        }
        if (corner.includes('n')) {
          const maxDelta = orig.height - minH;
          const clampedDy = Math.max(-orig.y, Math.min(maxDelta, dy));
          next.y = orig.y + clampedDy;
          next.height = orig.height - clampedDy;
        }
      }

      if (drag.id === 'lyrics') {
        onUpdateLyricsBox(next);
      } else {
        onUpdateOverlayBox(drag.id, next);
      }
    };

    const onPointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onUpdateLyricsBox, onUpdateOverlayBox]);

  const startMove = (e: React.PointerEvent, id: string, orig: NormalizedBox) => {
    e.stopPropagation();
    onSelectElement(id);
    dragRef.current = {
      kind: 'move',
      id,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...orig },
    };
  };

  const startResize = (
    e: React.PointerEvent,
    id: string,
    corner: 'nw' | 'ne' | 'sw' | 'se',
    orig: NormalizedBox
  ) => {
    e.stopPropagation();
    onSelectElement(id);
    dragRef.current = {
      kind: 'resize',
      corner,
      id,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...orig },
    };
  };

  const effectiveDuration = Math.max(duration, 1);

  const interactiveBoxes: Array<{
    id: string;
    label: string;
    box: NormalizedBox;
    isLyrics?: boolean;
  }> = [
    ...overlays.map((ov) => ({
      id: ov.id,
      label: ov.name,
      box: { x: ov.x, y: ov.y, width: ov.width, height: ov.height },
    })),
    {
      id: 'lyrics',
      label: 'Bloco da Letra (Karaokê)',
      box: style.lyricsBox,
      isLyrics: true,
    },
  ];

  return (
    <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#070709] relative">
      {/* Sync Mode Banner */}
      {isSyncMode && (
        <div className="bg-violet-600/20 border-b border-violet-500/30 px-4 py-1.5 flex items-center justify-center gap-3 text-xs text-violet-200">
          <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <span>
            <strong>Modo Sincronização Ativo:</strong> Dê Play e pressione{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-[11px] text-amber-300">
              ESPAÇO
            </kbd>{' '}
            para marcar cada linha no tempo da música
          </span>
        </div>
      )}

      {/* Canvas Container */}
      <div
        className="flex-1 min-h-0 p-4 md:p-6 flex items-center justify-center overflow-hidden"
        onClick={() => onSelectElement(null)}
      >
        <div
          ref={stageBoxRef}
          className={`relative rounded-xl overflow-hidden shadow-2xl shadow-black/80 border border-zinc-800/90 bg-black flex items-center justify-center transition-all duration-300 ${
            aspectRatio === '16:9'
              ? 'w-full max-w-4xl aspect-video max-h-full'
              : 'h-full max-h-[680px] aspect-[9/16] max-w-full'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={previewWidth}
            height={previewHeight}
            className="w-full h-full object-contain block pointer-events-none"
          />

          {/* Interactive Freeform Drag & Resize Overlay */}
          {showGuides && (
            <div className="absolute inset-0">
              {interactiveBoxes.map(({ id, label, box, isLyrics }) => {
                const isSelected = selectedElementId === id;
                return (
                  <div
                    key={id}
                    onPointerDown={(e) => startMove(e, id, box)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectElement(id);
                    }}
                    style={{
                      left: `${box.x * 100}%`,
                      top: `${box.y * 100}%`,
                      width: `${box.width * 100}%`,
                      height: `${box.height * 100}%`,
                    }}
                    className={`absolute cursor-move transition-colors ${
                      isSelected
                        ? 'border-2 border-violet-400 bg-violet-500/5 shadow-[0_0_0_1px_rgba(0,0,0,0.4)]'
                        : 'border border-dashed border-white/15 hover:border-white/45'
                    }`}
                  >
                    {isSelected && (
                      <>
                        {/* Label Pill */}
                        <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-violet-600 text-white text-[10px] font-semibold whitespace-nowrap flex items-center gap-1 shadow-md pointer-events-none">
                          <Move className="w-2.5 h-2.5" />
                          <span>{label}</span>
                        </div>

                        {/* 4 Corner Resize Handles */}
                        <div
                          onPointerDown={(e) => startResize(e, id, 'nw', box)}
                          className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-violet-600 cursor-nwse-resize shadow"
                        />
                        <div
                          onPointerDown={(e) => startResize(e, id, 'ne', box)}
                          className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-violet-600 cursor-nesw-resize shadow"
                        />
                        <div
                          onPointerDown={(e) => startResize(e, id, 'sw', box)}
                          className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-violet-600 cursor-nesw-resize shadow"
                        />
                        <div
                          onPointerDown={(e) => startResize(e, id, 'se', box)}
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-violet-600 cursor-nwse-resize shadow"
                        />
                      </>
                    )}
                    {!isSelected && isLyrics && (
                      <div className="sr-only">{label}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Top Badges */}
          <div className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm border border-white/10 text-[10px] font-mono text-zinc-300 pointer-events-none">
            {aspectRatio} • Prévia
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowGuides((g) => !g);
            }}
            className="absolute top-3 right-3 px-2 py-1 rounded-md bg-black/65 hover:bg-black/85 backdrop-blur-sm border border-white/10 text-[10px] font-medium text-zinc-200 flex items-center gap-1 cursor-pointer"
            title={showGuides ? 'Ocultar guias de edição' : 'Mostrar guias de edição'}
          >
            {showGuides ? (
              <>
                <Eye className="w-3 h-3 text-violet-400" />
                <span>Guias</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3 h-3 text-zinc-400" />
                <span>Limpo</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Transport & Timeline Controls */}
      <div className="shrink-0 border-t border-zinc-800/80 bg-zinc-950/90 px-4 py-3 space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-zinc-400 w-16 text-right shrink-0">
            {formatTimeDisplay(currentTime)}
          </span>

          <div className="relative flex-1 h-5 flex items-center group">
            <div className="absolute inset-x-0 h-1.5 bg-zinc-800 rounded-full overflow-hidden pointer-events-none">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-75"
                style={{
                  width: `${Math.min(100, (currentTime / effectiveDuration) * 100)}%`,
                }}
              />
            </div>

            {lines.map((line) => {
              if (line.startTime === null || duration <= 0) return null;
              const leftPct = Math.min(100, (line.startTime / duration) * 100);
              return (
                <div
                  key={line.id}
                  className="absolute w-0.5 h-2.5 bg-amber-400/70 rounded-full pointer-events-none"
                  style={{ left: `${leftPct}%` }}
                />
              );
            })}

            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.05}
              value={Math.min(currentTime, effectiveDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="relative w-full h-5 opacity-0 cursor-pointer z-10"
              title="Linha do tempo"
            />
          </div>

          <span className="text-[11px] font-mono text-zinc-500 w-16 shrink-0">
            {formatTimeDisplay(duration)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 w-36">
            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
              title={isMuted ? 'Ativar som' : 'Silenciar'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="w-20 accent-violet-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Voltar ao início"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="w-10 h-10 rounded-full bg-white text-zinc-950 hover:bg-zinc-200 flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
              title={isPlaying ? 'Pausar' : 'Reproduzir'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            {!hasAudio && (
              <span className="text-[11px] text-amber-400/90 hidden md:inline ml-2">
                Sem áudio (usando timer)
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-1.5 w-36">
            <Gauge className="w-3.5 h-3.5 text-zinc-500" />
            <select
              value={playbackRate}
              onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
              className="bg-zinc-900 border border-zinc-800 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-300 focus:outline-none cursor-pointer"
              title="Velocidade de reprodução"
            >
              <option value={0.5}>0.5x</option>
              <option value={0.75}>0.75x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
            </select>
          </div>
        </div>
      </div>
    </main>
  );
};

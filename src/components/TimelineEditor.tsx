import React, { useRef } from 'react';
import { RotateCcw, Scissors, Trash2 } from 'lucide-react';
import type { LyricLine, TimelineSegment } from '../types/karaoke';
import { formatTimeDisplay } from '../utils/srt';
import { getEditedDuration } from '../utils/timeline';

interface TimelineEditorProps {
  segments: TimelineSegment[];
  selectedSegmentId: string | null;
  editedCurrentTime: number;
  sourceDuration: number;
  lines: LyricLine[];
  onSelectSegment: (id: string) => void;
  onSeekEdited: (editedTime: number) => void;
  onSplitAtPlayhead: () => void;
  onDeleteSelectedSegment: () => void;
  onResetSegments: () => void;
}

export const TimelineEditor: React.FC<TimelineEditorProps> = ({
  segments,
  selectedSegmentId,
  editedCurrentTime,
  sourceDuration,
  lines,
  onSelectSegment,
  onSeekEdited,
  onSplitAtPlayhead,
  onDeleteSelectedSegment,
  onResetSegments,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const totalEdited = Math.max(0.1, getEditedDuration(segments));
  const hasCuts =
    segments.length > 1 ||
    (segments[0] &&
      (segments[0].sourceStart > 0.05 ||
        Math.abs(segments[0].sourceEnd - sourceDuration) > 0.1));

  const handleTrackPointer = (e: React.PointerEvent) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
    );
    onSeekEdited(frac * totalEdited);
  };

  const playheadPct = Math.min(100, Math.max(0, (editedCurrentTime / totalEdited) * 100));

  return (
    <div className="border-t border-zinc-800/80 bg-zinc-950 px-4 py-2.5 space-y-2 select-none">
      {/* CapCut-style Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSplitAtPlayhead}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
            title="Cortar / Dividir trecho na posição da agulha (Ctrl+B)"
          >
            <Scissors className="w-3.5 h-3.5 text-amber-400" />
            <span>Cortar (Dividir)</span>
          </button>

          <button
            type="button"
            onClick={onDeleteSelectedSegment}
            disabled={!selectedSegmentId || segments.length <= 1}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-rose-950/70 hover:border-rose-500/40 disabled:opacity-40 disabled:cursor-not-allowed border border-zinc-800 text-xs font-medium text-rose-300 transition-colors cursor-pointer"
            title="Excluir trecho selecionado"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Excluir Trecho</span>
          </button>

          {hasCuts && (
            <button
              type="button"
              onClick={onResetSegments}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer"
              title="Restaurar vídeo completo sem cortes"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restaurar</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
          <span>
            Trechos: <strong className="text-zinc-200">{segments.length}</strong>
          </span>
          <span>
            Duração Final:{' '}
            <strong className="text-violet-300">
              {formatTimeDisplay(totalEdited)}
            </strong>
          </span>
        </div>
      </div>

      {/* Multi-Clip Track */}
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointer}
        className="relative h-12 rounded-xl bg-zinc-900/90 border border-zinc-800 overflow-hidden flex items-stretch cursor-pointer"
      >
        {segments.map((seg, idx) => {
          const segDur = Math.max(0.05, seg.sourceEnd - seg.sourceStart);
          const widthPct = (segDur / totalEdited) * 100;
          const isSelected = seg.id === selectedSegmentId;

          return (
            <div
              key={seg.id}
              onPointerDown={(e) => {
                onSelectSegment(seg.id);
                handleTrackPointer(e);
              }}
              style={{ width: `${widthPct}%` }}
              className={`relative h-full border-r border-zinc-950 last:border-r-0 flex flex-col justify-center px-2 overflow-hidden transition-colors ${
                isSelected
                  ? 'bg-violet-600/25 ring-2 ring-inset ring-violet-400'
                  : 'bg-zinc-800/70 hover:bg-zinc-800'
              }`}
              title={`Trecho ${idx + 1}: ${formatTimeDisplay(seg.sourceStart)} → ${formatTimeDisplay(seg.sourceEnd)}`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-medium text-zinc-200 truncate pointer-events-none">
                <span className="truncate">Trecho {idx + 1}</span>
                <span className="font-mono text-[9px] text-zinc-400 shrink-0">
                  {segDur.toFixed(1)}s
                </span>
              </div>
              <div className="text-[9px] font-mono text-zinc-500 truncate pointer-events-none">
                {formatTimeDisplay(seg.sourceStart)} -{' '}
                {formatTimeDisplay(seg.sourceEnd)}
              </div>

              {/* Lyric start ticks inside this segment */}
              {lines.map((line) => {
                if (
                  line.startTime === null ||
                  line.startTime < seg.sourceStart ||
                  line.startTime > seg.sourceEnd
                ) {
                  return null;
                }
                const relPct =
                  ((line.startTime - seg.sourceStart) / segDur) * 100;
                return (
                  <div
                    key={line.id}
                    className="absolute bottom-0 w-0.5 h-2 bg-amber-400/75 pointer-events-none"
                    style={{ left: `${relPct}%` }}
                  />
                );
              })}
            </div>
          );
        })}

        {/* Playhead Needle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)] pointer-events-none z-20"
          style={{ left: `${playheadPct}%` }}
        >
          <div className="w-2.5 h-2.5 -ml-[4px] bg-white rotate-45 -mt-1 rounded-[1px]" />
        </div>
      </div>
    </div>
  );
};

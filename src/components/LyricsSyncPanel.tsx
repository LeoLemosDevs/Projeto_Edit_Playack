import React, { useState } from 'react';
import {
  AlignLeft,
  Clock,
  CornerDownLeft,
  Keyboard,
  Minus,
  Plus,
  RotateCcw,
  Space,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { LyricLine } from '../types/karaoke';
import { formatTimeDisplay } from '../utils/srt';

interface LyricsSyncPanelProps {
  lines: LyricLine[];
  rawLyricsText: string;
  currentTime: number;
  isSyncMode: boolean;
  nextSyncIndex: number;
  onRawLyricsChange: (text: string) => void;
  onLoadSampleLyrics: () => void;
  onToggleSyncMode: () => void;
  onMarkNextLine: () => void;
  onMarkCurrentEnd: () => void;
  onUndoLastMark: () => void;
  onResetTimings: () => void;
  onSelectSyncIndex: (index: number) => void;
  onSeekToLine: (index: number) => void;
  onNudgeTime: (index: number, field: 'startTime' | 'endTime', delta: number) => void;
}

export const LyricsSyncPanel: React.FC<LyricsSyncPanelProps> = ({
  lines,
  rawLyricsText,
  currentTime,
  isSyncMode,
  nextSyncIndex,
  onRawLyricsChange,
  onLoadSampleLyrics,
  onToggleSyncMode,
  onMarkNextLine,
  onMarkCurrentEnd,
  onUndoLastMark,
  onResetTimings,
  onSelectSyncIndex,
  onSeekToLine,
  onNudgeTime,
}) => {
  const [activeTab, setActiveTab] = useState<'edit' | 'sync'>('sync');

  const syncedCount = lines.filter((l) => l.startTime !== null).length;

  return (
    <aside className="w-full lg:w-96 shrink-0 border-l border-zinc-800/80 bg-zinc-950/70 flex flex-col min-h-0">
      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-zinc-800/80 p-1.5 gap-1 bg-zinc-900/40">
        <button
          type="button"
          onClick={() => setActiveTab('edit')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'edit'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <AlignLeft className="w-3.5 h-3.5" />
          <span>1. Letra</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sync')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'sync'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>
            2. Sincronizar ({syncedCount}/{lines.length})
          </span>
        </button>
      </div>

      {activeTab === 'edit' ? (
        <div className="flex-1 flex flex-col p-4 gap-3 min-h-0">
          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-400">
              Cole ou digite a letra (uma frase por linha):
            </p>
            <button
              type="button"
              onClick={onLoadSampleLyrics}
              className="text-[11px] font-medium text-violet-400 hover:text-violet-300 flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Exemplo
            </button>
          </div>

          <textarea
            value={rawLyricsText}
            onChange={(e) => onRawLyricsChange(e.target.value)}
            placeholder={'Linha 1 da música...\nLinha 2 da música...\nRefrão marcante...'}
            className="flex-1 w-full bg-zinc-900/80 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-100 leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/50 placeholder:text-zinc-600"
          />

          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span>{lines.length} linhas detectadas</span>
            <button
              type="button"
              onClick={() => setActiveTab('sync')}
              className="text-violet-400 hover:text-violet-300 font-semibold cursor-pointer"
            >
              Ir para Sincronização →
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Sync Controls Header */}
          <div className="p-3.5 border-b border-zinc-800/80 space-y-2.5 bg-zinc-900/30">
            <button
              type="button"
              onClick={onToggleSyncMode}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isSyncMode
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25'
                  : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg shadow-violet-600/20'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              <span>
                {isSyncMode
                  ? 'Parar Sincronização (Espaço)'
                  : 'Ativar Sincronização com ESPAÇO'}
              </span>
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onMarkNextLine}
                disabled={nextSyncIndex >= lines.length}
                className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-[11px] font-medium text-zinc-100 flex items-center justify-center gap-1 cursor-pointer"
                title="Marcar início da próxima linha (Espaço)"
              >
                <Space className="w-3 h-3 text-amber-400" />
                <span>Marcar</span>
              </button>

              <button
                type="button"
                onClick={onMarkCurrentEnd}
                className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-medium text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
                title="Marcar fim da linha atual / pausa instrumental (Enter)"
              >
                <CornerDownLeft className="w-3 h-3 text-cyan-400" />
                <span>Fim/Pausa</span>
              </button>

              <button
                type="button"
                onClick={onUndoLastMark}
                className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-medium text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
                title="Desfazer última marcação (Backspace)"
              >
                <Undo2 className="w-3 h-3 text-zinc-400" />
                <span>Desfazer</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-zinc-500">
              <span>
                Atalhos: <strong className="text-zinc-300">Espaço</strong> marca •{' '}
                <strong className="text-zinc-300">Enter</strong> pausa
              </span>
              <button
                type="button"
                onClick={onResetTimings}
                className="text-zinc-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                title="Limpar todos os tempos"
              >
                <RotateCcw className="w-3 h-3" />
                Limpar
              </button>
            </div>
          </div>

          {/* Line-by-Line List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {lines.length === 0 ? (
              <div className="text-center py-12 px-4 text-xs text-zinc-500">
                Nenhuma linha ainda. Vá na aba <strong>1. Letra</strong> para
                inserir a letra da música.
              </div>
            ) : (
              lines.map((line, idx) => {
                const isNextToSync = idx === nextSyncIndex;
                const isActivePlaying =
                  line.startTime !== null &&
                  currentTime >= line.startTime &&
                  (line.endTime !== null
                    ? currentTime < line.endTime
                    : idx + 1 >= lines.length ||
                      lines[idx + 1].startTime === null ||
                      currentTime < lines[idx + 1].startTime!);

                return (
                  <div
                    key={line.id}
                    onClick={() => {
                      onSelectSyncIndex(idx);
                      if (line.startTime !== null) {
                        onSeekToLine(idx);
                      }
                    }}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isActivePlaying
                        ? 'bg-amber-500/15 border-amber-500/60 shadow-sm'
                        : isNextToSync && isSyncMode
                          ? 'bg-violet-600/15 border-violet-500/60'
                          : 'bg-zinc-900/50 border-zinc-800/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded mt-0.5 shrink-0 ${
                            isActivePlaying
                              ? 'bg-amber-500 text-black font-bold'
                              : isNextToSync && isSyncMode
                                ? 'bg-violet-500 text-white font-bold'
                                : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <p
                          className={`text-xs leading-snug break-words ${
                            isActivePlaying
                              ? 'text-amber-200 font-semibold'
                              : 'text-zinc-200'
                          }`}
                        >
                          {line.text}
                        </p>
                      </div>
                    </div>

                    {/* Timestamps & Fine-Tune Nudge */}
                    <div
                      className="mt-2 flex items-center justify-between gap-2 text-[10px] font-mono"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1 bg-zinc-950/70 border border-zinc-800 rounded-md px-1.5 py-0.5">
                        <span className="text-zinc-500">Início:</span>
                        <button
                          type="button"
                          onClick={() => onNudgeTime(idx, 'startTime', -0.1)}
                          className="p-0.5 hover:text-white text-zinc-400 cursor-pointer"
                          title="-0.1s"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span
                          className={
                            line.startTime !== null
                              ? 'text-emerald-400'
                              : 'text-zinc-600'
                          }
                        >
                          {formatTimeDisplay(line.startTime)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNudgeTime(idx, 'startTime', 0.1)}
                          className="p-0.5 hover:text-white text-zinc-400 cursor-pointer"
                          title="+0.1s"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 bg-zinc-950/70 border border-zinc-800 rounded-md px-1.5 py-0.5">
                        <span className="text-zinc-500">Fim:</span>
                        <button
                          type="button"
                          onClick={() => onNudgeTime(idx, 'endTime', -0.1)}
                          className="p-0.5 hover:text-white text-zinc-400 cursor-pointer"
                          title="-0.1s"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span
                          className={
                            line.endTime !== null
                              ? 'text-cyan-400'
                              : 'text-zinc-600'
                          }
                        >
                          {formatTimeDisplay(line.endTime)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNudgeTime(idx, 'endTime', 0.1)}
                          className="p-0.5 hover:text-white text-zinc-400 cursor-pointer"
                          title="+0.1s"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </aside>
  );
};

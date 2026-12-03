import React, { useRef } from 'react';
import {
  Download,
  FileText,
  Film,
  Monitor,
  Redo2,
  Smartphone,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  RESOLUTIONS,
  type AspectRatio,
  type ResolutionKey,
} from '../types/karaoke';

interface HeaderBarProps {
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  resolution: ResolutionKey;
  onResolutionChange: (res: ResolutionKey) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onImportSrt: (file: File) => void;
  onExportSrt: () => void;
  onOpenExportVideo: () => void;
  hasSyncedLines: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  aspectRatio,
  onAspectRatioChange,
  resolution,
  onResolutionChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onImportSrt,
  onExportSrt,
  onOpenExportVideo,
  hasSyncedLines,
}) => {
  const srtInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="h-14 shrink-0 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md px-4 flex items-center justify-between gap-4 z-20">
      {/* Brand */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div className="leading-tight">
          <h1 className="text-sm font-bold tracking-tight text-zinc-100">
            Karaoke Studio <span className="text-violet-400">Pro</span>
          </h1>
          <p className="text-[11px] text-zinc-500 hidden sm:block">
            Editor & Renderizador de Karaokê
          </p>
        </div>
      </div>

      {/* Format, Resolution & Undo/Redo Controls */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Refazer (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5"
          title="Formato do vídeo"
        >
          <button
            type="button"
            onClick={() => onAspectRatioChange('16:9')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              aspectRatio === '16:9'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>16:9</span>
          </button>
          <button
            type="button"
            onClick={() => onAspectRatioChange('9:16')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              aspectRatio === '9:16'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>9:16</span>
          </button>
        </div>

        <select
          value={resolution}
          onChange={(e) => onResolutionChange(e.target.value as ResolutionKey)}
          className="bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-medium rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-500/50 cursor-pointer"
          title="Resolução de exportação"
        >
          {RESOLUTIONS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Export / SRT Actions */}
      <div className="flex items-center gap-2">
        <input
          ref={srtInputRef}
          type="file"
          accept=".srt,.lrc,.txt"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportSrt(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => srtInputRef.current?.click()}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          title="Importar arquivo .SRT ou .LRC"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Importar SRT</span>
        </button>

        <button
          type="button"
          onClick={onExportSrt}
          disabled={!hasSyncedLines}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Salvar legenda sincronizada em formato .SRT"
        >
          <FileText className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Salvar .SRT</span>
          <Download className="w-3 h-3 sm:hidden" />
        </button>

        <button
          type="button"
          onClick={onOpenExportVideo}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
        >
          <Film className="w-3.5 h-3.5" />
          <span>Exportar Vídeo</span>
        </button>
      </div>
    </header>
  );
};

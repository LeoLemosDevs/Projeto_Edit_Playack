import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Film,
  FolderOpen,
  Loader2,
  X,
} from 'lucide-react';
import {
  getDimensions,
  RESOLUTIONS,
  type AspectRatio,
  type ResolutionKey,
} from '../types/karaoke';
import { supportsSaveFilePicker } from '../utils/fileSave';
import { formatTimeDisplay } from '../utils/srt';

interface ExportModalProps {
  isOpen: boolean;
  isExporting: boolean;
  progress: number;
  exportTime: number;
  totalDuration: number;
  aspectRatio: AspectRatio;
  resolution: ResolutionKey;
  hasAudio: boolean;
  error: string | null;
  downloadUrl: string | null;
  downloadFilename: string | null;
  savedDirectly: boolean;
  onResolutionChange: (res: ResolutionKey) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onSaveAsAnother: () => void;
  onExportSrt: () => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  isExporting,
  progress,
  exportTime,
  totalDuration,
  aspectRatio,
  resolution,
  hasAudio,
  error,
  downloadUrl,
  downloadFilename,
  savedDirectly,
  onResolutionChange,
  onStartExport,
  onCancelExport,
  onSaveAsAnother,
  onExportSrt,
  onClose,
}) => {
  if (!isOpen) return null;

  const dims = getDimensions(aspectRatio, resolution);
  const canPickLocation = supportsSaveFilePicker();

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
              <Film className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                Exportar Vídeo Karaokê
              </h2>
              <p className="text-[11px] text-zinc-500">
                Renderização em alta definição no navegador
              </p>
            </div>
          </div>
          {!isExporting && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {!isExporting && !downloadUrl && (
            <>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Qualidade / Resolução
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {RESOLUTIONS.map((r) => {
                    const d =
                      aspectRatio === '16:9' ? r.landscape : r.portrait;
                    return (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => onResolutionChange(r.key)}
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs transition-all cursor-pointer ${
                          resolution === r.key
                            ? 'bg-violet-600/15 border-violet-500 text-white'
                            : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        <span className="font-semibold">{r.label}</span>
                        <span className="font-mono text-[11px] text-zinc-400">
                          {d.width} × {d.height} ({aspectRatio})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {!hasAudio && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Nenhuma música playback carregada. O vídeo será exportado sem
                    faixa de áudio.
                  </span>
                </div>
              )}

              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 text-[11px] text-zinc-400 space-y-1">
                <p>
                  • Resolução selecionada:{' '}
                  <strong className="text-zinc-200">
                    {dims.width}×{dims.height}
                  </strong>
                </p>
                {canPickLocation && (
                  <p>
                    • Ao iniciar, você poderá escolher a{' '}
                    <strong className="text-zinc-200">pasta e o nome do arquivo</strong>{' '}
                    onde o vídeo será salvo.
                  </p>
                )}
                <p>
                  • A exportação grava o vídeo em tempo real para manter o áudio
                  e o vídeo de fundo em perfeita sincronia.
                </p>
              </div>
            </>
          )}

          {isExporting && (
            <div className="py-4 space-y-4 text-center">
              <Loader2 className="w-10 h-10 text-violet-400 animate-spin mx-auto" />
              <div>
                <p className="text-sm font-semibold text-zinc-100">
                  Renderizando vídeo ({dims.width}×{dims.height})...
                </p>
                {downloadFilename && (
                  <p className="text-[11px] text-violet-300 mt-0.5">
                    Destino: {downloadFilename}
                  </p>
                )}
                <p className="text-xs text-zinc-400 mt-1 font-mono">
                  {formatTimeDisplay(exportTime)} /{' '}
                  {formatTimeDisplay(totalDuration)} ({Math.round(progress)}%)
                </p>
              </div>

              <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-150"
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>

              <p className="text-[11px] text-zinc-500">
                Mantenha esta aba aberta até concluir a renderização.
              </p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          {downloadUrl && !isExporting && (
            <div className="py-3 space-y-4 text-center">
              <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
              <div>
                <p className="text-sm font-bold text-zinc-100">
                  {savedDirectly
                    ? 'Vídeo salvo no local escolhido!'
                    : 'Vídeo pronto para download!'}
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  {downloadFilename} ({dims.width}×{dims.height})
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {canPickLocation ? (
                  <button
                    type="button"
                    onClick={onSaveAsAnother}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>Salvar Cópia em Outro Local...</span>
                  </button>
                ) : (
                  <a
                    href={downloadUrl}
                    download={downloadFilename ?? 'karaoke-video.webm'}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar Vídeo</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={onExportSrt}
                  className="w-full py-2 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Salvar Legenda (.SRT)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-800 bg-zinc-900/40 flex justify-end gap-2">
          {isExporting ? (
            <button
              type="button"
              onClick={onCancelExport}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              Cancelar
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-300 cursor-pointer"
              >
                Fechar
              </button>
              {!downloadUrl && (
                <button
                  type="button"
                  onClick={onStartExport}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {canPickLocation && <FolderOpen className="w-3.5 h-3.5" />}
                  <span>
                    {canPickLocation
                      ? 'Escolher Local e Renderizar'
                      : 'Iniciar Renderização'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

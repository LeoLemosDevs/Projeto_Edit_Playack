import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CaseUpper,
  Image as ImageIcon,
  Italic,
  Layers,
  Music,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Video,
} from 'lucide-react';
import {
  BACKGROUND_PRESETS,
  DEFAULT_LYRIC_STYLE,
  FONT_OPTIONS,
  type BackgroundPresetId,
  type BackgroundType,
  type FontWeightOption,
  type LyricStyle,
  type OverlayElement,
} from '../types/karaoke';
import { formatTimeDisplay } from '../utils/srt';

interface MediaStylePanelProps {
  audioName: string | null;
  audioDuration: number;
  onAudioUpload: (file: File) => void;
  onAudioRemove: () => void;
  backgroundType: BackgroundType;
  onBackgroundTypeChange: (type: BackgroundType) => void;
  backgroundPreset: BackgroundPresetId;
  onBackgroundPresetChange: (id: BackgroundPresetId) => void;
  backgroundImageName: string | null;
  onBackgroundImageUpload: (file: File) => void;
  backgroundVideoName: string | null;
  onBackgroundVideoUpload: (file: File) => void;
  style: LyricStyle;
  onStyleChange: (patch: Partial<LyricStyle>) => void;
  overlays: OverlayElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onAddTextOverlay: () => void;
  onAddImageOverlay: (file: File) => void;
  onAddVideoOverlay: (file: File) => void;
  onUpdateOverlay: (id: string, patch: Partial<OverlayElement>) => void;
  onRemoveOverlay: (id: string) => void;
}

export const MediaStylePanel: React.FC<MediaStylePanelProps> = ({
  audioName,
  audioDuration,
  onAudioUpload,
  onAudioRemove,
  backgroundType,
  onBackgroundTypeChange,
  backgroundPreset,
  onBackgroundPresetChange,
  backgroundImageName,
  onBackgroundImageUpload,
  backgroundVideoName,
  onBackgroundVideoUpload,
  style,
  onStyleChange,
  overlays,
  selectedElementId,
  onSelectElement,
  onAddTextOverlay,
  onAddImageOverlay,
  onAddVideoOverlay,
  onUpdateOverlay,
  onRemoveOverlay,
}) => {
  const [activeTab, setActiveTab] = useState<'media' | 'style' | 'elements'>(
    'media'
  );
  const audioInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const overlayImageInputRef = useRef<HTMLInputElement>(null);
  const overlayVideoInputRef = useRef<HTMLInputElement>(null);

  const selectedOverlay = overlays.find((o) => o.id === selectedElementId) ?? null;

  return (
    <aside className="w-full lg:w-80 shrink-0 border-r border-zinc-800/80 bg-zinc-950/70 flex flex-col min-h-0">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-zinc-800/80 p-1.5 gap-1 bg-zinc-900/40">
        <button
          type="button"
          onClick={() => setActiveTab('media')}
          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
            activeTab === 'media'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          <span>Mídia</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
            activeTab === 'style'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Estilo</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('elements')}
          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
            activeTab === 'elements'
              ? 'bg-zinc-800 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Elementos</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'media' && (
          <>
            {/* Audio Playback */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Música Playback
                </label>
                {audioName && (
                  <button
                    type="button"
                    onClick={onAudioRemove}
                    className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remover
                  </button>
                )}
              </div>

              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onAudioUpload(file);
                  e.target.value = '';
                }}
              />

              {audioName ? (
                <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 text-violet-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-100 truncate">
                      {audioName}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Duração: {formatTimeDisplay(audioDuration)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="text-xs text-violet-400 hover:text-violet-300 font-medium cursor-pointer"
                  >
                    Trocar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="w-full py-5 px-4 rounded-xl border border-dashed border-zinc-700 hover:border-violet-500/60 bg-zinc-900/40 hover:bg-zinc-900/80 transition-all flex flex-col items-center gap-2 text-center cursor-pointer"
                >
                  <Upload className="w-5 h-5 text-violet-400" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-200">
                      Carregar Música Playback
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      MP3, WAV, M4A, OGG
                    </p>
                  </div>
                </button>
              )}
            </section>

            {/* Background Type */}
            <section className="space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block">
                Plano de Fundo
              </label>

              <div className="grid grid-cols-3 gap-1.5 bg-zinc-900/70 p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => onBackgroundTypeChange('preset')}
                  className={`py-1.5 rounded-lg text-[11px] font-medium flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    backgroundType === 'preset'
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Temas</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBackgroundTypeChange('image')}
                  className={`py-1.5 rounded-lg text-[11px] font-medium flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    backgroundType === 'image'
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Imagem</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBackgroundTypeChange('video')}
                  className={`py-1.5 rounded-lg text-[11px] font-medium flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    backgroundType === 'video'
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Vídeo</span>
                </button>
              </div>

              {backgroundType === 'preset' && (
                <div className="grid grid-cols-1 gap-2">
                  {BACKGROUND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onBackgroundPresetChange(preset.id)}
                      className={`p-2 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                        backgroundPreset === preset.id
                          ? 'border-violet-500 bg-violet-500/10'
                          : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                      }`}
                    >
                      <div
                        className="w-10 h-6 rounded-md shrink-0 border border-white/10"
                        style={{
                          background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[1]}, ${preset.colors[2]})`,
                        }}
                      />
                      <span className="text-xs font-medium text-zinc-200">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {backgroundType === 'image' && (
                <div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onBackgroundImageUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="w-full py-4 px-3 rounded-xl border border-dashed border-zinc-700 hover:border-violet-500/60 bg-zinc-900/40 flex flex-col items-center gap-1.5 text-center cursor-pointer"
                  >
                    <ImageIcon className="w-5 h-5 text-fuchsia-400" />
                    <span className="text-xs font-medium text-zinc-200 truncate max-w-full">
                      {backgroundImageName ?? 'Selecionar Imagem de Fundo'}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      JPG, PNG, WebP
                    </span>
                  </button>
                </div>
              )}

              {backgroundType === 'video' && (
                <div>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onBackgroundVideoUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="w-full py-4 px-3 rounded-xl border border-dashed border-zinc-700 hover:border-violet-500/60 bg-zinc-900/40 flex flex-col items-center gap-1.5 text-center cursor-pointer"
                  >
                    <Video className="w-5 h-5 text-cyan-400" />
                    <span className="text-xs font-medium text-zinc-200 truncate max-w-full">
                      {backgroundVideoName ?? 'Selecionar Vídeo de Fundo'}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      MP4, WebM (Loop automático sem áudio)
                    </span>
                  </button>
                </div>
              )}

              {/* Background Adjustments */}
              <div className="space-y-3 pt-2 border-t border-zinc-800/70">
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Escurecer Fundo</span>
                    <span>{Math.round(style.backgroundDim * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.85}
                    step={0.05}
                    value={style.backgroundDim}
                    onChange={(e) =>
                      onStyleChange({ backgroundDim: Number(e.target.value) })
                    }
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Desfoque do Fundo</span>
                    <span>{style.backgroundBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={style.backgroundBlur}
                    onChange={(e) =>
                      onStyleChange({ backgroundBlur: Number(e.target.value) })
                    }
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                </div>
              </div>
            </section>

            {/* Song Info Banner */}
            <section className="space-y-2.5 pt-2 border-t border-zinc-800/70">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Cabeçalho no Vídeo
                </label>
                <input
                  type="checkbox"
                  checked={style.showTitleBanner}
                  onChange={(e) =>
                    onStyleChange({ showTitleBanner: e.target.checked })
                  }
                  className="accent-violet-500 w-4 h-4 cursor-pointer"
                />
              </div>

              {style.showTitleBanner && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={style.songTitle}
                    onChange={(e) =>
                      onStyleChange({ songTitle: e.target.value })
                    }
                    placeholder="Nome da Música"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                  <input
                    type="text"
                    value={style.artistName}
                    onChange={(e) =>
                      onStyleChange({ artistName: e.target.value })
                    }
                    placeholder="Artista / Versão"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'style' && (
          <div className="space-y-5">
            <section className="space-y-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" />
                Tipografia & Estilo da Fonte
              </label>

              <select
                value={style.fontFamily}
                onChange={(e) => onStyleChange({ fontFamily: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-500 cursor-pointer"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              {/* Font Style Buttons (Weight, Italic, Uppercase) */}
              <div className="flex items-center gap-1.5">
                <select
                  value={style.fontWeight}
                  onChange={(e) =>
                    onStyleChange({
                      fontWeight: e.target.value as FontWeightOption,
                    })
                  }
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none cursor-pointer"
                  title="Peso da fonte"
                >
                  <option value="400">Normal (400)</option>
                  <option value="600">Semi-Negrito (600)</option>
                  <option value="700">Negrito (700)</option>
                  <option value="800">Extra-Negrito (800)</option>
                  <option value="900">Black (900)</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    onStyleChange({
                      fontStyle:
                        style.fontStyle === 'italic' ? 'normal' : 'italic',
                    })
                  }
                  className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    style.fontStyle === 'italic'
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Itálico"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onStyleChange({ uppercase: !style.uppercase })
                  }
                  className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    style.uppercase
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Tudo Maiúsculo"
                >
                  <CaseUpper className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Tamanho Base da Fonte</span>
                  <span>{style.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={28}
                  max={88}
                  step={2}
                  value={style.fontSize}
                  onChange={(e) =>
                    onStyleChange({ fontSize: Number(e.target.value) })
                  }
                  className="w-full accent-violet-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-amber-300 mb-1">
                  <span>Tamanho da Linha Ativa (Destaque)</span>
                  <span>{style.activeScale.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={1.8}
                  step={0.05}
                  value={style.activeScale}
                  onChange={(e) =>
                    onStyleChange({ activeScale: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Espaçamento</span>
                  <span>{style.lineSpacing.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={1.2}
                  max={2.2}
                  step={0.05}
                  value={style.lineSpacing}
                  onChange={(e) =>
                    onStyleChange({ lineSpacing: Number(e.target.value) })
                  }
                  className="w-full accent-violet-500 cursor-pointer"
                />
              </div>
            </section>

            <section className="space-y-3 pt-2 border-t border-zinc-800/70">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block">
                Cores da Letra
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-300 cursor-pointer">
                  <span>Cantando</span>
                  <input
                    type="color"
                    value={style.activeColor}
                    onChange={(e) =>
                      onStyleChange({ activeColor: e.target.value })
                    }
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-300 cursor-pointer">
                  <span>Próximas</span>
                  <input
                    type="color"
                    value={style.inactiveColor}
                    onChange={(e) =>
                      onStyleChange({ inactiveColor: e.target.value })
                    }
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-2 text-xs text-zinc-300 cursor-pointer">
                  <span>Já Cantadas</span>
                  <input
                    type="color"
                    value={style.sungColor}
                    onChange={(e) =>
                      onStyleChange({ sungColor: e.target.value })
                    }
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                  />
                </label>
              </div>
            </section>

            <section className="space-y-3 pt-2 border-t border-zinc-800/70">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block">
                Efeitos & Destaque
              </label>

              <label className="flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
                <span>Preenchimento Progressivo (Karaokê)</span>
                <input
                  type="checkbox"
                  checked={style.highlightSweep}
                  onChange={(e) =>
                    onStyleChange({ highlightSweep: e.target.checked })
                  }
                  className="accent-violet-500 w-4 h-4 cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={style.glowEnabled}
                    onChange={(e) =>
                      onStyleChange({ glowEnabled: e.target.checked })
                    }
                    className="accent-violet-500 w-4 h-4 cursor-pointer"
                  />
                  <span>Brilho Neon (Glow)</span>
                </label>
                {style.glowEnabled && (
                  <input
                    type="color"
                    value={style.glowColor}
                    onChange={(e) =>
                      onStyleChange({ glowColor: e.target.value })
                    }
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                  />
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={style.strokeEnabled}
                    onChange={(e) =>
                      onStyleChange({ strokeEnabled: e.target.checked })
                    }
                    className="accent-violet-500 w-4 h-4 cursor-pointer"
                  />
                  <span>Contorno (Borda)</span>
                </label>
                {style.strokeEnabled && (
                  <input
                    type="color"
                    value={style.strokeColor}
                    onChange={(e) =>
                      onStyleChange({ strokeColor: e.target.value })
                    }
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                  />
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'elements' && (
          <div className="space-y-4">
            {/* Add Content Buttons */}
            <section className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block">
                Adicionar Conteúdo na Tela
              </label>
              <p className="text-[11px] text-zinc-500">
                Clique, arraste e redimensione livremente pelo mouse no vídeo.
              </p>

              <input
                ref={overlayImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onAddImageOverlay(file);
                  e.target.value = '';
                }}
              />
              <input
                ref={overlayVideoInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onAddVideoOverlay(file);
                  e.target.value = '';
                }}
              />

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={onAddTextOverlay}
                  className="py-2 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-violet-400" />
                  <span>Texto</span>
                </button>
                <button
                  type="button"
                  onClick={() => overlayImageInputRef.current?.click()}
                  className="py-2 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-fuchsia-400" />
                  <span>Imagem</span>
                </button>
                <button
                  type="button"
                  onClick={() => overlayVideoInputRef.current?.click()}
                  className="py-2 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Vídeo</span>
                </button>
              </div>
            </section>

            {/* Layers List */}
            <section className="space-y-1.5 pt-2 border-t border-zinc-800/70">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block">
                Camadas ({overlays.length + 1})
              </label>

              {/* Main Lyrics Block */}
              <div
                onClick={() => onSelectElement('lyrics')}
                className={`p-2 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition-all ${
                  selectedElementId === 'lyrics'
                    ? 'bg-violet-600/15 border-violet-500 text-white'
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span className="font-medium truncate">
                  Bloco da Letra (Karaokê)
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStyleChange({ lyricsBox: DEFAULT_LYRIC_STYLE.lyricsBox });
                  }}
                  className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                  title="Resetar posição da letra"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>

              {overlays.map((ov) => (
                <div
                  key={ov.id}
                  onClick={() => onSelectElement(ov.id)}
                  className={`p-2 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition-all ${
                    selectedElementId === ov.id
                      ? 'bg-violet-600/15 border-violet-500 text-white'
                      : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {ov.type === 'text' && (
                      <Type className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    )}
                    {ov.type === 'image' && (
                      <ImageIcon className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />
                    )}
                    {ov.type === 'video' && (
                      <Video className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    )}
                    <span className="truncate">{ov.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveOverlay(ov.id);
                    }}
                    className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                    title="Remover elemento"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </section>

            {/* Selected Overlay Properties */}
            {selectedOverlay && (
              <section className="space-y-3 pt-3 border-t border-zinc-800">
                <label className="text-xs font-semibold uppercase tracking-wider text-violet-400 block">
                  Editar: {selectedOverlay.name}
                </label>

                {selectedOverlay.type === 'text' && (
                  <>
                    <textarea
                      rows={2}
                      value={selectedOverlay.text ?? ''}
                      onChange={(e) =>
                        onUpdateOverlay(selectedOverlay.id, {
                          text: e.target.value,
                          name: e.target.value.slice(0, 20) || 'Texto',
                        })
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />

                    <select
                      value={selectedOverlay.fontFamily ?? 'Montserrat'}
                      onChange={(e) =>
                        onUpdateOverlay(selectedOverlay.id, {
                          fontFamily: e.target.value,
                        })
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 cursor-pointer"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateOverlay(selectedOverlay.id, {
                            fontWeight:
                              selectedOverlay.fontWeight === '800'
                                ? '400'
                                : '800',
                          })
                        }
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          selectedOverlay.fontWeight === '800' ||
                          selectedOverlay.fontWeight === '700'
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        }`}
                        title="Negrito"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateOverlay(selectedOverlay.id, {
                            fontStyle:
                              selectedOverlay.fontStyle === 'italic'
                                ? 'normal'
                                : 'italic',
                          })
                        }
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          selectedOverlay.fontStyle === 'italic'
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        }`}
                        title="Itálico"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateOverlay(selectedOverlay.id, {
                            uppercase: !selectedOverlay.uppercase,
                          })
                        }
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          selectedOverlay.uppercase
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        }`}
                        title="Maiúsculo"
                      >
                        <CaseUpper className="w-3.5 h-3.5" />
                      </button>

                      <div className="h-4 w-px bg-zinc-800 mx-0.5" />

                      {(['left', 'center', 'right'] as const).map((al) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() =>
                            onUpdateOverlay(selectedOverlay.id, {
                              textAlign: al,
                            })
                          }
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            (selectedOverlay.textAlign ?? 'center') === al
                              ? 'bg-zinc-700 border-zinc-600 text-white'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                          }`}
                        >
                          {al === 'left' && <AlignLeft className="w-3.5 h-3.5" />}
                          {al === 'center' && (
                            <AlignCenter className="w-3.5 h-3.5" />
                          )}
                          {al === 'right' && (
                            <AlignRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                        <span>Tamanho da Fonte</span>
                        <span>{selectedOverlay.fontSize ?? 44}px</span>
                      </div>
                      <input
                        type="range"
                        min={18}
                        max={120}
                        step={2}
                        value={selectedOverlay.fontSize ?? 44}
                        onChange={(e) =>
                          onUpdateOverlay(selectedOverlay.id, {
                            fontSize: Number(e.target.value),
                          })
                        }
                        className="w-full accent-violet-500 cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-300 cursor-pointer">
                        <span>Cor</span>
                        <input
                          type="color"
                          value={selectedOverlay.color ?? '#ffffff'}
                          onChange={(e) =>
                            onUpdateOverlay(selectedOverlay.id, {
                              color: e.target.value,
                            })
                          }
                          className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-300 cursor-pointer">
                        <span>Borda</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedOverlay.strokeEnabled)}
                          onChange={(e) =>
                            onUpdateOverlay(selectedOverlay.id, {
                              strokeEnabled: e.target.checked,
                            })
                          }
                          className="accent-violet-500 w-3.5 h-3.5 cursor-pointer"
                        />
                      </label>
                    </div>
                  </>
                )}

                {(selectedOverlay.type === 'image' ||
                  selectedOverlay.type === 'video') && (
                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Arredondar Cantos</span>
                      <span>{selectedOverlay.borderRadius ?? 0}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={selectedOverlay.borderRadius ?? 0}
                      onChange={(e) =>
                        onUpdateOverlay(selectedOverlay.id, {
                          borderRadius: Number(e.target.value),
                        })
                      }
                      className="w-full accent-violet-500 cursor-pointer"
                    />
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Opacidade</span>
                    <span>{Math.round((selectedOverlay.opacity ?? 1) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={selectedOverlay.opacity ?? 1}
                    onChange={(e) =>
                      onUpdateOverlay(selectedOverlay.id, {
                        opacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

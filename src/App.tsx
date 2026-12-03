import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { HeaderBar } from './components/HeaderBar';
import { LyricsSyncPanel } from './components/LyricsSyncPanel';
import { MediaStylePanel } from './components/MediaStylePanel';
import { PreviewStage } from './components/PreviewStage';
import {
  DEFAULT_LYRIC_STYLE,
  type AspectRatio,
  type BackgroundPresetId,
  type BackgroundType,
  type LyricLine,
  type LyricStyle,
  type NormalizedBox,
  type OverlayElement,
  type ResolutionKey,
  type TimelineSegment,
} from './types/karaoke';
import {
  pickSaveLocation,
  supportsSaveFilePicker,
  triggerFallbackDownload,
  writeBlobToHandle,
  type SaveFilePickerHandle,
} from './utils/fileSave';
import {
  generateSrtContent,
  parseLrcOrText,
  parseSrtContent,
} from './utils/srt';
import {
  deleteSegmentById,
  editedTimeToSourceTime,
  findSegmentAtSourceTime,
  getEditedDuration,
  mapLinesToEditedTimeline,
  sourceTimeToEditedTime,
  splitSegmentAtEditedTime,
} from './utils/timeline';
import {
  exportKaraokeVideo,
  getSupportedMimeType,
} from './utils/videoExporter';

const SAMPLE_LINES: LyricLine[] = [
  { id: '1', text: 'Bem-vindo ao Karaoke Studio Pro', startTime: 0.5, endTime: 3.5 },
  { id: '2', text: 'Carregue seu playback e sua letra', startTime: 3.8, endTime: 7.0 },
  { id: '3', text: 'Pressione ESPAÇO para sincronizar linha a linha', startTime: 7.3, endTime: 11.2 },
  { id: '4', text: 'Corte trechos na linha do tempo como no CapCut', startTime: 11.5, endTime: 15.0 },
  { id: '5', text: 'Exporte em até 4K e salve seu arquivo SRT!', startTime: 15.3, endTime: 19.5 },
];

interface EditorSnapshot {
  lines: LyricLine[];
  style: LyricStyle;
  overlays: OverlayElement[];
  segments: TimelineSegment[];
}

export function App() {
  // Format & Resolution
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [resolution, setResolution] = useState<ResolutionKey>('1080p');

  // Lyrics & Sync State
  const [lines, setLines] = useState<LyricLine[]>(SAMPLE_LINES);
  const [rawLyricsText, setRawLyricsText] = useState<string>(
    SAMPLE_LINES.map((l) => l.text).join('\n')
  );
  const [isSyncMode, setIsSyncMode] = useState(false);
  const [nextSyncIndex, setNextSyncIndex] = useState(0);

  // Style, Overlays & Background
  const [style, setStyle] = useState<LyricStyle>(DEFAULT_LYRIC_STYLE);
  const [overlays, setOverlays] = useState<OverlayElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    'lyrics'
  );
  const overlayMediaMapRef = useRef<
    Map<string, HTMLImageElement | HTMLVideoElement>
  >(new Map());
  const [, setMediaTick] = useState(0);

  const [backgroundType, setBackgroundType] = useState<BackgroundType>('preset');
  const [backgroundPreset, setBackgroundPreset] =
    useState<BackgroundPresetId>('aurora');

  const [backgroundImageName, setBackgroundImageName] = useState<string | null>(
    null
  );
  const [backgroundImageEl, setBackgroundImageEl] =
    useState<HTMLImageElement | null>(null);

  const [backgroundVideoName, setBackgroundVideoName] = useState<string | null>(
    null
  );
  const [backgroundVideoUrl, setBackgroundVideoUrl] = useState<string | null>(
    null
  );
  const backgroundVideoRef = useRef<HTMLVideoElement | null>(null);

  // Audio & Transport State
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(22);
  const [currentTime, setCurrentTime] = useState<number>(0); // sourceTime
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.9);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  // CapCut-style Timeline Segments
  const [segments, setSegments] = useState<TimelineSegment[]>([
    { id: 'seg-initial', sourceStart: 0, sourceEnd: 22 },
  ]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(
    'seg-initial'
  );

  // Global Undo / Redo History
  const pastRef = useRef<EditorSnapshot[]>([]);
  const futureRef = useRef<EditorSnapshot[]>([]);
  const [, setHistoryTick] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportTime, setExportTime] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportDownloadUrl, setExportDownloadUrl] = useState<string | null>(null);
  const [exportFilename, setExportFilename] = useState<string | null>(null);
  const [savedDirectly, setSavedDirectly] = useState(false);
  const lastExportBlobRef = useRef<Blob | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const effectiveDuration = useMemo(() => {
    if (audioUrl && audioDuration > 0) return audioDuration;
    const maxLyric = lines.reduce(
      (max, l) => Math.max(max, l.endTime ?? l.startTime ?? 0),
      0
    );
    return Math.max(22, maxLyric + 3);
  }, [audioUrl, audioDuration, lines]);

  // Keep initial single uncut segment synced to effectiveDuration when not yet split
  useEffect(() => {
    setSegments((prev) => {
      if (
        prev.length === 1 &&
        prev[0].sourceStart === 0 &&
        Math.abs(prev[0].sourceEnd - effectiveDuration) > 0.05
      ) {
        return [{ ...prev[0], sourceEnd: effectiveDuration }];
      }
      return prev;
    });
  }, [effectiveDuration]);

  const editedDuration = useMemo(
    () => Math.max(0.1, getEditedDuration(segments)),
    [segments]
  );

  const editedCurrentTime = useMemo(() => {
    const mapped = sourceTimeToEditedTime(segments, currentTime);
    if (mapped !== null) return mapped;
    return 0;
  }, [segments, currentTime]);

  // Undo / Redo Helpers
  const pushHistorySnapshot = useCallback(() => {
    pastRef.current.push({
      lines: lines.map((l) => ({ ...l })),
      style: { ...style, lyricsBox: { ...style.lyricsBox } },
      overlays: overlays.map((o) => ({ ...o })),
      segments: segments.map((s) => ({ ...s })),
    });
    if (pastRef.current.length > 50) {
      pastRef.current.shift();
    }
    futureRef.current = [];
    setHistoryTick((t) => t + 1);
  }, [lines, style, overlays, segments]);

  const handleUndo = useCallback(() => {
    const prevSnap = pastRef.current.pop();
    if (!prevSnap) return;

    futureRef.current.push({
      lines: lines.map((l) => ({ ...l })),
      style: { ...style, lyricsBox: { ...style.lyricsBox } },
      overlays: overlays.map((o) => ({ ...o })),
      segments: segments.map((s) => ({ ...s })),
    });

    setLines(prevSnap.lines);
    setRawLyricsText(prevSnap.lines.map((l) => l.text).join('\n'));
    setStyle(prevSnap.style);
    setOverlays(prevSnap.overlays);
    setSegments(prevSnap.segments);
    setHistoryTick((t) => t + 1);
  }, [lines, style, overlays, segments]);

  const handleRedo = useCallback(() => {
    const nextSnap = futureRef.current.pop();
    if (!nextSnap) return;

    pastRef.current.push({
      lines: lines.map((l) => ({ ...l })),
      style: { ...style, lyricsBox: { ...style.lyricsBox } },
      overlays: overlays.map((o) => ({ ...o })),
      segments: segments.map((s) => ({ ...s })),
    });

    setLines(nextSnap.lines);
    setRawLyricsText(nextSnap.lines.map((l) => l.text).join('\n'));
    setStyle(nextSnap.style);
    setOverlays(nextSnap.overlays);
    setSegments(nextSnap.segments);
    setHistoryTick((t) => t + 1);
  }, [lines, style, overlays, segments]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.playbackRate = playbackRate;
  }, [volume, isMuted, playbackRate]);

  // Playback loop respecting timeline cuts
  useEffect(() => {
    const syncOverlayVideos = (play: boolean) => {
      overlayMediaMapRef.current.forEach((media) => {
        if (media instanceof HTMLVideoElement) {
          if (play) {
            void media.play().catch(() => {});
          } else {
            media.pause();
          }
        }
      });
    };

    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (backgroundVideoRef.current) {
        backgroundVideoRef.current.pause();
      }
      syncOverlayVideos(false);
      return;
    }

    if (backgroundVideoRef.current) {
      void backgroundVideoRef.current.play().catch(() => {});
    }
    syncOverlayVideos(true);

    lastTickRef.current = performance.now();

    const tick = (now: number) => {
      const audio = audioRef.current;
      let nextSourceTime: number;

      if (audioUrl && audio) {
        nextSourceTime = audio.currentTime;
      } else {
        const dt = ((now - lastTickRef.current) / 1000) * playbackRate;
        lastTickRef.current = now;
        nextSourceTime = currentTime + dt;
      }

      const segIdx = findSegmentAtSourceTime(segments, nextSourceTime);
      const currentSeg = segIdx !== -1 ? segments[segIdx] : null;

      if (currentSeg && nextSourceTime >= currentSeg.sourceEnd - 0.03) {
        const nextSeg = segments[segIdx + 1];
        if (nextSeg) {
          nextSourceTime = nextSeg.sourceStart;
          if (audioUrl && audio) {
            audio.currentTime = nextSeg.sourceStart;
          }
        } else {
          // End of edited timeline
          if (audioUrl && audio) {
            audio.pause();
            audio.currentTime = segments[0]?.sourceStart ?? 0;
          }
          setCurrentTime(segments[0]?.sourceStart ?? 0);
          setIsPlaying(false);
          return;
        }
      } else if (!currentSeg && segments.length > 0) {
        const firstNext = segments.find((s) => s.sourceStart > nextSourceTime);
        if (firstNext) {
          nextSourceTime = firstNext.sourceStart;
          if (audioUrl && audio) {
            audio.currentTime = firstNext.sourceStart;
          }
        } else {
          if (audioUrl && audio) {
            audio.pause();
            audio.currentTime = segments[0].sourceStart;
          }
          setCurrentTime(segments[0].sourceStart);
          setIsPlaying(false);
          return;
        }
      }

      setCurrentTime(nextSourceTime);
      if (audioUrl && audio && audio.ended) {
        setIsPlaying(false);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, audioUrl, playbackRate, segments, currentTime]);

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (audioUrl && audio) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        const segIdx = findSegmentAtSourceTime(segments, audio.currentTime);
        if (segIdx === -1 && segments[0]) {
          audio.currentTime = segments[0].sourceStart;
          setCurrentTime(segments[0].sourceStart);
        }
        void audio.play().then(() => setIsPlaying(true));
      }
    } else {
      setIsPlaying((prev) => !prev);
    }
  }, [audioUrl, isPlaying, segments]);

  const handleSeekSource = useCallback(
    (sourceTime: number) => {
      const clamped = Math.max(0, Math.min(effectiveDuration, sourceTime));
      setCurrentTime(clamped);
      if (audioRef.current && audioUrl) {
        audioRef.current.currentTime = clamped;
      }
    },
    [audioUrl, effectiveDuration]
  );

  const handleSeekEdited = useCallback(
    (editedTime: number) => {
      const mapped = editedTimeToSourceTime(segments, editedTime);
      if (!mapped) return;
      setSelectedSegmentId(mapped.segment.id);
      handleSeekSource(mapped.sourceTime);
    },
    [segments, handleSeekSource]
  );

  const handleRestart = useCallback(() => {
    const start = segments[0]?.sourceStart ?? 0;
    handleSeekSource(start);
    setNextSyncIndex(0);
  }, [segments, handleSeekSource]);

  // CapCut-style Split & Delete Handlers
  const handleSplitAtPlayhead = useCallback(() => {
    const res = splitSegmentAtEditedTime(segments, editedCurrentTime);
    if (!res) return;
    pushHistorySnapshot();
    setSegments(res.nextSegments);
    setSelectedSegmentId(res.newSegmentId);
  }, [segments, editedCurrentTime, pushHistorySnapshot]);

  const handleDeleteSelectedSegment = useCallback(() => {
    if (!selectedSegmentId) return;
    const next = deleteSegmentById(segments, selectedSegmentId);
    if (!next) return;
    pushHistorySnapshot();
    setSegments(next);
    setSelectedSegmentId(next[0]?.id ?? null);
    if (next[0]) {
      handleSeekSource(next[0].sourceStart);
    }
  }, [selectedSegmentId, segments, pushHistorySnapshot, handleSeekSource]);

  const handleResetSegments = useCallback(() => {
    pushHistorySnapshot();
    const id = crypto.randomUUID();
    setSegments([{ id, sourceStart: 0, sourceEnd: effectiveDuration }]);
    setSelectedSegmentId(id);
    handleSeekSource(0);
  }, [pushHistorySnapshot, effectiveDuration, handleSeekSource]);

  // Media Uploads
  const handleAudioUpload = useCallback(
    (file: File) => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
      setAudioName(file.name);
      setIsPlaying(false);
      setCurrentTime(0);
      setStyle((prev) => ({
        ...prev,
        songTitle: file.name.replace(/\.[^/.]+$/, ''),
      }));
    },
    [audioUrl]
  );

  const handleAudioRemove = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioName(null);
    setAudioDuration(22);
    setIsPlaying(false);
    setCurrentTime(0);
  }, [audioUrl]);

  const handleBackgroundImageUpload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBackgroundImageEl(img);
      setBackgroundImageName(file.name);
      setBackgroundType('image');
    };
    img.src = url;
  }, []);

  const handleBackgroundVideoUpload = useCallback(
    (file: File) => {
      if (backgroundVideoUrl) URL.revokeObjectURL(backgroundVideoUrl);
      const url = URL.createObjectURL(file);
      setBackgroundVideoUrl(url);
      setBackgroundVideoName(file.name);
      setBackgroundType('video');
    },
    [backgroundVideoUrl]
  );

  // Freeform Overlay Management
  const handleAddTextOverlay = useCallback(() => {
    pushHistorySnapshot();
    const id = crypto.randomUUID();
    const el: OverlayElement = {
      id,
      type: 'text',
      name: 'Novo Texto',
      x: 0.25,
      y: 0.08,
      width: 0.5,
      height: 0.14,
      opacity: 1,
      text: 'Seu Texto Aqui',
      fontFamily: 'Bangers',
      fontSize: 50,
      fontWeight: '700',
      fontStyle: 'normal',
      uppercase: false,
      color: '#ffffff',
      strokeEnabled: true,
      strokeColor: '#09090b',
      glowEnabled: false,
      glowColor: '#a855f7',
      textAlign: 'center',
    };
    setOverlays((prev) => [...prev, el]);
    setSelectedElementId(id);
  }, [pushHistorySnapshot]);

  const handleAddImageOverlay = useCallback(
    (file: File) => {
      pushHistorySnapshot();
      const id = crypto.randomUUID();
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        overlayMediaMapRef.current.set(id, img);
        setMediaTick((t) => t + 1);
      };
      img.src = url;

      const el: OverlayElement = {
        id,
        type: 'image',
        name: file.name,
        src: url,
        x: 0.05,
        y: 0.05,
        width: 0.22,
        height: 0.22,
        opacity: 1,
        borderRadius: 12,
      };
      setOverlays((prev) => [...prev, el]);
      setSelectedElementId(id);
    },
    [pushHistorySnapshot]
  );

  const handleAddVideoOverlay = useCallback(
    (file: File) => {
      pushHistorySnapshot();
      const id = crypto.randomUUID();
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.src = url;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.onloadeddata = () => {
        overlayMediaMapRef.current.set(id, vid);
        if (isPlaying) {
          void vid.play().catch(() => {});
        }
        setMediaTick((t) => t + 1);
      };
      vid.load();

      const el: OverlayElement = {
        id,
        type: 'video',
        name: file.name,
        src: url,
        x: 0.72,
        y: 0.06,
        width: 0.24,
        height: 0.24,
        opacity: 1,
        borderRadius: 14,
      };
      setOverlays((prev) => [...prev, el]);
      setSelectedElementId(id);
    },
    [isPlaying, pushHistorySnapshot]
  );

  const handleUpdateOverlay = useCallback(
    (id: string, patch: Partial<OverlayElement>) => {
      setOverlays((prev) =>
        prev.map((o) => (o.id === id ? { ...o, ...patch } : o))
      );
    },
    []
  );

  const handleUpdateOverlayBox = useCallback(
    (id: string, box: NormalizedBox) => {
      setOverlays((prev) =>
        prev.map((o) => (o.id === id ? { ...o, ...box } : o))
      );
    },
    []
  );

  const handleRemoveOverlay = useCallback(
    (id: string) => {
      pushHistorySnapshot();
      const media = overlayMediaMapRef.current.get(id);
      if (media instanceof HTMLVideoElement) {
        media.pause();
        media.src = '';
      }
      overlayMediaMapRef.current.delete(id);
      setOverlays((prev) => {
        const target = prev.find((o) => o.id === id);
        if (target?.src) URL.revokeObjectURL(target.src);
        return prev.filter((o) => o.id !== id);
      });
      if (selectedElementId === id) {
        setSelectedElementId('lyrics');
      }
    },
    [selectedElementId, pushHistorySnapshot]
  );

  // Lyrics Editing
  const handleRawLyricsChange = useCallback(
    (text: string) => {
      pushHistorySnapshot();
      setRawLyricsText(text);
      const rawRows = text
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((r) => r.trim())
        .filter((r) => r.length > 0);

      setLines((prev) =>
        rawRows.map((rowText, idx) => ({
          id: prev[idx]?.id ?? crypto.randomUUID(),
          text: rowText,
          startTime: prev[idx]?.startTime ?? null,
          endTime: prev[idx]?.endTime ?? null,
        }))
      );
    },
    [pushHistorySnapshot]
  );

  const handleLoadSampleLyrics = useCallback(() => {
    pushHistorySnapshot();
    setLines(SAMPLE_LINES);
    setRawLyricsText(SAMPLE_LINES.map((l) => l.text).join('\n'));
    setNextSyncIndex(0);
  }, [pushHistorySnapshot]);

  // Spacebar Sync Logic
  const getAccurateCurrentTime = useCallback(() => {
    if (audioUrl && audioRef.current) {
      return audioRef.current.currentTime;
    }
    return currentTime;
  }, [audioUrl, currentTime]);

  const handleMarkNextLine = useCallback(() => {
    pushHistorySnapshot();
    setLines((prev) => {
      if (nextSyncIndex >= prev.length) return prev;
      const now = Number(getAccurateCurrentTime().toFixed(2));
      const updated = [...prev];

      if (nextSyncIndex > 0) {
        const prevLine = updated[nextSyncIndex - 1];
        if (
          prevLine.startTime !== null &&
          (prevLine.endTime === null || prevLine.endTime > now)
        ) {
          updated[nextSyncIndex - 1] = {
            ...prevLine,
            endTime: Math.max(prevLine.startTime + 0.1, now),
          };
        }
      }

      updated[nextSyncIndex] = {
        ...updated[nextSyncIndex],
        startTime: now,
        endTime: null,
      };
      return updated;
    });

    setNextSyncIndex((idx) => Math.min(lines.length, idx + 1));
  }, [nextSyncIndex, lines.length, getAccurateCurrentTime, pushHistorySnapshot]);

  const handleMarkCurrentEnd = useCallback(() => {
    const activeIdx = nextSyncIndex - 1;
    if (activeIdx < 0 || activeIdx >= lines.length) return;
    pushHistorySnapshot();
    const now = Number(getAccurateCurrentTime().toFixed(2));
    setLines((prev) => {
      const updated = [...prev];
      const target = updated[activeIdx];
      if (target && target.startTime !== null) {
        updated[activeIdx] = {
          ...target,
          endTime: Math.max(target.startTime + 0.2, now),
        };
      }
      return updated;
    });
  }, [nextSyncIndex, lines.length, getAccurateCurrentTime, pushHistorySnapshot]);

  const handleUndoLastMark = useCallback(() => {
    pushHistorySnapshot();
    const targetIdx = Math.max(0, nextSyncIndex - 1);
    setLines((prev) => {
      const updated = [...prev];
      if (updated[targetIdx]) {
        updated[targetIdx] = {
          ...updated[targetIdx],
          startTime: null,
          endTime: null,
        };
      }
      if (targetIdx > 0 && updated[targetIdx - 1]) {
        updated[targetIdx - 1] = {
          ...updated[targetIdx - 1],
          endTime: null,
        };
      }
      return updated;
    });
    setNextSyncIndex(targetIdx);
  }, [nextSyncIndex, pushHistorySnapshot]);

  const handleResetTimings = useCallback(() => {
    pushHistorySnapshot();
    setLines((prev) =>
      prev.map((l) => ({ ...l, startTime: null, endTime: null }))
    );
    setNextSyncIndex(0);
  }, [pushHistorySnapshot]);

  const handleNudgeTime = useCallback(
    (index: number, field: 'startTime' | 'endTime', delta: number) => {
      pushHistorySnapshot();
      setLines((prev) => {
        const updated = [...prev];
        const line = updated[index];
        if (!line) return prev;
        const base = line[field] ?? currentTime;
        const nextVal = Math.max(0, Number((base + delta).toFixed(2)));
        updated[index] = { ...line, [field]: nextVal };
        return updated;
      });
    },
    [currentTime, pushHistorySnapshot]
  );

  // Keyboard shortcuts (Undo, Redo, Split, Sync, Play/Pause, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isTyping) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        if (isTyping) return;
        e.preventDefault();
        handleSplitAtPlayhead();
        return;
      }

      if (isTyping) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (isSyncMode) {
          if (!isPlaying) {
            handleTogglePlay();
          }
          handleMarkNextLine();
        } else {
          handleTogglePlay();
        }
      } else if (e.code === 'Enter' && isSyncMode) {
        e.preventDefault();
        handleMarkCurrentEnd();
      } else if (e.code === 'Backspace' && isSyncMode) {
        e.preventDefault();
        handleUndoLastMark();
      } else if (
        e.code === 'Delete' &&
        selectedElementId &&
        selectedElementId !== 'lyrics'
      ) {
        e.preventDefault();
        handleRemoveOverlay(selectedElementId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isSyncMode,
    isPlaying,
    selectedElementId,
    handleUndo,
    handleRedo,
    handleSplitAtPlayhead,
    handleTogglePlay,
    handleMarkNextLine,
    handleMarkCurrentEnd,
    handleUndoLastMark,
    handleRemoveOverlay,
  ]);

  // SRT Import / Export
  const handleImportSrt = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result ?? '');
        const parsed = file.name.toLowerCase().endsWith('.srt')
          ? parseSrtContent(content)
          : parseLrcOrText(content);
        if (parsed.length > 0) {
          pushHistorySnapshot();
          setLines(parsed);
          setRawLyricsText(parsed.map((l) => l.text).join('\n'));
          setNextSyncIndex(0);
        }
      };
      reader.readAsText(file, 'utf-8');
    },
    [pushHistorySnapshot]
  );

  const handleExportSrt = useCallback(async () => {
    const editedLines = mapLinesToEditedTimeline(
      lines,
      segments,
      effectiveDuration
    );
    const srt = generateSrtContent(editedLines, editedDuration);
    if (!srt) return;
    const safeTitle = (style.songTitle || 'karaoke')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-');
    const suggestedName = `${safeTitle}.srt`;
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });

    if (supportsSaveFilePicker()) {
      try {
        const handle = await pickSaveLocation(
          suggestedName,
          'Legenda SubRip (.srt)',
          'text/plain',
          ['.srt']
        );
        if (handle) {
          await writeBlobToHandle(handle, blob);
          return;
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }

    triggerFallbackDownload(blob, suggestedName);
  }, [lines, segments, effectiveDuration, editedDuration, style.songTitle]);

  // Video Export
  const handleStartExport = useCallback(async () => {
    const safeTitle = (style.songTitle || 'karaoke')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-');
    const { extension, mimeType } = getSupportedMimeType();
    const suggestedName = `${safeTitle}-${aspectRatio.replace(':', 'x')}-${resolution}.${extension}`;

    let fileHandle: SaveFilePickerHandle | null = null;
    if (supportsSaveFilePicker()) {
      try {
        fileHandle = await pickSaveLocation(
          suggestedName,
          extension === 'mp4' ? 'Vídeo MP4' : 'Vídeo WebM',
          mimeType.split(';')[0],
          [`.${extension}`]
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return;
        }
      }
    }

    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    }

    if (exportDownloadUrl) {
      URL.revokeObjectURL(exportDownloadUrl);
      setExportDownloadUrl(null);
    }

    lastExportBlobRef.current = null;
    setSavedDirectly(false);
    setExportError(null);
    setExportProgress(0);
    setExportTime(0);
    setExportFilename(fileHandle?.name ?? suggestedName);
    setIsExporting(true);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result = await exportKaraokeVideo({
        aspectRatio,
        resolution,
        audioUrl,
        duration: effectiveDuration,
        segments,
        lines,
        style,
        overlays,
        overlayMediaMap: overlayMediaMapRef.current,
        backgroundType,
        backgroundPreset,
        backgroundImage: backgroundImageEl,
        backgroundVideoUrl,
        signal: controller.signal,
        onProgress: (pct, t) => {
          setExportProgress(pct);
          setExportTime(t);
        },
      });

      lastExportBlobRef.current = result.blob;
      const url = URL.createObjectURL(result.blob);
      setExportDownloadUrl(url);

      if (fileHandle) {
        await writeBlobToHandle(fileHandle, result.blob);
        setSavedDirectly(true);
      } else {
        triggerFallbackDownload(result.blob, suggestedName);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setExportError(
          (err as Error).message || 'Ocorreu um erro ao renderizar o vídeo.'
        );
      }
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  }, [
    isPlaying,
    exportDownloadUrl,
    aspectRatio,
    resolution,
    audioUrl,
    effectiveDuration,
    segments,
    lines,
    style,
    overlays,
    backgroundType,
    backgroundPreset,
    backgroundImageEl,
    backgroundVideoUrl,
  ]);

  const handleSaveAsAnother = useCallback(async () => {
    const blob = lastExportBlobRef.current;
    if (!blob) return;
    const filename = exportFilename ?? 'karaoke-video.webm';
    const ext = filename.endsWith('.mp4') ? '.mp4' : '.webm';
    try {
      const handle = await pickSaveLocation(
        filename,
        ext === '.mp4' ? 'Vídeo MP4' : 'Vídeo WebM',
        ext === '.mp4' ? 'video/mp4' : 'video/webm',
        [ext]
      );
      if (handle) {
        await writeBlobToHandle(handle, blob);
        setExportFilename(handle.name);
        setSavedDirectly(true);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setExportError('Não foi possível salvar no local selecionado.');
      }
    }
  }, [exportFilename]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  const hasSyncedLines = lines.some((l) => l.startTime !== null);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#09090b] text-zinc-100 overflow-hidden select-none">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (d && Number.isFinite(d)) {
              setAudioDuration(d);
              const id = crypto.randomUUID();
              setSegments([{ id, sourceStart: 0, sourceEnd: d }]);
              setSelectedSegmentId(id);
            }
          }}
        />
      )}

      {backgroundVideoUrl && (
        <video
          ref={backgroundVideoRef}
          src={backgroundVideoUrl}
          muted
          loop
          playsInline
          className="hidden"
        />
      )}

      <HeaderBar
        aspectRatio={aspectRatio}
        onAspectRatioChange={setAspectRatio}
        resolution={resolution}
        onResolutionChange={setResolution}
        canUndo={pastRef.current.length > 0}
        canRedo={futureRef.current.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onImportSrt={handleImportSrt}
        onExportSrt={handleExportSrt}
        onOpenExportVideo={() => {
          setExportError(null);
          setIsExportModalOpen(true);
        }}
        hasSyncedLines={hasSyncedLines}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <MediaStylePanel
          audioName={audioName}
          audioDuration={audioDuration}
          onAudioUpload={handleAudioUpload}
          onAudioRemove={handleAudioRemove}
          backgroundType={backgroundType}
          onBackgroundTypeChange={setBackgroundType}
          backgroundPreset={backgroundPreset}
          onBackgroundPresetChange={setBackgroundPreset}
          backgroundImageName={backgroundImageName}
          onBackgroundImageUpload={handleBackgroundImageUpload}
          backgroundVideoName={backgroundVideoName}
          onBackgroundVideoUpload={handleBackgroundVideoUpload}
          style={style}
          onStyleChange={(patch) => setStyle((prev) => ({ ...prev, ...patch }))}
          overlays={overlays}
          selectedElementId={selectedElementId}
          onSelectElement={setSelectedElementId}
          onAddTextOverlay={handleAddTextOverlay}
          onAddImageOverlay={handleAddImageOverlay}
          onAddVideoOverlay={handleAddVideoOverlay}
          onUpdateOverlay={handleUpdateOverlay}
          onRemoveOverlay={handleRemoveOverlay}
        />

        <PreviewStage
          aspectRatio={aspectRatio}
          currentTime={currentTime}
          editedCurrentTime={editedCurrentTime}
          duration={effectiveDuration}
          segments={segments}
          selectedSegmentId={selectedSegmentId}
          isPlaying={isPlaying}
          volume={volume}
          isMuted={isMuted}
          playbackRate={playbackRate}
          hasAudio={Boolean(audioUrl)}
          lines={lines}
          style={style}
          overlays={overlays}
          overlayMediaMap={overlayMediaMapRef.current}
          selectedElementId={selectedElementId}
          backgroundType={backgroundType}
          backgroundPreset={backgroundPreset}
          backgroundImage={backgroundImageEl}
          backgroundVideo={backgroundVideoRef.current}
          isSyncMode={isSyncMode}
          onSelectElement={setSelectedElementId}
          onUpdateLyricsBox={(lyricsBox) =>
            setStyle((prev) => ({ ...prev, lyricsBox }))
          }
          onUpdateOverlayBox={handleUpdateOverlayBox}
          onDragStartSnapshot={pushHistorySnapshot}
          onSelectSegment={setSelectedSegmentId}
          onSeekEdited={handleSeekEdited}
          onSplitAtPlayhead={handleSplitAtPlayhead}
          onDeleteSelectedSegment={handleDeleteSelectedSegment}
          onResetSegments={handleResetSegments}
          onTogglePlay={handleTogglePlay}
          onRestart={handleRestart}
          onVolumeChange={(v) => {
            setVolume(v);
            if (v > 0 && isMuted) setIsMuted(false);
          }}
          onToggleMute={() => setIsMuted((m) => !m)}
          onPlaybackRateChange={setPlaybackRate}
        />

        <LyricsSyncPanel
          lines={lines}
          rawLyricsText={rawLyricsText}
          currentTime={currentTime}
          isSyncMode={isSyncMode}
          nextSyncIndex={nextSyncIndex}
          onRawLyricsChange={handleRawLyricsChange}
          onLoadSampleLyrics={handleLoadSampleLyrics}
          onToggleSyncMode={() => setIsSyncMode((m) => !m)}
          onMarkNextLine={handleMarkNextLine}
          onMarkCurrentEnd={handleMarkCurrentEnd}
          onUndoLastMark={handleUndoLastMark}
          onResetTimings={handleResetTimings}
          onSelectSyncIndex={setNextSyncIndex}
          onSeekToLine={(idx) => {
            const target = lines[idx];
            if (target?.startTime !== null && target?.startTime !== undefined) {
              handleSeekSource(Math.max(0, target.startTime - 0.3));
            }
          }}
          onNudgeTime={handleNudgeTime}
        />
      </div>

      <ExportModal
        isOpen={isExportModalOpen}
        isExporting={isExporting}
        progress={exportProgress}
        exportTime={exportTime}
        totalDuration={editedDuration}
        aspectRatio={aspectRatio}
        resolution={resolution}
        hasAudio={Boolean(audioUrl)}
        error={exportError}
        downloadUrl={exportDownloadUrl}
        downloadFilename={exportFilename}
        savedDirectly={savedDirectly}
        onResolutionChange={setResolution}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        onSaveAsAnother={handleSaveAsAnother}
        onExportSrt={handleExportSrt}
        onClose={() => {
          setExportDownloadUrl(null);
          setIsExportModalOpen(false);
        }}
      />
    </div>
  );
}

export default App;

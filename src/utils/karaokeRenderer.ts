import {
  BACKGROUND_PRESETS,
  type BackgroundPresetId,
  type BackgroundType,
  type LyricLine,
  type LyricStyle,
  type OverlayElement,
} from '../types/karaoke';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  currentTime: number;
  duration: number;
  lines: LyricLine[];
  style: LyricStyle;
  overlays: OverlayElement[];
  overlayMediaMap: Map<string, HTMLImageElement | HTMLVideoElement>;
  backgroundType: BackgroundType;
  backgroundPreset: BackgroundPresetId;
  backgroundImage: HTMLImageElement | null;
  backgroundVideo: HTMLVideoElement | null;
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  mediaWidth: number,
  mediaHeight: number,
  targetX: number,
  targetY: number,
  targetWidth: number,
  targetHeight: number
) {
  if (!mediaWidth || !mediaHeight || !targetWidth || !targetHeight) return;
  const mediaRatio = mediaWidth / mediaHeight;
  const targetRatio = targetWidth / targetHeight;

  let drawWidth = targetWidth;
  let drawHeight = targetHeight;
  let offsetX = targetX;
  let offsetY = targetY;

  if (mediaRatio > targetRatio) {
    drawHeight = targetHeight;
    drawWidth = targetHeight * mediaRatio;
    offsetX = targetX + (targetWidth - drawWidth) / 2;
  } else {
    drawWidth = targetWidth;
    drawHeight = targetWidth / mediaRatio;
    offsetY = targetY + (targetHeight - drawHeight) / 2;
  }

  ctx.drawImage(media, offsetX, offsetY, drawWidth, drawHeight);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPresetBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  currentTime: number,
  presetId: BackgroundPresetId
) {
  const preset =
    BACKGROUND_PRESETS.find((p) => p.id === presetId) ?? BACKGROUND_PRESETS[0];
  const [c1, c2, c3] = preset.colors;

  const grad = ctx.createLinearGradient(0, 0, width * 0.8, height);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.55, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const orbCount = 4;
  for (let i = 0; i < orbCount; i++) {
    const phase = currentTime * 0.25 + i * 1.7;
    const cx = width * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(phase * 0.7 + i)));
    const cy = height * (0.2 + 0.6 * (0.5 + 0.5 * Math.cos(phase * 0.5 + i * 2)));
    const radius = Math.min(width, height) * (0.28 + 0.08 * Math.sin(phase));

    const orbGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    orbGrad.addColorStop(0, i % 2 === 0 ? `${c3}44` : `${c2}55`);
    orbGrad.addColorStop(1, 'transparent');

    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || (words.length === 1 && words[0] === '')) return [];

  const wrapped: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${currentLine} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
    } else {
      wrapped.push(currentLine);
      currentLine = words[i];
    }
  }
  wrapped.push(currentLine);
  return wrapped;
}

interface SyncState {
  activeIdx: number;
  scrollIndex: number;
  activeProgress: number;
  nextUpcomingIdx: number;
  timeUntilNext: number | null;
}

function getSyncState(
  lines: LyricLine[],
  currentTime: number,
  duration: number
): SyncState {
  const syncedIndices: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startTime !== null && lines[i].text.trim().length > 0) {
      syncedIndices.push(i);
    }
  }

  if (syncedIndices.length === 0) {
    return {
      activeIdx: -1,
      scrollIndex: 0,
      activeProgress: 0,
      nextUpcomingIdx: -1,
      timeUntilNext: null,
    };
  }

  let activeIdx = -1;
  let lastPassedIdx = -1;
  let nextUpcomingIdx = -1;

  for (let k = 0; k < syncedIndices.length; k++) {
    const idx = syncedIndices[k];
    const start = lines[idx].startTime!;
    const nextIdx = k + 1 < syncedIndices.length ? syncedIndices[k + 1] : -1;
    const explicitEnd = lines[idx].endTime;
    const fallbackEnd =
      nextIdx !== -1
        ? lines[nextIdx].startTime!
        : duration > start
          ? duration
          : start + 5;
    const end =
      explicitEnd !== null && explicitEnd > start ? explicitEnd : fallbackEnd;

    if (currentTime >= start && currentTime < end) {
      activeIdx = idx;
      nextUpcomingIdx = nextIdx;
      break;
    }
    if (currentTime >= start) {
      lastPassedIdx = idx;
    } else if (nextUpcomingIdx === -1) {
      nextUpcomingIdx = idx;
    }
  }

  const transitionDuration = 0.38;

  if (activeIdx !== -1) {
    const start = lines[activeIdx].startTime!;
    const nextStart =
      nextUpcomingIdx !== -1 ? lines[nextUpcomingIdx].startTime! : duration;
    const explicitEnd = lines[activeIdx].endTime;
    const end =
      explicitEnd !== null && explicitEnd > start
        ? explicitEnd
        : Math.max(start + 0.5, nextStart || start + 4);

    const activeProgress = Math.max(
      0,
      Math.min(1, (currentTime - start) / Math.max(0.2, end - start))
    );

    const prevSyncedPos = syncedIndices.indexOf(activeIdx) - 1;
    const prevIdx = prevSyncedPos >= 0 ? syncedIndices[prevSyncedPos] : activeIdx;
    const t = easeOutCubic((currentTime - start) / transitionDuration);
    const scrollIndex = prevIdx + (activeIdx - prevIdx) * t;

    return {
      activeIdx,
      scrollIndex,
      activeProgress,
      nextUpcomingIdx,
      timeUntilNext: null,
    };
  }

  if (lastPassedIdx === -1 && nextUpcomingIdx !== -1) {
    const firstStart = lines[nextUpcomingIdx].startTime!;
    return {
      activeIdx: -1,
      scrollIndex: nextUpcomingIdx,
      activeProgress: 0,
      nextUpcomingIdx,
      timeUntilNext: Math.max(0, firstStart - currentTime),
    };
  }

  if (lastPassedIdx !== -1 && nextUpcomingIdx !== -1) {
    const nextStart = lines[nextUpcomingIdx].startTime!;
    const gapTime = nextStart - currentTime;
    const scrollTarget =
      gapTime < 1.2
        ? lastPassedIdx +
          (nextUpcomingIdx - lastPassedIdx) * easeOutCubic(1 - gapTime / 1.2)
        : lastPassedIdx + 0.5;
    return {
      activeIdx: -1,
      scrollIndex: scrollTarget,
      activeProgress: 0,
      nextUpcomingIdx,
      timeUntilNext: Math.max(0, gapTime),
    };
  }

  return {
    activeIdx: -1,
    scrollIndex: lastPassedIdx !== -1 ? lastPassedIdx : 0,
    activeProgress: 0,
    nextUpcomingIdx: -1,
    timeUntilNext: null,
  };
}

function renderOverlays(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scaleFactor: number,
  overlays: OverlayElement[],
  overlayMediaMap: Map<string, HTMLImageElement | HTMLVideoElement>
) {
  for (const el of overlays) {
    const boxX = el.x * width;
    const boxY = el.y * height;
    const boxW = el.width * width;
    const boxH = el.height * height;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity ?? 1));

    if (el.type === 'image' || el.type === 'video') {
      const media = overlayMediaMap.get(el.id);
      if (media) {
        const radius = (el.borderRadius ?? 0) * scaleFactor;
        if (radius > 0) {
          drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, radius);
          ctx.clip();
        }
        if (
          el.type === 'image' &&
          media instanceof HTMLImageElement &&
          media.complete &&
          media.naturalWidth > 0
        ) {
          drawCoverMedia(
            ctx,
            media,
            media.naturalWidth,
            media.naturalHeight,
            boxX,
            boxY,
            boxW,
            boxH
          );
        } else if (
          el.type === 'video' &&
          media instanceof HTMLVideoElement &&
          media.readyState >= 2 &&
          media.videoWidth > 0
        ) {
          drawCoverMedia(
            ctx,
            media,
            media.videoWidth,
            media.videoHeight,
            boxX,
            boxY,
            boxW,
            boxH
          );
        }
      }
    } else if (el.type === 'text') {
      const rawText = el.text ?? '';
      const displayText = el.uppercase ? rawText.toUpperCase() : rawText;
      const fontSizePx = Math.round((el.fontSize ?? 44) * scaleFactor);
      const fontStyle = el.fontStyle ?? 'normal';
      const fontWeight = el.fontWeight ?? '700';
      const fontFamily = el.fontFamily ?? 'Montserrat';
      const align = el.textAlign ?? 'center';

      ctx.font = `${fontStyle} ${fontWeight} ${fontSizePx}px "${fontFamily}", sans-serif`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';

      const wrapped = wrapText(ctx, displayText, Math.max(20, boxW * 0.94));
      const lineHeight = fontSizePx * 1.25;
      const startY =
        boxY + boxH / 2 - ((wrapped.length - 1) * lineHeight) / 2;
      const anchorX =
        align === 'left'
          ? boxX + boxW * 0.03
          : align === 'right'
            ? boxX + boxW * 0.97
            : boxX + boxW / 2;

      for (let i = 0; i < wrapped.length; i++) {
        const ly = startY + i * lineHeight;
        if (el.strokeEnabled) {
          ctx.save();
          ctx.lineJoin = 'round';
          ctx.miterLimit = 2;
          ctx.lineWidth = Math.max(2, fontSizePx * 0.1);
          ctx.strokeStyle = el.strokeColor ?? '#09090b';
          ctx.strokeText(wrapped[i], anchorX, ly);
          ctx.restore();
        }
        if (el.glowEnabled) {
          ctx.shadowColor = el.glowColor ?? '#a855f7';
          ctx.shadowBlur = 16 * scaleFactor;
        }
        ctx.fillStyle = el.color ?? '#ffffff';
        ctx.fillText(wrapped[i], anchorX, ly);
      }
    }

    ctx.restore();
  }
}

export function renderKaraokeFrame(params: RenderFrameParams): void {
  const {
    ctx,
    width,
    height,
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
  } = params;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background layer
  const scaleFactor = Math.min(width, height) / 1080;
  if (style.backgroundBlur > 0) {
    ctx.filter = `blur(${Math.round(style.backgroundBlur * scaleFactor)}px)`;
  }

  const bleed = style.backgroundBlur > 0 ? 40 * scaleFactor : 0;
  if (
    backgroundType === 'video' &&
    backgroundVideo &&
    backgroundVideo.readyState >= 2 &&
    backgroundVideo.videoWidth > 0
  ) {
    drawCoverMedia(
      ctx,
      backgroundVideo,
      backgroundVideo.videoWidth,
      backgroundVideo.videoHeight,
      -bleed,
      -bleed,
      width + bleed * 2,
      height + bleed * 2
    );
  } else if (
    backgroundType === 'image' &&
    backgroundImage &&
    backgroundImage.complete &&
    backgroundImage.naturalWidth > 0
  ) {
    drawCoverMedia(
      ctx,
      backgroundImage,
      backgroundImage.naturalWidth,
      backgroundImage.naturalHeight,
      -bleed,
      -bleed,
      width + bleed * 2,
      height + bleed * 2
    );
  } else {
    drawPresetBackground(ctx, width, height, currentTime, backgroundPreset);
  }

  ctx.filter = 'none';

  // 2. Dimming & Vignette overlay
  if (style.backgroundDim > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.9, Math.max(0, style.backgroundDim))})`;
    ctx.fillRect(0, 0, width, height);
  }

  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // 3. Optional Song Title / Artist Header
  if (
    style.showTitleBanner &&
    (style.songTitle.trim() || style.artistName.trim())
  ) {
    const topPad = height * 0.055;
    const titleSize = Math.round(24 * scaleFactor);
    const artistSize = Math.round(16 * scaleFactor);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.85;

    if (style.songTitle.trim()) {
      ctx.font = `700 ${titleSize}px "${style.fontFamily}", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 8 * scaleFactor;
      ctx.fillText(style.songTitle.trim(), width / 2, topPad);
    }

    if (style.artistName.trim()) {
      ctx.font = `500 ${artistSize}px "${style.fontFamily}", sans-serif`;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
      ctx.fillText(
        style.artistName.trim(),
        width / 2,
        topPad + titleSize * 1.1
      );
    }
    ctx.restore();
  }

  // 4. Custom Overlay Elements (Images, Videos, Extra Texts)
  if (overlays.length > 0) {
    renderOverlays(ctx, width, height, scaleFactor, overlays, overlayMediaMap);
  }

  // 5. Main Karaoke Lyrics Box (Movable & Resizable!)
  const lBox = style.lyricsBox;
  const boxX = lBox.x * width;
  const boxY = lBox.y * height;
  const boxW = lBox.width * width;
  const boxH = lBox.height * height;
  const boxCenterX = boxX + boxW / 2;
  const boxCenterY = boxY + boxH / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(boxX, boxY, boxW, boxH);
  ctx.clip();

  const validLines = lines.filter((l) => l.text.trim().length > 0);
  if (validLines.length === 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(32 * scaleFactor)}px "${style.fontFamily}", sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText(
      'Insira a letra da música no painel direito',
      boxCenterX,
      boxCenterY
    );
    ctx.restore();
    ctx.restore();
    return;
  }

  const sync = getSyncState(lines, currentTime, duration);
  const baseFontSize = Math.round(
    style.fontSize * scaleFactor * (width < height ? 0.88 : 1)
  );
  const activeScale = style.activeScale ?? 1.32;
  const maxTextWidth = Math.max(40, boxW * 0.94);
  const lineBlockSpacing = baseFontSize * style.lineSpacing * 1.45;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Countdown dots before next line
  if (
    sync.activeIdx === -1 &&
    sync.timeUntilNext !== null &&
    sync.timeUntilNext > 0.4
  ) {
    const dotY = boxCenterY - lineBlockSpacing * 0.85;
    const dotRadius = 7 * scaleFactor;
    const dotGap = 24 * scaleFactor;
    const activeDots = Math.min(3, Math.ceil(sync.timeUntilNext));
    for (let d = 0; d < 3; d++) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(boxCenterX + (d - 1) * dotGap, dotY, dotRadius, 0, Math.PI * 2);
      ctx.fillStyle =
        d < activeDots ? style.activeColor : 'rgba(255,255,255,0.22)';
      if (d < activeDots && style.glowEnabled) {
        ctx.shadowColor = style.glowColor;
        ctx.shadowBlur = 12 * scaleFactor;
      }
      ctx.fill();
      ctx.restore();
    }
  }

  const displayTexts = lines.map((l) =>
    style.uppercase ? l.text.toUpperCase() : l.text
  );

  // Measure wrapped lines with active line's larger scale
  const wrappedPerLine = displayTexts.map((text, idx) => {
    const isActive = idx === sync.activeIdx;
    const fontScale = isActive ? activeScale : 1;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${Math.round(baseFontSize * fontScale)}px "${style.fontFamily}", sans-serif`;
    return wrapText(ctx, text, maxTextWidth);
  });

  const lineHeights = wrappedPerLine.map((subLines, idx) => {
    const isActive = idx === sync.activeIdx;
    const count = Math.max(1, subLines.length);
    const scaleMult = isActive ? activeScale : 1;
    return (
      count * baseFontSize * scaleMult * style.lineSpacing +
      baseFontSize * 0.55
    );
  });

  const getCumulativeY = (targetIdx: number): number => {
    const floorIdx = Math.floor(targetIdx);
    const frac = targetIdx - floorIdx;
    let y = 0;
    for (
      let i = 0;
      i < Math.max(0, Math.min(floorIdx, lineHeights.length));
      i++
    ) {
      y += lineHeights[i];
    }
    if (floorIdx >= 0 && floorIdx < lineHeights.length) {
      y += lineHeights[floorIdx] * frac;
    }
    return y;
  };

  const scrollOffsetY = getCumulativeY(sync.scrollIndex);

  let runningY = 0;
  for (let i = 0; i < lines.length; i++) {
    const subLines = wrappedPerLine[i];
    const blockHeight = lineHeights[i];
    const yCenter = boxCenterY + (runningY - scrollOffsetY);
    runningY += blockHeight;

    if (subLines.length === 0) continue;
    if (yCenter < boxY - blockHeight || yCenter > boxY + boxH + blockHeight) {
      continue;
    }

    const isActive = i === sync.activeIdx;
    const isPast =
      sync.activeIdx !== -1 ? i < sync.activeIdx : i < sync.scrollIndex;
    const distance = Math.abs(i - sync.scrollIndex);

    let alpha = 1;
    if (!isActive) {
      alpha = Math.max(0.08, 0.72 - distance * 0.22);
      if (isPast) alpha *= 0.75;
    }

    const fontScale = isActive
      ? activeScale
      : Math.max(0.86, 1 - distance * 0.03);
    const fontSizePx = Math.round(baseFontSize * fontScale);
    const subLineHeight = fontSizePx * style.lineSpacing * 0.86;
    const startSubY = yCenter - ((subLines.length - 1) * subLineHeight) / 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${style.fontStyle} ${isActive ? style.fontWeight : '600'} ${fontSizePx}px "${style.fontFamily}", sans-serif`;

    for (let s = 0; s < subLines.length; s++) {
      const text = subLines[s];
      const lineY = startSubY + s * subLineHeight;

      if (style.strokeEnabled) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.lineWidth = Math.max(3, fontSizePx * 0.11);
        ctx.strokeStyle = style.strokeColor;
        ctx.strokeText(text, boxCenterX, lineY);
        ctx.restore();
      }

      if (isActive) {
        if (style.glowEnabled) {
          ctx.shadowColor = style.glowColor;
          ctx.shadowBlur = 24 * scaleFactor;
        }

        if (style.highlightSweep) {
          ctx.fillStyle = style.inactiveColor;
          ctx.fillText(text, boxCenterX, lineY);

          const textWidth = ctx.measureText(text).width;
          const totalChars = subLines.join('').length || 1;
          const charsBefore = subLines.slice(0, s).join('').length;
          const lineStartFrac = charsBefore / totalChars;
          const lineEndFrac = (charsBefore + text.length) / totalChars;
          const localProgress = Math.max(
            0,
            Math.min(
              1,
              (sync.activeProgress - lineStartFrac) /
                Math.max(0.01, lineEndFrac - lineStartFrac)
            )
          );

          if (localProgress > 0) {
            ctx.save();
            ctx.beginPath();
            const leftX = boxCenterX - textWidth / 2 - 12;
            const clipWidth = (textWidth + 24) * localProgress;
            ctx.rect(leftX, lineY - fontSizePx, clipWidth, fontSizePx * 2);
            ctx.clip();
            ctx.fillStyle = style.activeColor;
            ctx.fillText(text, boxCenterX, lineY);
            ctx.restore();
          }
        } else {
          ctx.fillStyle = style.activeColor;
          ctx.fillText(text, boxCenterX, lineY);
        }
      } else {
        ctx.fillStyle = isPast ? style.sungColor : style.inactiveColor;
        ctx.fillText(text, boxCenterX, lineY);
      }
    }

    ctx.restore();
  }

  ctx.restore(); // end lyricsBox clip
  ctx.restore();
}

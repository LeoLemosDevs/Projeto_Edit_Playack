import type { LyricLine } from '../types/karaoke';

export function formatTimeDisplay(seconds: number | null): string {
  if (seconds === null || Number.isNaN(seconds) || seconds < 0) {
    return '--:--.--';
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function formatSrtTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe % 1) * 1000);
  const adjustedMs = ms === 1000 ? 999 : ms;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(adjustedMs).padStart(3, '0')}`;
}

export function parseSrtTimestamp(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length !== 3) return 0;
  const hrs = Number.parseFloat(parts[0]) || 0;
  const mins = Number.parseFloat(parts[1]) || 0;
  const secs = Number.parseFloat(parts[2]) || 0;
  return hrs * 3600 + mins * 60 + secs;
}

export function generateSrtContent(
  lines: LyricLine[],
  totalDuration: number
): string {
  const syncedLines = lines.filter(
    (l) => l.text.trim().length > 0 && l.startTime !== null
  );

  return syncedLines
    .map((line, idx) => {
      const start = line.startTime ?? 0;
      const nextLine = syncedLines[idx + 1];
      let end = line.endTime;
      if (end === null || end <= start) {
        if (nextLine && nextLine.startTime !== null && nextLine.startTime > start) {
          end = nextLine.startTime;
        } else if (totalDuration > start) {
          end = Math.min(start + 5, totalDuration);
        } else {
          end = start + 4;
        }
      }
      return `${idx + 1}\n${formatSrtTimestamp(start)} --> ${formatSrtTimestamp(end)}\n${line.text.trim()}`;
    })
    .join('\n\n');
}

export function parseSrtContent(raw: string): LyricLine[] {
  const blocks = raw
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n\s*\n/);

  const result: LyricLine[] = [];
  for (const block of blocks) {
    const rows = block.split('\n').map((r) => r.trim());
    const timeRowIdx = rows.findIndex((r) => r.includes('-->'));
    if (timeRowIdx === -1) continue;
    const [startStr, endStr] = rows[timeRowIdx].split('-->');
    const startTime = parseSrtTimestamp(startStr);
    const endTime = parseSrtTimestamp(endStr);
    const text = rows.slice(timeRowIdx + 1).join(' ').trim();
    if (!text) continue;
    result.push({
      id: crypto.randomUUID(),
      text,
      startTime,
      endTime,
    });
  }
  return result;
}

export function parseLrcOrText(raw: string): LyricLine[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const lrcRegex = /^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]\s*(.*)$/;
  const parsed: LyricLine[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const match = trimmed.match(lrcRegex);
    if (match) {
      const mins = Number.parseInt(match[1], 10);
      const secs = Number.parseFloat(match[2]);
      const text = match[3].trim();
      if (text) {
        parsed.push({
          id: crypto.randomUUID(),
          text,
          startTime: mins * 60 + secs,
          endTime: null,
        });
      }
    } else {
      parsed.push({
        id: crypto.randomUUID(),
        text: trimmed,
        startTime: null,
        endTime: null,
      });
    }
  }

  // Fill endTime for LRC lines based on next line's startTime
  for (let i = 0; i < parsed.length - 1; i++) {
    if (parsed[i].startTime !== null && parsed[i + 1].startTime !== null && parsed[i].endTime === null) {
      parsed[i].endTime = parsed[i + 1].startTime;
    }
  }

  return parsed;
}

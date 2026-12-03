import type { LyricLine, TimelineSegment } from '../types/karaoke';

export function getEditedDuration(segments: TimelineSegment[]): number {
  return segments.reduce(
    (sum, s) => sum + Math.max(0, s.sourceEnd - s.sourceStart),
    0
  );
}

export function editedTimeToSourceTime(
  segments: TimelineSegment[],
  editedTime: number
): { sourceTime: number; segmentIndex: number; segment: TimelineSegment } | null {
  if (segments.length === 0) return null;
  let acc = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segDur = Math.max(0, seg.sourceEnd - seg.sourceStart);
    if (editedTime <= acc + segDur || i === segments.length - 1) {
      const offset = Math.max(0, Math.min(segDur, editedTime - acc));
      return {
        sourceTime: seg.sourceStart + offset,
        segmentIndex: i,
        segment: seg,
      };
    }
    acc += segDur;
  }
  const last = segments[segments.length - 1];
  return {
    sourceTime: last.sourceEnd,
    segmentIndex: segments.length - 1,
    segment: last,
  };
}

export function sourceTimeToEditedTime(
  segments: TimelineSegment[],
  sourceTime: number
): number | null {
  let acc = 0;
  for (const seg of segments) {
    if (sourceTime >= seg.sourceStart && sourceTime <= seg.sourceEnd) {
      return acc + (sourceTime - seg.sourceStart);
    }
    acc += Math.max(0, seg.sourceEnd - seg.sourceStart);
  }
  return null;
}

export function findSegmentAtSourceTime(
  segments: TimelineSegment[],
  sourceTime: number
): number {
  return segments.findIndex(
    (s) => sourceTime >= s.sourceStart - 0.02 && sourceTime <= s.sourceEnd + 0.02
  );
}

export function splitSegmentAtEditedTime(
  segments: TimelineSegment[],
  editedTime: number
): { nextSegments: TimelineSegment[]; newSegmentId: string } | null {
  const mapped = editedTimeToSourceTime(segments, editedTime);
  if (!mapped) return null;
  const { sourceTime, segmentIndex, segment } = mapped;

  // Require at least 0.25s on each side to avoid zero-length slivers
  if (
    sourceTime - segment.sourceStart < 0.25 ||
    segment.sourceEnd - sourceTime < 0.25
  ) {
    return null;
  }

  const newId = crypto.randomUUID();
  const left: TimelineSegment = {
    id: segment.id,
    sourceStart: segment.sourceStart,
    sourceEnd: Number(sourceTime.toFixed(2)),
  };
  const right: TimelineSegment = {
    id: newId,
    sourceStart: Number(sourceTime.toFixed(2)),
    sourceEnd: segment.sourceEnd,
  };

  const nextSegments = [
    ...segments.slice(0, segmentIndex),
    left,
    right,
    ...segments.slice(segmentIndex + 1),
  ];

  return { nextSegments, newSegmentId: newId };
}

export function deleteSegmentById(
  segments: TimelineSegment[],
  segmentId: string
): TimelineSegment[] | null {
  if (segments.length <= 1) return null; // Keep at least 1 segment
  const next = segments.filter((s) => s.id !== segmentId);
  if (next.length === segments.length) return null;
  return next;
}

/**
 * Remaps synced lyrics into edited timeline coordinates for SRT export,
 * clipping or omitting lines that fall outside kept segments.
 */
export function mapLinesToEditedTimeline(
  lines: LyricLine[],
  segments: TimelineSegment[],
  sourceDuration: number
): LyricLine[] {
  const result: LyricLine[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startTime === null || !line.text.trim()) continue;
    const nextStart =
      lines.slice(i + 1).find((l) => l.startTime !== null)?.startTime ?? null;
    const rawEnd =
      line.endTime !== null && line.endTime > line.startTime
        ? line.endTime
        : nextStart !== null && nextStart > line.startTime
          ? nextStart
          : Math.min(sourceDuration, line.startTime + 4);

    let acc = 0;
    for (const seg of segments) {
      const segDur = Math.max(0, seg.sourceEnd - seg.sourceStart);
      const overlapStart = Math.max(line.startTime, seg.sourceStart);
      const overlapEnd = Math.min(rawEnd, seg.sourceEnd);

      if (overlapEnd > overlapStart + 0.05) {
        result.push({
          id: `${line.id}-${seg.id}`,
          text: line.text,
          startTime: acc + (overlapStart - seg.sourceStart),
          endTime: acc + (overlapEnd - seg.sourceStart),
        });
      }
      acc += segDur;
    }
  }

  return result;
}

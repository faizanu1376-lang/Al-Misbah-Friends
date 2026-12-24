import type {
  Club,
  CompetitionResult,
  HighlightEntry,
  OutreachEntry,
  ParticipantEntry,
} from '../types';

/**
 * Computes tie-aware ranks from marks (standard competition ranking: 1, 1, 3).
 * Preserves manually entered rank if marks are absent.
 */
export function assignRanksWithTies(entries: ParticipantEntry[]): ParticipantEntry[] {
  const hasAnyMarks = entries.some((e) => typeof e.marks === 'number' && !Number.isNaN(e.marks));
  if (!hasAnyMarks) {
    return entries;
  }

  const withMarks = entries
    .map((e, index) => ({ e, index }))
    .filter((item) => typeof item.e.marks === 'number' && !Number.isNaN(item.e.marks))
    .sort((a, b) => (b.e.marks as number) - (a.e.marks as number));

  const rankByIndex = new Map<number, number>();
  let lastScore: number | null = null;
  let currentRank = 0;

  withMarks.forEach((item, pos) => {
    const score = item.e.marks as number;
    if (lastScore === null || score !== lastScore) {
      currentRank = pos + 1;
      lastScore = score;
    }
    rankByIndex.set(item.index, currentRank);
  });

  return entries.map((entry, idx) => {
    const autoRank = rankByIndex.get(idx);
    if (typeof autoRank === 'number') {
      return { ...entry, rank: autoRank };
    }
    return entry;
  });
}

export function getPodiumGroups(result: CompetitionResult): {
  first: ParticipantEntry[];
  second: ParticipantEntry[];
  third: ParticipantEntry[];
  others: ParticipantEntry[];
} {
  const normalized = assignRanksWithTies(
    result.entries && result.entries.length > 0
      ? result.entries
      : [
          result.firstPlaceName ? { id: 'f', studentName: result.firstPlaceName, rank: 1 } : null,
          result.secondPlaceName ? { id: 's', studentName: result.secondPlaceName, rank: 2 } : null,
          result.thirdPlaceName ? { id: 't', studentName: result.thirdPlaceName, rank: 3 } : null,
        ].filter(Boolean) as ParticipantEntry[]
  );

  const first = normalized.filter((e) => e.rank === 1);
  const second = normalized.filter((e) => e.rank === 2);
  const third = normalized.filter((e) => e.rank === 3);
  const others = normalized.filter((e) => !e.rank || e.rank > 3);

  return { first, second, third, others };
}

/**
 * Sync legacy summary fields on a result record so existing views stay consistent.
 */
export function normalizeResultRecord(result: CompetitionResult): CompetitionResult {
  const rankedEntries = assignRanksWithTies(result.entries || []);
  const first = rankedEntries.filter((e) => e.rank === 1).map((e) => e.studentName);
  const second = rankedEntries.filter((e) => e.rank === 2).map((e) => e.studentName);
  const third = rankedEntries.filter((e) => e.rank === 3).map((e) => e.studentName);

  return {
    ...result,
    entries: rankedEntries,
    firstPlaceName: first.join(', ') || result.firstPlaceName || '—',
    secondPlaceName: second.join(', ') || result.secondPlaceName || '—',
    thirdPlaceName: third.join(', ') || result.thirdPlaceName || '—',
  };
}

/**
 * Club Award Rule:
 * 5 points per program conducted; 8 points if poster uploaded (5 + 3 bonus).
 */
export function getProgramClubPoints(result: CompetitionResult): number {
  return result.posterUrl && result.posterUrl.trim().length > 0 ? 8 : 5;
}

export interface ClubStanding {
  club: Club;
  programCount: number;
  posterCount: number;
  totalPoints: number;
}

export function computeClubStandings(
  clubs: Club[],
  results: CompetitionResult[],
  periodId?: string
): ClubStanding[] {
  const relevant = periodId ? results.filter((r) => r.periodId === periodId) : results;

  return clubs
    .map((club) => {
      const clubResults = relevant.filter((r) => r.clubId === club.id);
      const posterCount = clubResults.filter((r) => Boolean(r.posterUrl && r.posterUrl.trim())).length;
      const totalPoints = clubResults.reduce((sum, r) => sum + getProgramClubPoints(r), 0);
      return {
        club,
        programCount: clubResults.length,
        posterCount,
        totalPoints,
      };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints || b.programCount - a.programCount);
}

export interface BestPerformerStat {
  studentName: string;
  eventCount: number;
  totalPoints: number;
  averageScore: number;
}

function getPointsForRank(rank: number | null | undefined, result: CompetitionResult): number {
  if (rank === 1) return result.pointsFirst || 50;
  if (rank === 2) return result.pointsSecond || 30;
  if (rank === 3) return result.pointsThird || 15;
  return 5;
}

/**
 * Top performers aggregated across ALL clubs + Highlights + Outreach.
 * Strictly returns studentName, eventCount, averageScore, and totalPoints (NO club name!).
 */
export function computeTopPerformers(
  results: CompetitionResult[],
  highlights: HighlightEntry[] = [],
  outreach: OutreachEntry[] = [],
  periodId?: string
): BestPerformerStat[] {
  const map = new Map<
    string,
    { displayName: string; events: number; points: number; scoreSum: number; scoreCount: number }
  >();

  const touch = (rawName: string) => {
    const clean = rawName.trim().toUpperCase();
    if (!clean) return null;
    if (!map.has(clean)) {
      map.set(clean, { displayName: clean, events: 0, points: 0, scoreSum: 0, scoreCount: 0 });
    }
    return map.get(clean)!;
  };

  const scopedResults = periodId ? results.filter((r) => r.periodId === periodId) : results;

  for (const res of scopedResults) {
    const ranked = assignRanksWithTies(res.entries || []);
    for (const entry of ranked) {
      const rec = touch(entry.studentName);
      if (!rec) continue;
      rec.events += 1;
      const pts = getPointsForRank(entry.rank, res);
      rec.points += pts;
      if (typeof entry.marks === 'number' && typeof entry.totalMarks === 'number' && entry.totalMarks > 0) {
        rec.scoreSum += (entry.marks / entry.totalMarks) * 100;
        rec.scoreCount += 1;
      } else {
        rec.scoreSum += pts;
        rec.scoreCount += 1;
      }
    }
  }

  for (const h of highlights) {
    const rec = touch(h.studentName);
    if (!rec) continue;
    rec.events += 1;
    const pts = Number(h.points) || 10;
    rec.points += pts;
    rec.scoreSum += pts;
    rec.scoreCount += 1;
  }

  for (const o of outreach) {
    const rec = touch(o.studentName);
    if (!rec) continue;
    rec.events += 1;
    const pts = Number(o.points) || 10;
    rec.points += pts;
    rec.scoreSum += pts;
    rec.scoreCount += 1;
  }

  return Array.from(map.values())
    .map((r) => ({
      studentName: r.displayName,
      eventCount: r.events,
      totalPoints: r.points,
      averageScore: r.scoreCount > 0 ? Math.round((r.scoreSum / r.scoreCount) * 10) / 10 : 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || b.eventCount - a.eventCount);
}

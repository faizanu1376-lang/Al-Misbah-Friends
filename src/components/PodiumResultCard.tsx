import { Award, Crown, Medal, X } from 'lucide-react';
import { useState } from 'react';
import { isSafeMediaUrl } from '../lib/api';
import { getPodiumGroups } from '../lib/scoring';
import type { CompetitionResult, ParticipantEntry } from '../types';
import { MediaFrame } from './MediaFrame';

interface PodiumResultCardProps {
  result: CompetitionResult;
  clubName: string;
  onSelectWinner?: (name: string, adNo?: string) => void;
}

function formatDate(dateStr: string): string {
  try {
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function formatMarkLine(entry: ParticipantEntry): string {
  const parts: string[] = [];
  if (typeof entry.marks === 'number') {
    parts.push(
      typeof entry.totalMarks === 'number' && entry.totalMarks > 0
        ? `${entry.marks}/${entry.totalMarks}`
        : `${entry.marks} marks`
    );
  }
  if (entry.grade && entry.grade.trim()) {
    parts.push(`Grade ${entry.grade.trim()}`);
  }
  return parts.join(' · ');
}

export function PodiumResultCard({ result, clubName, onSelectWinner }: PodiumResultCardProps) {
  const [posterOpen, setPosterOpen] = useState(false);
  const { first, second, third, others } = getPodiumGroups(result);
  const hasPoster = isSafeMediaUrl(result.posterUrl);

  return (
    <>
      <article className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-5 sm:p-8 transition-colors">
        {/* Top Head: Program Name + Club + Date + Optional Poster preview */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="text-center sm:text-left flex-1">
            <div className="text-xs font-medium text-[var(--ink-muted)] mb-1.5">
              <span>{clubName}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatDate(result.date)}</span>
              {result.conductedBy && (
                <>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>By {result.conductedBy}</span>
                </>
              )}
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink-main)] tracking-tight text-balance uppercase">
              {result.programName}
            </h3>
          </div>

          {hasPoster && (
            <button
              type="button"
              onClick={() => setPosterOpen(true)}
              className="mx-auto sm:mx-0 w-20 h-20 rounded-xl overflow-hidden border border-[var(--border-line)] shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
              aria-label={`View poster for ${result.programName}`}
            >
              <MediaFrame
                src={result.posterUrl}
                alt={`${result.programName} poster`}
                className="w-full h-full"
                fallbackTitle="Poster"
              />
            </button>
          )}
        </div>

        {/* 1st Place: LARGE Prominent Centerpiece Box (supports ties!) */}
        <div
          style={{
            background: 'linear-gradient(135deg, var(--accent-deep) 0%, var(--accent-mid) 100%)',
          }}
          className="relative overflow-hidden rounded-2xl text-white p-6 sm:p-8 mb-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#F3D58D] uppercase">
                <Crown className="w-4 h-4" strokeWidth={1.9} />
                <span>
                  1st Place {first.length > 1 ? `· Tie (${first.length})` : '· Winner'}
                </span>
              </div>

              {first.length === 0 ? (
                <div className="font-display text-2xl text-white/60">—</div>
              ) : (
                <div className="space-y-2.5">
                  {first.map((entry) => {
                    const meta = formatMarkLine(entry);
                    return (
                      <div key={entry.id}>
                        <button
                          type="button"
                          onClick={() => onSelectWinner?.(entry.studentName)}
                          className="text-left font-display text-2xl sm:text-4xl font-semibold leading-tight tracking-tight hover:underline cursor-pointer"
                        >
                          {entry.studentName}
                        </button>
                        {meta && (
                          <div className="text-xs font-mono tabular-nums text-white/80 mt-0.5">
                            {meta}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="sm:text-right shrink-0">
              <div className="font-display text-5xl sm:text-6xl font-bold leading-none text-[#F3D58D]/90 tabular-nums">
                01
              </div>
              <div className="text-xs font-mono tabular-nums text-white/75 mt-1">
                +{result.pointsFirst || 50} pts
              </div>
            </div>
          </div>
        </div>

        {/* 2nd Place (Medium Box, LEFT side) & 3rd Place (Smaller Box, RIGHT side) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
          <div className="sm:col-span-7 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-line)] p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] uppercase tracking-wide">
                <Medal className="w-4 h-4" strokeWidth={1.8} />
                <span>
                  2nd Place {second.length > 1 ? `· Tie (${second.length})` : ''}
                </span>
              </div>
              <span className="font-display text-3xl font-bold text-[var(--ink-muted)]/60 leading-none tabular-nums">
                02
              </span>
            </div>
            {second.length === 0 ? (
              <div className="font-display text-lg text-[var(--ink-muted)]/70">
                {first.length > 1 ? 'Shared 1st Rank' : '—'}
              </div>
            ) : (
              <div className="space-y-2">
                {second.map((entry) => {
                  const meta = formatMarkLine(entry);
                  return (
                    <div key={entry.id}>
                      <button
                        type="button"
                        onClick={() => onSelectWinner?.(entry.studentName)}
                        className="text-left font-display text-xl sm:text-2xl font-semibold text-[var(--ink-main)] leading-snug hover:underline cursor-pointer"
                      >
                        {entry.studentName}
                      </button>
                      {meta && (
                        <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)] mt-0.5">
                          {meta}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="sm:col-span-5 rounded-2xl bg-[#FAF6EE] dark:bg-[#1D1A15] border border-[#E6DAC6] dark:border-[#3A3022] p-4 sm:p-5 flex flex-col justify-between sm:self-end sm:min-h-[126px]">
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8A6122] dark:text-[#E0A947] uppercase tracking-wide">
                <Award className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>
                  3rd Place {third.length > 1 ? `· Tie (${third.length})` : ''}
                </span>
              </div>
              <span className="font-display text-2xl font-bold text-[#B47B1D]/70 dark:text-[#E0A947]/60 leading-none tabular-nums">
                03
              </span>
            </div>
            {third.length === 0 ? (
              <div className="font-display text-base text-[#8A6122]/60">—</div>
            ) : (
              <div className="space-y-1.5">
                {third.map((entry) => {
                  const meta = formatMarkLine(entry);
                  return (
                    <div key={entry.id}>
                      <button
                        type="button"
                        onClick={() => onSelectWinner?.(entry.studentName)}
                        className="text-left font-display text-lg font-semibold text-[#141A18] dark:text-[#F2F4F2] leading-snug hover:underline cursor-pointer"
                      >
                        {entry.studentName}
                      </button>
                      {meta && (
                        <div className="text-xs font-mono tabular-nums text-[#7C6D58] dark:text-[#B5A38A] mt-0.5">
                          {meta}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Additional Ranked Participants (if more than podium) */}
        {others.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[var(--border-line)]">
            <div className="text-[11px] font-semibold text-[var(--ink-muted)] mb-2">
              Other Participants
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              {others.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectWinner?.(entry.studentName)}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--bg-subtle)] text-left hover:opacity-85 cursor-pointer"
                >
                  <span className="font-medium text-[var(--ink-main)] truncate">
                    {entry.rank ? `#${entry.rank} ` : ''}{entry.studentName}
                  </span>
                  {typeof entry.marks === 'number' && (
                    <span className="font-mono tabular-nums text-[var(--ink-muted)] shrink-0">
                      {entry.marks}{entry.totalMarks ? `/${entry.totalMarks}` : ''}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </article>

      {posterOpen && hasPoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setPosterOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-2xl overflow-hidden bg-black border border-white/15"
          >
            <button
              onClick={() => setPosterOpen(false)}
              aria-label="Close poster"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <MediaFrame
              src={result.posterUrl}
              alt={`${result.programName} poster`}
              className="w-full max-h-[80vh]"
              imgClassName="w-full max-h-[80vh] object-contain"
              fallbackTitle={result.programName}
            />
          </div>
        </div>
      )}
    </>
  );
}

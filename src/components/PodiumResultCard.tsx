import { Award, ChevronRight, Crown, Medal, X } from 'lucide-react';
import { useState } from 'react';
import { isSafeMediaUrl } from '../lib/api';
import { getPodiumGroups } from '../lib/scoring';
import type { CompetitionResult, HousingResult } from '../types';
import { MediaFrame } from './MediaFrame';

interface PodiumResultCardProps {
  result: CompetitionResult;
  clubName: string;
  avatarByName?: Map<string, string>;
  onSelectWinner?: (name: string, adNo?: string) => void;
  onOpenResult?: () => void;
  compact?: boolean;
}

interface WinnerSlot {
  name: string;
  avatarUrl?: string;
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

function lookupAvatar(name: string, avatarByName?: Map<string, string>): string | undefined {
  if (!avatarByName) return undefined;
  return avatarByName.get(name.trim().toUpperCase());
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function SlotPhoto({
  name,
  avatarUrl,
  bgClass,
  textClass,
}: {
  name: string;
  avatarUrl?: string;
  bgClass: string;
  textClass: string;
}) {
  const safe = isSafeMediaUrl(avatarUrl);
  if (safe && avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
      />
    );
  }
  return (
    <div className={`w-full h-full flex items-center justify-center font-display font-bold tracking-wide select-none ${bgClass} ${textClass}`}>
      {getInitials(name)}
    </div>
  );
}

interface AsymmetricPodiumBoardProps {
  title: string;
  subtitle: string;
  date: string;
  posterUrl?: string;
  firstWinners: WinnerSlot[];
  secondWinners: WinnerSlot[];
  thirdWinners: WinnerSlot[];
  onSelectWinner?: (name: string) => void;
  onOpenResult?: () => void;
  compact?: boolean;
  emptySecondLabel?: string;
}

export function AsymmetricPodiumBoard({
  title,
  subtitle,
  date,
  posterUrl,
  firstWinners,
  secondWinners,
  thirdWinners,
  onSelectWinner,
  onOpenResult,
  compact = false,
  emptySecondLabel = '—',
}: AsymmetricPodiumBoardProps) {
  const [posterOpen, setPosterOpen] = useState(false);
  const hasPoster = isSafeMediaUrl(posterUrl);

  const primaryFirst = firstWinners[0];
  const primarySecond = secondWinners[0];
  const primaryThird = thirdWinners[0];

  const boardHeight = compact ? 'h-[230px]' : 'h-[300px] sm:h-[340px]';

  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (!onOpenResult) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenResult();
    }
  };

  return (
    <>
      <article
        role={onOpenResult ? 'button' : undefined}
        tabIndex={onOpenResult ? 0 : undefined}
        onClick={onOpenResult}
        onKeyDown={handleCardKeyDown}
        className={`group/card bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[#D4AF37]/70 rounded-2xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl h-full overflow-hidden ${
          onOpenResult ? 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]' : ''
        } ${compact ? 'p-3.5' : 'p-4 sm:p-5'}`}
      >
        {/* Minimal Header: Program Name + Club/Date */}
        <div className={`flex items-start justify-between gap-2.5 ${compact ? 'mb-2.5 pb-2' : 'mb-3.5 pb-3'} border-b border-[var(--border-line)]`}>
          <div className="min-w-0 flex-1">
            <div className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-medium text-[var(--ink-muted)] truncate`}>
              <span className="text-[var(--accent-bright)] font-semibold">{subtitle}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatDate(date)}</span>
            </div>
            <h3 className={`font-display font-semibold text-[var(--ink-main)] group-hover/card:text-[var(--accent-bright)] transition-colors tracking-tight leading-snug uppercase truncate ${compact ? 'text-sm mt-0.5' : 'text-base sm:text-lg mt-0.5'}`}>
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasPoster && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPosterOpen(true);
                }}
                className={`${compact ? 'w-8 h-8' : 'w-10 h-10'} rounded-lg overflow-hidden border border-[var(--border-line)] shrink-0 cursor-pointer hover:scale-105 transition-transform`}
                aria-label={`View poster for ${title}`}
              >
                <MediaFrame
                  src={posterUrl}
                  alt={`${title} poster`}
                  className="w-full h-full"
                  fallbackTitle="Poster"
                />
              </button>
            )}
            {onOpenResult && (
              <span
                className={`${compact ? 'w-7 h-7' : 'w-8 h-8'} rounded-lg border border-[var(--border-line)] bg-[var(--bg-canvas)] text-[var(--ink-muted)] group-hover/card:text-[var(--accent-bright)] group-hover/card:border-[var(--accent-border)] flex items-center justify-center transition-colors`}
                aria-hidden="true"
              >
                <ChevronRight className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} />
              </span>
            )}
          </div>
        </div>

        {/* Asymmetric Layout: Left 50% full-height = 1st (Gold), Right 50% stacked = 2nd top 58% (Silver) + 3rd bottom 42% (Bronze) */}
        <div className={`grid grid-cols-2 ${compact ? 'gap-2' : 'gap-2.5 sm:gap-3'} ${boardHeight}`}>
          {/* LEFT HALF FULL HEIGHT — 1ST PLACE (GOLD) */}
          <div
            style={{
              background: 'linear-gradient(155deg, #FEF3C7 0%, #F59E0B 48%, #B45309 100%)',
            }}
            className="podium-shine relative rounded-xl border-2 border-[#FDE68A] overflow-hidden shadow-md flex flex-col"
          >
            <div className={`absolute ${compact ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[9px]' : 'top-2.5 left-2.5 px-2.5 py-0.5 text-[10px]'} z-20 inline-flex items-center gap-1 font-extrabold uppercase tracking-wider text-[#451A03] bg-[#FEF3C7]/95 rounded-full shadow-xs`}>
              <Crown className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-[#B45309]`} />
              <span>1st</span>
            </div>

            {primaryFirst ? (
              onOpenResult || !onSelectWinner ? (
                <div className="group w-full h-full flex flex-col text-center">
                  <div className="w-full flex-1 min-h-0 overflow-hidden bg-amber-900/20 relative">
                    <SlotPhoto
                      name={primaryFirst.name}
                      avatarUrl={primaryFirst.avatarUrl}
                      bgClass="bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#92400E]"
                      textClass={compact ? 'text-2xl text-[#3B1F02]' : 'text-4xl text-[#3B1F02]'}
                    />
                  </div>
                  <div className={`${compact ? 'px-2 py-2' : 'px-3 py-3'} shrink-0 bg-[#FFFBEB]/85 backdrop-blur-[2px] border-t border-[#FDE68A]`}>
                    <div className={`font-display font-bold text-[#2E1301] leading-tight uppercase ${compact ? 'text-[11px] line-clamp-2' : 'text-sm sm:text-base line-clamp-2'}`}>
                      {firstWinners.length > 1 ? firstWinners.map((w) => w.name).join(' & ') : primaryFirst.name}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectWinner(primaryFirst.name)}
                  className="group w-full h-full flex flex-col text-center cursor-pointer"
                >
                  <div className="w-full flex-1 min-h-0 overflow-hidden bg-amber-900/20 relative">
                    <SlotPhoto
                      name={primaryFirst.name}
                      avatarUrl={primaryFirst.avatarUrl}
                      bgClass="bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#92400E]"
                      textClass={compact ? 'text-2xl text-[#3B1F02]' : 'text-4xl text-[#3B1F02]'}
                    />
                  </div>
                  <div className={`${compact ? 'px-2 py-2' : 'px-3 py-3'} shrink-0 bg-[#FFFBEB]/85 backdrop-blur-[2px] border-t border-[#FDE68A]`}>
                    <div className={`font-display font-bold text-[#2E1301] leading-tight uppercase group-hover:underline ${compact ? 'text-[11px] line-clamp-2' : 'text-sm sm:text-base line-clamp-2'}`}>
                      {firstWinners.length > 1 ? firstWinners.map((w) => w.name).join(' & ') : primaryFirst.name}
                    </div>
                  </div>
                </button>
              )
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-[#451A03]/70">
                —
              </div>
            )}
          </div>

          {/* RIGHT HALF STACKED — 2ND (58% height, Silver) + 3RD (42% height, Bronze) */}
          <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-2.5 sm:gap-3'} h-full min-h-0`}>
            {/* TOP RIGHT (~58% = flex-[58]) — 2ND PLACE (SILVER) */}
            <div
              style={{
                background: 'linear-gradient(155deg, #F8FAFC 0%, #CBD5E1 52%, #94A3B8 100%)',
              }}
              className="podium-shine relative flex-[58] min-h-0 rounded-xl border border-[#E2E8F0] overflow-hidden shadow-md flex flex-col"
            >
              <div className={`absolute ${compact ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[9px]' : 'top-2 left-2 px-2 py-0.5 text-[10px]'} z-20 inline-flex items-center gap-1 font-bold uppercase tracking-wider text-[#334155] bg-white/90 rounded-full shadow-xs`}>
                <Medal className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-[#475569]`} />
                <span>2nd</span>
              </div>

              {primarySecond ? (
                onOpenResult || !onSelectWinner ? (
                  <div className="group w-full h-full flex flex-col text-center min-h-0">
                    <div className="w-full flex-1 min-h-0 overflow-hidden bg-slate-500/20">
                      <SlotPhoto
                        name={primarySecond.name}
                        avatarUrl={primarySecond.avatarUrl}
                        bgClass="bg-gradient-to-br from-[#F1F5F9] via-[#CBD5E1] to-[#64748B]"
                        textClass={compact ? 'text-lg text-[#0F172A]' : 'text-2xl text-[#0F172A]'}
                      />
                    </div>
                    <div className={`${compact ? 'px-1.5 py-1.5' : 'px-2.5 py-2'} shrink-0 bg-white/85 border-t border-white/70`}>
                      <div className={`font-display font-bold text-[#0F172A] leading-tight uppercase truncate ${compact ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                        {secondWinners.length > 1 ? secondWinners.map((w) => w.name).join(' & ') : primarySecond.name}
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectWinner(primarySecond.name)}
                    className="group w-full h-full flex flex-col text-center cursor-pointer min-h-0"
                  >
                    <div className="w-full flex-1 min-h-0 overflow-hidden bg-slate-500/20">
                      <SlotPhoto
                        name={primarySecond.name}
                        avatarUrl={primarySecond.avatarUrl}
                        bgClass="bg-gradient-to-br from-[#F1F5F9] via-[#CBD5E1] to-[#64748B]"
                        textClass={compact ? 'text-lg text-[#0F172A]' : 'text-2xl text-[#0F172A]'}
                      />
                    </div>
                    <div className={`${compact ? 'px-1.5 py-1.5' : 'px-2.5 py-2'} shrink-0 bg-white/85 border-t border-white/70`}>
                      <div className={`font-display font-bold text-[#0F172A] leading-tight uppercase truncate group-hover:underline ${compact ? 'text-[10px]' : 'text-xs sm:text-sm'}`}>
                        {secondWinners.length > 1 ? secondWinners.map((w) => w.name).join(' & ') : primarySecond.name}
                      </div>
                    </div>
                  </button>
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[#334155]/75">
                  {emptySecondLabel}
                </div>
              )}
            </div>

            {/* BOTTOM RIGHT (~42% = flex-[42]) — 3RD PLACE (BRONZE) */}
            <div
              style={{
                background: 'linear-gradient(155deg, #FDE8D0 0%, #CD7F32 52%, #7C3F10 100%)',
              }}
              className="podium-shine relative flex-[42] min-h-0 rounded-xl border border-[#E5B887] overflow-hidden shadow-md flex flex-col"
            >
              <div className={`absolute ${compact ? 'top-1 left-1.5 px-1.5 py-0.5 text-[8px]' : 'top-1.5 left-2 px-2 py-0.5 text-[9px]'} z-20 inline-flex items-center gap-1 font-bold uppercase tracking-wider text-[#431407] bg-[#FFEDD5]/90 rounded-full shadow-xs`}>
                <Award className={`${compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} text-[#9A3412]`} />
                <span>3rd</span>
              </div>

              {primaryThird ? (
                onOpenResult || !onSelectWinner ? (
                  <div className="group w-full h-full flex flex-col text-center min-h-0">
                    <div className="w-full flex-1 min-h-0 overflow-hidden bg-orange-950/20">
                      <SlotPhoto
                        name={primaryThird.name}
                        avatarUrl={primaryThird.avatarUrl}
                        bgClass="bg-gradient-to-br from-[#FFEDD5] via-[#CD7F32] to-[#7C2D12]"
                        textClass={compact ? 'text-base text-[#2C1404]' : 'text-xl text-[#2C1404]'}
                      />
                    </div>
                    <div className={`${compact ? 'px-1.5 py-1' : 'px-2.5 py-1.5'} shrink-0 bg-[#FFEDD5]/90 border-t border-[#FDBA74]/60`}>
                      <div className={`font-display font-bold text-[#1F0B02] leading-tight uppercase truncate ${compact ? 'text-[10px]' : 'text-xs'}`}>
                        {thirdWinners.length > 1 ? thirdWinners.map((w) => w.name).join(' & ') : primaryThird.name}
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectWinner(primaryThird.name)}
                    className="group w-full h-full flex flex-col text-center cursor-pointer min-h-0"
                  >
                    <div className="w-full flex-1 min-h-0 overflow-hidden bg-orange-950/20">
                      <SlotPhoto
                        name={primaryThird.name}
                        avatarUrl={primaryThird.avatarUrl}
                        bgClass="bg-gradient-to-br from-[#FFEDD5] via-[#CD7F32] to-[#7C2D12]"
                        textClass={compact ? 'text-base text-[#2C1404]' : 'text-xl text-[#2C1404]'}
                      />
                    </div>
                    <div className={`${compact ? 'px-1.5 py-1' : 'px-2.5 py-1.5'} shrink-0 bg-[#FFEDD5]/90 border-t border-[#FDBA74]/60`}>
                      <div className={`font-display font-bold text-[#1F0B02] leading-tight uppercase truncate group-hover:underline ${compact ? 'text-[10px]' : 'text-xs'}`}>
                        {thirdWinners.length > 1 ? thirdWinners.map((w) => w.name).join(' & ') : primaryThird.name}
                      </div>
                    </div>
                  </button>
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[#2C1404]/70">
                  —
                </div>
              )}
            </div>
          </div>
        </div>
      </article>

      {posterOpen && hasPoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setPosterOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-2xl overflow-hidden bg-black border border-white/15 animate-page-reveal"
          >
            <button
              onClick={() => setPosterOpen(false)}
              aria-label="Close poster"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <MediaFrame
              src={posterUrl}
              alt={`${title} poster`}
              className="w-full max-h-[80vh]"
              imgClassName="w-full max-h-[80vh] object-contain"
              fallbackTitle={title}
            />
          </div>
        </div>
      )}
    </>
  );
}

export function PodiumResultCard({
  result,
  clubName,
  avatarByName,
  onSelectWinner,
  onOpenResult,
  compact = false,
}: PodiumResultCardProps) {
  const { first, second, third } = getPodiumGroups(result);

  return (
    <AsymmetricPodiumBoard
      title={result.programName}
      subtitle={clubName}
      date={result.date}
      posterUrl={result.posterUrl}
      firstWinners={first.map((e) => ({ name: e.studentName, avatarUrl: lookupAvatar(e.studentName, avatarByName) }))}
      secondWinners={second.map((e) => ({ name: e.studentName, avatarUrl: lookupAvatar(e.studentName, avatarByName) }))}
      thirdWinners={third.map((e) => ({ name: e.studentName, avatarUrl: lookupAvatar(e.studentName, avatarByName) }))}
      emptySecondLabel={first.length > 1 ? 'Shared 1st' : '—'}
      onSelectWinner={onSelectWinner}
      onOpenResult={onOpenResult}
      compact={compact}
    />
  );
}

export function HousingPodiumCard({
  result,
  avatarByName,
  onOpenResult,
  onSelectWinner,
  subtitle = 'Housing Event',
  compact = false,
}: {
  result: HousingResult;
  avatarByName?: Map<string, string>;
  onOpenResult?: () => void;
  onSelectWinner?: (name: string) => void;
  subtitle?: string;
  compact?: boolean;
}) {
  const mk = (name?: string): WinnerSlot[] =>
    name && name.trim() && name.trim() !== '—'
      ? [{ name: name.trim(), avatarUrl: lookupAvatar(name, avatarByName) }]
      : [];

  return (
    <AsymmetricPodiumBoard
      title={result.programName}
      subtitle={subtitle}
      date={result.date}
      posterUrl={result.posterUrl}
      firstWinners={mk(result.firstPlaceName)}
      secondWinners={mk(result.secondPlaceName)}
      thirdWinners={mk(result.thirdPlaceName)}
      onOpenResult={onOpenResult}
      onSelectWinner={onSelectWinner}
      compact={compact}
    />
  );
}

import { ArrowLeft, Award, BookOpen, Compass, Crown, Globe, Mail, MapPin, Medal, Phone, Sparkles, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import { MemberAvatar } from '../components/MemberCard';
import { assignRanksWithTies } from '../lib/scoring';
import type { ClassDataState, Member, PageRoute } from '../types';

interface MemberProfilePageProps {
  member: Member;
  data: ClassDataState;
  returnLabel: string;
  onReturn: () => void;
  onNavigateClub: (clubId: string) => void;
  onNavigatePage: (page: PageRoute) => void;
  onSelectMember?: (member: Member) => void;
}

function normalizeText(value?: string): string {
  return (value || '').trim().toLowerCase();
}

function matchesPerson(member: Member, name?: string, adNo?: string): boolean {
  const mAd = normalizeText(member.adNo);
  const tAd = normalizeText(adNo);
  if (mAd && tAd && mAd === tAd) return true;
  const mName = normalizeText(member.name);
  const tName = normalizeText(name);
  if (mName && tName && mName === tName) return true;
  return false;
}

export function MemberProfilePage({
  member,
  data,
  returnLabel,
  onReturn,
  onNavigateClub,
  onNavigatePage,
  onSelectMember,
}: MemberProfilePageProps) {
  const clubMap = useMemo(() => new Map(data.clubs.map((c) => [c.id, c.name])), [data.clubs]);

  // All program awards / podium honors won by this person
  const personalAwards = useMemo(() => {
    const won: Array<{
      id: string;
      programName: string;
      clubId: string;
      clubName: string;
      date: string;
      rank: 1 | 2 | 3;
      points: number;
      posterUrl?: string;
      conductedBy?: string;
      marksLine?: string;
    }> = [];

    const buildMarks = (m?: number | null, tm?: number | null, g?: string) => {
      const parts: string[] = [];
      if (typeof m === 'number') parts.push(typeof tm === 'number' && tm > 0 ? `${m}/${tm}` : `${m} marks`);
      if (g && g.trim()) parts.push(`Grade ${g.trim()}`);
      return parts.join(' · ');
    };

    for (const res of data.results) {
      const ranked = assignRanksWithTies(res.entries || []);
      const hit = ranked.find((e) => matchesPerson(member, e.studentName));
      if (hit && hit.rank && hit.rank <= 3) {
        const rank = hit.rank as 1 | 2 | 3;
        won.push({
          id: `${res.id}-${rank}`,
          programName: res.programName,
          clubId: res.clubId,
          clubName: clubMap.get(res.clubId) || 'Class Competition',
          date: res.date,
          rank,
          points: rank === 1 ? res.pointsFirst || 50 : rank === 2 ? res.pointsSecond || 30 : res.pointsThird || 15,
          posterUrl: res.posterUrl,
          conductedBy: res.conductedBy,
          marksLine: buildMarks(hit.marks, hit.totalMarks, hit.grade),
        });
      } else if (matchesPerson(member, res.firstPlaceName, res.firstPlaceAdNo)) {
        won.push({
          id: `${res.id}-1`,
          programName: res.programName,
          clubId: res.clubId,
          clubName: clubMap.get(res.clubId) || 'Class Competition',
          date: res.date,
          rank: 1,
          points: res.pointsFirst || 50,
          posterUrl: res.posterUrl,
          conductedBy: res.conductedBy,
        });
      } else if (matchesPerson(member, res.secondPlaceName, res.secondPlaceAdNo)) {
        won.push({
          id: `${res.id}-2`,
          programName: res.programName,
          clubId: res.clubId,
          clubName: clubMap.get(res.clubId) || 'Class Competition',
          date: res.date,
          rank: 2,
          points: res.pointsSecond || 30,
          posterUrl: res.posterUrl,
          conductedBy: res.conductedBy,
        });
      } else if (matchesPerson(member, res.thirdPlaceName, res.thirdPlaceAdNo)) {
        won.push({
          id: `${res.id}-3`,
          programName: res.programName,
          clubId: res.clubId,
          clubName: clubMap.get(res.clubId) || 'Class Competition',
          date: res.date,
          rank: 3,
          points: res.pointsThird || 15,
          posterUrl: res.posterUrl,
          conductedBy: res.conductedBy,
        });
      }
    }

    return won.sort((a, b) => b.date.localeCompare(a.date));
  }, [member, data.results, clubMap]);

  // Any committee designations across Core & Sub Committee matching this person
  const committeeRoles = useMemo(() => {
    const roles: Array<{ label: string; group: string }> = [];
    for (const c of data.coreCommittee) {
      if (matchesPerson(member, c.name, c.adNo) && c.role) {
        roles.push({ label: c.role, group: 'Core Committee' });
      }
    }
    for (const s of data.subCommittee) {
      if (matchesPerson(member, s.name, s.adNo) && s.role) {
        roles.push({ label: s.role, group: 'Sub Committee' });
      }
    }
    return roles;
  }, [member, data.coreCommittee, data.subCommittee]);

  // Wing leadership (Chairman / Convener)
  const wingRoles = useMemo(() => {
    const out: Array<{ clubId: string; clubName: string; role: string }> = [];
    for (const club of data.clubs) {
      if (matchesPerson(member, club.chairmanName, club.chairmanAdNo)) {
        out.push({ clubId: club.id, clubName: club.name, role: 'Chairman' });
      } else if (matchesPerson(member, club.convenerName, club.convenerAdNo)) {
        out.push({ clubId: club.id, clubName: club.name, role: 'Convener' });
      }
    }
    return out;
  }, [member, data.clubs]);

  // Published Library Works authored by this person
  const libraryWorks = useMemo(
    () => data.library.filter((item) => matchesPerson(member, item.author)),
    [member, data.library]
  );

  const personalHighlights = useMemo(
    () => (data.highlights || []).filter((h) => matchesPerson(member, h.studentName)),
    [member, data.highlights]
  );

  const personalOutreach = useMemo(
    () => (data.outreach || []).filter((o) => matchesPerson(member, o.studentName)),
    [member, data.outreach]
  );

  // Total personal points earned across Clubs + Highlights + Outreach
  const totalPoints = useMemo(() => {
    const clubPts = personalAwards.reduce((sum, a) => sum + a.points, 0);
    const hlPts = personalHighlights.reduce((sum, h) => sum + (Number(h.points) || 0), 0);
    const outPts = personalOutreach.reduce((sum, o) => sum + (Number(o.points) || 0), 0);
    return clubPts + hlPts + outPts;
  }, [personalAwards, personalHighlights, personalOutreach]);

  // Related Class Achievements (specifically mentioning person or wing, or featured class honors)
  const relatedAchievements = useMemo(() => {
    const nameKey = normalizeText(member.name.split(' ')[0]);
    const wingNames = wingRoles.map((w) => normalizeText(w.clubName.split(' ')[0]));
    const matched = data.achievements.filter((ach) => {
      const haystack = `${ach.title} ${ach.description}`.toLowerCase();
      if (nameKey && nameKey.length > 3 && haystack.includes(nameKey)) return true;
      return wingNames.some((wn) => wn && wn.length > 3 && haystack.includes(wn));
    });
    return matched;
  }, [member, wingRoles, data.achievements]);

  const otherMembers = useMemo(() => {
    const tierPool =
      member.tier === 'core'
        ? data.coreCommittee
        : member.tier === 'sub'
        ? data.subCommittee
        : data.students;
    return tierPool.filter(
      (m) => m.id !== member.id && normalizeText(m.name) !== normalizeText(member.name)
    );
  }, [member, data.coreCommittee, data.subCommittee, data.students]);

  const otherMembersHeading =
    member.tier === 'core'
      ? 'Other Core Committee Members'
      : member.tier === 'sub'
      ? 'Other Sub Committee Members'
      : 'Other Students';

  return (
    <div className="space-y-10 pb-14">
      {/* Return Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onReturn}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] hover:border-[var(--accent-border)] text-[#141A18] dark:text-[#F2F4F2] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to {returnLabel}</span>
        </button>

        <span className="font-mono text-xs tabular-nums text-[#6B7772] dark:text-[#8E9E97]">
          Profile Dossier · {member.adNo}
        </span>
      </div>

      {/* Distinct Magazine-Style Dossier Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E5E2DA] dark:border-[#22302C] bg-white dark:bg-[#121A18]">
        {/* Top Accent Architectural Band */}
        <div
          className="h-28 sm:h-32 w-full"
          style={{
            background: `linear-gradient(135deg, var(--accent-deep) 0%, var(--accent-mid) 65%, #b47b1d 130%)`,
          }}
          aria-hidden="true"
        />

        <div className="px-6 sm:px-10 pb-8 sm:pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 -mt-14 sm:-mt-16 items-start">
            {/* Portrait + Key Identity */}
            <div className="lg:col-span-8 flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-7">
              <div className="p-1.5 rounded-2xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#24342F] shrink-0 w-fit">
                <MemberAvatar
                  name={member.name}
                  avatarUrl={member.avatarUrl}
                  sizeClass="w-28 h-28 sm:w-32 sm:h-32"
                  textClass="text-4xl"
                />
              </div>

              <div className="pt-1 sm:pb-2 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-[#697570] dark:text-[#92A39C] mb-1.5">
                  <span>{member.adNo}</span>
                  {committeeRoles.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-semibold text-[#B47B1D] dark:text-[#E0A947]">
                        {committeeRoles.map((r) => r.label).join(' / ')}
                      </span>
                    </>
                  )}
                  {committeeRoles.length === 0 && member.role && member.role !== 'Student' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-semibold text-[#B47B1D] dark:text-[#E0A947]">
                        {member.role}
                      </span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight leading-[1.08]">
                  {member.name}
                </h1>
              </div>
            </div>

            {/* Compact Personal Honors Strip on Right */}
            <div className="lg:col-span-4 lg:mt-20 grid grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-l border-[#EAE6DD] dark:border-[#1E2B27] pt-5 lg:pt-1 lg:pl-7">
              <div>
                <div className="font-display text-2xl sm:text-3xl font-semibold text-[var(--accent-bright)] tabular-nums leading-none">
                  {personalAwards.length}
                </div>
                <div className="text-[11px] text-[#6B7772] dark:text-[#92A39C] mt-1">Awards</div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl font-semibold text-[#B47B1D] dark:text-[#E0A947] tabular-nums leading-none">
                  {totalPoints}
                </div>
                <div className="text-[11px] text-[#6B7772] dark:text-[#92A39C] mt-1">Points</div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tabular-nums leading-none">
                  {libraryWorks.length}
                </div>
                <div className="text-[11px] text-[#6B7772] dark:text-[#92A39C] mt-1">Writings</div>
              </div>
            </div>
          </div>

          {/* Bio & Details Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8 pt-7 border-t border-[#EAE6DD] dark:border-[#1E2B27]">
            <div className="lg:col-span-7 space-y-2">
              <div className="text-xs font-semibold tracking-wider text-[#6B7772] dark:text-[#8E9E97]">
                About
              </div>
              <p className="text-base leading-relaxed text-[#38443F] dark:text-[#C5D1CC] max-w-2xl">
                {member.about || 'An active and respected member of the Al-Misbah Friends fellowship.'}
              </p>
            </div>

            <div className="lg:col-span-5 space-y-3.5 text-sm text-[#4F5B56] dark:text-[#A3B0AA]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-bright)]" strokeWidth={1.8} />
                <div>
                  <div className="text-[11px] font-medium text-[#7A8680] dark:text-[#869690]">Address</div>
                  <div className="text-[#141A18] dark:text-[#F2F4F2]">{member.address || 'Kerala, India'}</div>
                </div>
              </div>
              {member.expertise && (
                <div className="flex items-start gap-3">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#B47B1D] dark:text-[#E0A947]" strokeWidth={1.8} />
                  <div>
                    <div className="text-[11px] font-medium text-[#7A8680] dark:text-[#869690]">Expertise / Skills</div>
                    <div className="text-[#141A18] dark:text-[#F2F4F2]">{member.expertise}</div>
                  </div>
                </div>
              )}
              {member.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-bright)]" strokeWidth={1.8} />
                  <div>
                    <div className="text-[11px] font-medium text-[#7A8680] dark:text-[#869690]">Phone (Optional)</div>
                    <a href={`tel:${member.phone}`} className="text-[#141A18] dark:text-[#F2F4F2] hover:text-[var(--accent-bright)] hover:underline">
                      {member.phone}
                    </a>
                  </div>
                </div>
              )}
              {member.email && (
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-bright)]" strokeWidth={1.8} />
                  <div>
                    <div className="text-[11px] font-medium text-[#7A8680] dark:text-[#869690]">Email (Optional)</div>
                    <a href={`mailto:${member.email}`} className="text-[#141A18] dark:text-[#F2F4F2] hover:text-[var(--accent-bright)] hover:underline break-all">
                      {member.email}
                    </a>
                  </div>
                </div>
              )}
              {wingRoles.length > 0 && (
                <div className="flex items-start gap-3">
                  <Compass className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-bright)]" strokeWidth={1.8} />
                  <div>
                    <div className="text-[11px] font-medium text-[#7A8680] dark:text-[#869690]">Wing Leadership</div>
                    <div className="space-y-1 mt-0.5">
                      {wingRoles.map((wr) => (
                        <button
                          key={`${wr.clubId}-${wr.role}`}
                          onClick={() => onNavigateClub(wr.clubId)}
                          className="block text-left text-[#141A18] dark:text-[#F2F4F2] hover:text-[var(--accent-bright)] hover:underline cursor-pointer"
                        >
                          {wr.role} · {wr.clubName}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Program Awards & Podium Wins Section */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
              Programs & Awards Won
            </h2>
            <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1">
              Automatically synced from Results, with photos & honor highlights.
            </p>
          </div>
          {personalAwards.length > 0 && (
            <span className="font-mono text-xs tabular-nums text-[#6B7772] dark:text-[#8E9E97]">
              {personalAwards.length} Honors · {totalPoints} pts total
            </span>
          )}
        </div>

        {personalAwards.length === 0 ? (
          <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-8 text-center">
            <Trophy className="w-7 h-7 mx-auto mb-2.5 text-[#9AA6A0] opacity-70" strokeWidth={1.5} />
            <p className="text-sm text-[#5D6964] dark:text-[#96A6A0]">
              No competition podium awards are recorded for {member.name} yet.
            </p>
            <button
              onClick={() => onNavigatePage('results')}
              className="mt-3 text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
            >
              Browse All Competition Results
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {personalAwards.map((award) => {
              const isFirst = award.rank === 1;
              const isSecond = award.rank === 2;
              return (
                <article
                  key={award.id}
                  className={`podium-shine relative overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col ${
                    isFirst
                      ? 'border-[#FDE68A] text-[#3B1F02]'
                      : isSecond
                      ? 'border-[#CBD5E1] text-[#1E293B]'
                      : 'border-[#E5B887] text-[#2C1404]'
                  }`}
                  style={{
                    background: isFirst
                      ? 'linear-gradient(145deg, #FEF3C7 0%, #F59E0B 45%, #B45309 100%)'
                      : isSecond
                      ? 'linear-gradient(145deg, #F8FAFC 0%, #CBD5E1 52%, #94A3B8 100%)'
                      : 'linear-gradient(145deg, #FDE8D0 0%, #CD7F32 55%, #7C3F10 100%)',
                  }}
                >
                  {award.posterUrl && (
                    <div className="aspect-[16/8] w-full overflow-hidden border-b border-black/10 relative">
                      <MediaFrame
                        src={award.posterUrl}
                        alt={award.programName}
                        className="w-full h-full"
                        fallbackTitle={award.programName}
                      />
                    </div>
                  )}

                  <div className="p-5 sm:p-6 relative z-10 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/75 shadow-xs">
                          {isFirst ? (
                            <Crown className="w-3.5 h-3.5 text-[#B45309]" />
                          ) : isSecond ? (
                            <Medal className="w-3.5 h-3.5 text-[#475569]" />
                          ) : (
                            <Award className="w-3.5 h-3.5 text-[#9A3412]" />
                          )}
                          <span>
                            {isFirst ? '1st Place · Gold Winner' : isSecond ? '2nd Place · Silver' : '3rd Place · Bronze'}
                          </span>
                        </div>
                        <span className="font-display text-3xl font-bold leading-none tabular-nums opacity-75">
                          0{award.rank}
                        </span>
                      </div>

                      <h3 className="font-display text-xl sm:text-2xl font-bold leading-snug mb-2">
                        {award.programName}
                      </h3>

                      <p className="text-xs leading-relaxed opacity-90 mb-3">
                        {isFirst
                          ? `${member.name} secured the Gold First Place finish in ${award.programName} hosted by ${award.clubName}${award.marksLine ? ` (${award.marksLine})` : ''}.`
                          : `${member.name} achieved ${isSecond ? 'Silver Second' : 'Bronze Third'} Place in ${award.programName} under ${award.clubName}${award.marksLine ? ` (${award.marksLine})` : ''}.`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold opacity-90 pt-3 border-t border-black/15">
                      <button
                        onClick={() => onNavigateClub(award.clubId)}
                        className="hover:underline cursor-pointer"
                      >
                        {award.clubName}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{award.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">+{award.points} pts</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Related Library Works & Achievements */}
      {(libraryWorks.length > 0 || relatedAchievements.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {libraryWorks.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#141A18] dark:text-[#F2F4F2] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[var(--accent-bright)]" strokeWidth={1.75} />
                  <span>Published Works</span>
                </h2>
                <button
                  onClick={() => onNavigatePage('library')}
                  className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  Open Library
                </button>
              </div>
              <div className="space-y-3">
                {libraryWorks.map((work) => (
                  <article
                    key={work.id}
                    className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-5"
                  >
                    <div className="text-xs text-[#B47B1D] dark:text-[#E0A947] font-medium mb-1">
                      {work.category} · <span className="font-mono tabular-nums">{work.year}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#141A18] dark:text-[#F2F4F2] mb-1">
                      {work.title}
                    </h3>
                    <p className="text-sm text-[#4F5B56] dark:text-[#A3B0AA] leading-relaxed">
                      {work.summary}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {relatedAchievements.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#141A18] dark:text-[#F2F4F2] flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#B47B1D] dark:text-[#E0A947]" strokeWidth={1.75} />
                  <span>Related Achievements</span>
                </h2>
                <button
                  onClick={() => onNavigatePage('achievements')}
                  className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              <div className="space-y-3">
                {relatedAchievements.map((ach) => (
                  <article
                    key={ach.id}
                    className="flex gap-4 bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-4"
                  >
                    <MediaFrame
                      src={ach.imageUrl}
                      alt={ach.title}
                      className="w-24 h-20 rounded-xl shrink-0"
                      fallbackTitle={ach.title}
                    />
                    <div className="min-w-0">
                      <div className="text-xs text-[#B47B1D] dark:text-[#E0A947] font-medium mb-0.5">
                        {ach.awardType} · <span className="font-mono tabular-nums">{ach.date}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#141A18] dark:text-[#F2F4F2] leading-snug mb-1">
                        {ach.title}
                      </h3>
                      <p className="text-xs text-[#54605B] dark:text-[#A0AEA8] line-clamp-2">
                        {ach.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Highlights & Outreach Published (Auto-Synced with Photos & Rich Descriptions) */}
      {(personalHighlights.length > 0 || personalOutreach.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {personalHighlights.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[var(--accent-bright)]" strokeWidth={1.75} />
                  <span>Highlighted Programs</span>
                </h2>
                <button
                  onClick={() => onNavigatePage('highlights')}
                  className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              <div className="space-y-4">
                {personalHighlights.map((h) => (
                  <article
                    key={h.id}
                    className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl overflow-hidden transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {h.posterUrl && (
                      <div className="aspect-[16/8] w-full overflow-hidden border-b border-[var(--border-line)]">
                        <MediaFrame
                          src={h.posterUrl}
                          alt={h.programName}
                          className="w-full h-full"
                          fallbackTitle={h.programName}
                        />
                      </div>
                    )}
                    <div className="p-5">
                      <div className="text-xs text-[#B47B1D] dark:text-[#E0A947] font-semibold mb-1">
                        {h.prize} · <span className="font-mono tabular-nums">{h.date}</span> · +{h.points} pts
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                        {h.programName}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)] leading-relaxed mt-1.5">
                        {h.notes || `${member.name} earned ${h.prize} in ${h.programName}.`}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {personalOutreach.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)] flex items-center gap-2">
                  <Globe className="w-5 h-5 text-[var(--accent-bright)]" strokeWidth={1.75} />
                  <span>Outreach Published</span>
                </h2>
                <button
                  onClick={() => onNavigatePage('outreach')}
                  className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              <div className="space-y-4">
                {personalOutreach.map((o) => (
                  <article
                    key={o.id}
                    className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl overflow-hidden transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {o.imageUrl && (
                      <div className="aspect-[16/8] w-full overflow-hidden border-b border-[var(--border-line)]">
                        <MediaFrame
                          src={o.imageUrl}
                          alt={o.topic}
                          className="w-full h-full"
                          fallbackTitle={o.topic}
                        />
                      </div>
                    )}
                    <div className="p-5">
                      <div className="text-xs text-[var(--accent-bright)] font-semibold mb-1">
                        {o.workType} · {o.platform} · <span className="font-mono tabular-nums">{o.date}</span> · +{o.points} pts
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[var(--ink-main)]">
                        {o.topic}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)] leading-relaxed mt-1.5">
                        Published as a {o.workType.toLowerCase()} on <strong>{o.platform}</strong> by {member.name}. Automatically synced from Outreach Published.
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Other Members / Students Directory Below */}
      {onSelectMember && otherMembers.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-[var(--border-line)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
              {otherMembersHeading}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
              {otherMembers.length} members
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {otherMembers.map((peer) => (
              <button
                key={peer.id}
                type="button"
                onClick={() => {
                  onSelectMember(peer);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-md cursor-pointer"
              >
                <MemberAvatar
                  name={peer.name}
                  avatarUrl={peer.avatarUrl}
                  sizeClass="w-14 h-14 shrink-0"
                  textClass="text-lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[11px] font-semibold text-[#B47B1D] dark:text-[#E0A947]">
                    {peer.adNo}
                  </div>
                  <div className="font-display text-base font-semibold text-[var(--ink-main)] truncate group-hover:text-[var(--accent-bright)] transition-colors">
                    {peer.name}
                  </div>
                  {peer.role && (
                    <div className="text-xs text-[var(--ink-muted)] truncate">{peer.role}</div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}


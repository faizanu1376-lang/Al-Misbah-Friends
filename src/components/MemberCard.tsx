import { Mail, MapPin, Phone, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { isSafeMediaUrl } from '../lib/api';
import type { Member } from '../types';

const PALETTES = [
  'from-[#0F5132] to-[#1A6E46] text-[#F4EFE6]',
  'from-[#1E3A34] to-[#2E5950] text-[#F4EFE6]',
  'from-[#6F4E1E] to-[#9E6F2B] text-[#FAF5EC]',
  'from-[#263849] to-[#3B556E] text-[#F0F4F8]',
  'from-[#3B4B3B] to-[#566E56] text-[#F3F6F3]',
  'from-[#4A3B32] to-[#6E594D] text-[#F7F3F0]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getPalette(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

interface MemberAvatarProps {
  name: string;
  avatarUrl?: string;
  sizeClass?: string;
  textClass?: string;
}

export function MemberAvatar({
  name,
  avatarUrl,
  sizeClass = 'w-16 h-16',
  textClass = 'text-lg',
}: MemberAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const canShowImg = isSafeMediaUrl(avatarUrl) && !imgError;

  if (canShowImg) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-xl object-cover shrink-0 border border-[#E5E2DA] dark:border-[#24342F]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl bg-gradient-to-br ${getPalette(name)} flex items-center justify-center shrink-0 font-display font-semibold tracking-tight select-none ${textClass}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

interface MemberCardProps {
  member: Member;
  accentVariant?: 'core' | 'sub' | 'student';
  onSelect?: (member: Member) => void;
}

export function MemberCard({ member, accentVariant = 'student', onSelect }: MemberCardProps) {
  const isCore = accentVariant === 'core';
  const [imgError, setImgError] = useState(false);
  const hasPhoto = isSafeMediaUrl(member.avatarUrl) && !imgError;

  return (
    <article
      onClick={() => onSelect?.(member)}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(member);
        }
      }}
      className={`group relative overflow-hidden grid grid-cols-12 bg-[var(--bg-surface)] border rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
        isCore
          ? 'min-h-[210px] border-[#D4AF37]/45 dark:border-[#E0A947]/40 hover:border-[#D4AF37]'
          : 'min-h-[188px] border-[var(--border-line)] hover:border-[var(--accent-border)]'
      } ${onSelect ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-border)]' : ''}`}
    >
      {/* LEFT HALF: Full-bleed Portrait Photo */}
      <div className="col-span-5 sm:col-span-5 relative overflow-hidden bg-[var(--bg-subtle)]">
        {hasPhoto ? (
          <img
            src={member.avatarUrl}
            alt={member.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${getPalette(member.name)} flex items-center justify-center font-display font-bold tracking-tight select-none ${
              isCore ? 'text-4xl' : 'text-3xl'
            }`}
            aria-hidden="true"
          >
            {getInitials(member.name)}
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none"
          aria-hidden="true"
        />
        {member.role && accentVariant !== 'student' && (
          <span className="absolute bottom-2.5 left-2.5 right-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#FEF3C7] bg-black/55 backdrop-blur-xs px-2 py-0.5 rounded-md truncate">
            {member.role}
          </span>
        )}
      </div>

      {/* RIGHT HALF: Top Name + Ad. No. right beside the photo, bio & details */}
      <div className="col-span-7 sm:col-span-7 p-4 sm:p-5 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-mono text-[11px] font-semibold tabular-nums text-[#B47B1D] dark:text-[#E0A947]">
              {member.adNo}
            </span>
            {isCore && (
              <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 text-[#92400E] dark:text-[#F3D58D]">
                Core
              </span>
            )}
          </div>

          <h3
            className={`font-display font-semibold text-[var(--ink-main)] leading-snug tracking-tight mb-2 ${
              isCore ? 'text-lg sm:text-xl' : 'text-base sm:text-[17px]'
            }`}
          >
            {member.name}
          </h3>

          <p className="text-xs leading-relaxed text-[var(--ink-muted)] line-clamp-3 mb-3">
            {member.about || 'Dedicated member of the AL-Misbah Friends fellowship.'}
          </p>
        </div>

        <div className="pt-2.5 border-t border-[var(--border-line)] space-y-1.5 text-[11px] text-[var(--ink-muted)]">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3 h-3 shrink-0 text-[var(--accent-bright)]" strokeWidth={1.8} />
            <span className="truncate">{member.address || 'Campus Residence'}</span>
          </div>
          {member.expertise && (
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3 h-3 shrink-0 text-[#B47B1D] dark:text-[#E0A947]" strokeWidth={1.8} />
              <span className="truncate">{member.expertise}</span>
            </div>
          )}
          {(member.phone || member.email) && (
            <div className="flex items-center gap-3 pt-0.5 text-[10px] text-[var(--ink-muted)]">
              {member.phone && (
                <span className="inline-flex items-center gap-1 truncate">
                  <Phone className="w-2.5 h-2.5 shrink-0 text-[var(--accent-bright)]" />
                  <span className="truncate">{member.phone}</span>
                </span>
              )}
              {member.email && (
                <span className="inline-flex items-center gap-1 truncate">
                  <Mail className="w-2.5 h-2.5 shrink-0 text-[var(--accent-bright)]" />
                  <span className="truncate">{member.email}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

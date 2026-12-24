import { MapPin, Sparkles } from 'lucide-react';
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
      className={`group relative flex flex-col bg-white dark:bg-[#121A18] border rounded-2xl transition-all duration-200 hover:-translate-y-0.5 ${
        isCore
          ? 'p-6 sm:p-7 border-[#D8D1C2] dark:border-[#2D3B35] hover:border-[#B47B1D]/60 dark:hover:border-[#E0A947]/50'
          : 'p-5 border-[#E5E2DA] dark:border-[#22302C] hover:border-[var(--accent-border)]'
      } ${onSelect ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-border)]' : ''}`}
    >
      {/* Top row: Avatar + Identity */}
      <div className="flex items-start gap-4 mb-4">
        <MemberAvatar
          name={member.name}
          avatarUrl={member.avatarUrl}
          sizeClass={isCore ? 'w-20 h-20' : 'w-14 h-14'}
          textClass={isCore ? 'text-2xl' : 'text-base'}
        />
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#697570] dark:text-[#8E9E97] mb-1">
            <span>{member.adNo}</span>
            {member.role && accentVariant !== 'student' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans font-semibold text-[#B47B1D] dark:text-[#E0A947] truncate">
                  {member.role}
                </span>
              </>
            )}
          </div>
          <h3
            className={`font-display font-semibold text-[#141A18] dark:text-[#F2F4F2] leading-snug tracking-tight ${
              isCore ? 'text-xl' : 'text-[17px]'
            }`}
          >
            {member.name}
          </h3>
        </div>
      </div>

      {/* Bio */}
      <p className="text-sm leading-relaxed text-[#4F5B56] dark:text-[#A3B0AA] mb-5 line-clamp-3 flex-1">
        {member.about || 'Dedicated member of the Al-Misbah Friends fellowship.'}
      </p>

      {/* Hairline Footer: Address & Expertise (quiet unboxed text, NO active club, NO pills) */}
      <div className="pt-4 border-t border-[#ECE9E2] dark:border-[#1E2B27] space-y-2 text-xs text-[#5E6A65] dark:text-[#96A59E]">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--accent-bright)]" strokeWidth={1.75} />
          <span className="truncate">{member.address || 'Kerala, India'}</span>
        </div>
        {member.expertise && (
          <div className="flex items-start gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B47B1D] dark:text-[#E0A947]" strokeWidth={1.75} />
            <span className="leading-snug">{member.expertise}</span>
          </div>
        )}
      </div>
    </article>
  );
}

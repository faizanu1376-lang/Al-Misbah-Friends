import { X } from 'lucide-react';
import { useState } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import type { Achievement } from '../types';

interface AchievementsPageProps {
  achievements: Achievement[];
}

export function AchievementsPage({ achievements }: AchievementsPageProps) {
  const [selected, setSelected] = useState<Achievement | null>(null);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E2DA] dark:border-[#22302C] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
            Achievements & Honors
          </h1>
          <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1.5">
            Trophies, citations, and milestones earned together by AL-Misbah Friends.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#6B7772] dark:text-[#92A39C]">
          {achievements.length} Milestones
        </div>
      </div>

      {/* Box-by-Box ("dibba dibba") Photo Grid */}
      {achievements.length === 0 ? (
        <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-12 text-center text-sm text-[#64706B] dark:text-[#92A39C]">
          No achievements added yet. Use the Admin Panel to add trophies and photos.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {achievements.map((ach) => (
            <article
              key={ach.id}
              onClick={() => setSelected(ach)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(ach);
                }
              }}
              className="group flex flex-col bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] hover:border-[#B47B1D]/60 dark:hover:border-[#E0A947]/50 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#EFECE5] dark:border-[#1E2B27]">
                <MediaFrame
                  src={ach.imageUrl}
                  alt={ach.title}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackTitle={ach.title}
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#6B7772] dark:text-[#92A39C] mb-2">
                    <span className="font-medium text-[#B47B1D] dark:text-[#E0A947]">
                      {ach.awardType || 'Honor'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ach.date}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2] leading-snug mb-2.5">
                    {ach.title}
                  </h2>
                  <p className="text-sm text-[#4F5B56] dark:text-[#A3B0AA] leading-relaxed line-clamp-3">
                    {ach.description}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Achievement Photo Lightbox */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#24342F] rounded-2xl overflow-hidden relative"
          >
            <button
              onClick={() => setSelected(null)}
              aria-label="Close achievement"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <MediaFrame
              src={selected.imageUrl}
              alt={selected.title}
              className="w-full aspect-[16/10]"
              fallbackTitle={selected.title}
            />
            <div className="p-6 sm:p-8">
              <div className="text-xs text-[#B47B1D] dark:text-[#E0A947] font-medium mb-1.5">
                {selected.awardType} · <span className="font-mono tabular-nums">{selected.date}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18] dark:text-[#F2F4F2] mb-3">
                {selected.title}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#4A5651] dark:text-[#A3B0AA]">
                {selected.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

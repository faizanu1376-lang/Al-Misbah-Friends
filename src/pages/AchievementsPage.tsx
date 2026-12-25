import { useState } from 'react';
import { DetailView } from '../components/DetailView';
import { MediaFrame } from '../components/MediaFrame';
import type { Achievement } from '../types';

interface AchievementsPageProps {
  achievements: Achievement[];
}

export function AchievementsPage({ achievements }: AchievementsPageProps) {
  const [selected, setSelected] = useState<Achievement | null>(null);

  if (selected) {
    const others = achievements.filter((a) => a.id !== selected.id);
    return (
      <DetailView
        backLabel="Back to Achievements"
        onBack={() => setSelected(null)}
        badge={selected.awardType || 'Honor'}
        title={selected.title}
        subtitle={`AL-Misbah Friends · ${selected.date}`}
        imageUrl={selected.imageUrl}
        description={selected.description}
        meta={[
          { label: 'Award Type', value: selected.awardType || 'Honor' },
          { label: 'Date', value: selected.date },
        ]}
        moreHeading="Other Achievements & Honors"
        moreItems={others.map((ach) => ({
          id: ach.id,
          title: ach.title,
          subtitle: ach.description,
          badge: ach.awardType || 'Honor',
          imageUrl: ach.imageUrl,
          meta: ach.date,
          onSelect: () => setSelected(ach),
        }))}
        emptyMoreText="No other achievements added yet."
      />
    );
  }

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {achievements.map((ach) => (
            <article
              key={ach.id}
              onClick={() => {
                setSelected(ach);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(ach);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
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
                  <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2] leading-snug mb-2.5 group-hover:text-[var(--accent-bright)] transition-colors">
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
    </div>
  );
}


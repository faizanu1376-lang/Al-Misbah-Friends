import React from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { MediaFrame } from './MediaFrame';

export interface DetailPreviewItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  imageUrl?: string;
  meta?: string;
  onSelect: () => void;
}

interface DetailViewProps {
  backLabel: string;
  onBack: () => void;
  badge?: string;
  title: string;
  subtitle?: string;
  meta?: { label: string; value: string }[];
  imageUrl?: string;
  hideHeroImage?: boolean;
  heroSlot?: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  moreHeading: string;
  moreItems: DetailPreviewItem[];
  emptyMoreText?: string;
}

export const DetailView: React.FC<DetailViewProps> = ({
  backLabel,
  onBack,
  badge,
  title,
  subtitle,
  meta,
  imageUrl,
  hideHeroImage = false,
  heroSlot,
  description,
  actions,
  children,
  moreHeading,
  moreItems,
  emptyMoreText,
}) => {
  const handleSelectItem = (fn: () => void) => {
    fn();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8 pb-14 animate-page-reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            onBack();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--ink-main)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-bright)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </button>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      <article className="overflow-hidden rounded-3xl border border-[var(--border-line)] bg-[var(--bg-surface)] shadow-sm">
        {heroSlot ? (
          heroSlot
        ) : !hideHeroImage && imageUrl ? (
          <div className="relative aspect-[16/9] max-h-[420px] w-full overflow-hidden bg-[var(--bg-subtle)]">
            <MediaFrame
              src={imageUrl}
              alt={title}
              className="h-full w-full"
              imgClassName="h-full w-full object-cover"
              fallbackTitle={title}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
              {badge && (
                <span className="inline-block rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow">
                  {badge}
                </span>
              )}
              <h1 className="font-display mt-3 text-2xl font-semibold leading-tight sm:text-4xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-2 max-w-3xl text-sm text-white/85 sm:text-base">{subtitle}</p>
              )}
            </div>
          </div>
        ) : null}

        <div className="p-6 sm:p-8 md:p-10 space-y-6">
          {(heroSlot || hideHeroImage || !imageUrl) && (
            <div className="space-y-2 border-b border-[var(--border-line)] pb-5">
              {badge && !heroSlot && (
                <span className="inline-block rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-bright)]">
                  {badge}
                </span>
              )}
              <h1 className="font-display text-2xl font-semibold leading-tight text-[var(--ink-main)] sm:text-4xl">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-[var(--ink-muted)] sm:text-base">{subtitle}</p>
              )}
            </div>
          )}

          {meta && meta.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {meta.map((m, idx) => (
                <div
                  key={`${m.label}-${idx}`}
                  className="rounded-xl border border-[var(--border-line)] bg-[var(--bg-canvas)] px-4 py-2.5"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {m.label}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[var(--ink-main)]">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {description && (
            <p className="max-w-4xl whitespace-pre-line text-sm leading-relaxed text-[var(--ink-main)]/90 sm:text-base">
              {description}
            </p>
          )}

          {children}
        </div>
      </article>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-main)]">
            {moreHeading}
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
            {moreItems.length} {moreItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {moreItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-line)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
            {emptyMoreText || 'No other items available.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {moreItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectItem(item.onSelect)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-line)] bg-[var(--bg-surface)] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-md cursor-pointer"
              >
                {item.imageUrl && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-line)] bg-[var(--bg-subtle)]">
                    <MediaFrame
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      fallbackTitle={item.title}
                    />
                    {item.badge && (
                      <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-xs">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between p-4 gap-2">
                  <div>
                    {!item.imageUrl && item.badge && (
                      <span className="mb-1.5 inline-block rounded-lg bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-bright)]">
                        {item.badge}
                      </span>
                    )}
                    <h3 className="font-display line-clamp-2 text-base font-semibold text-[var(--ink-main)] transition-colors group-hover:text-[var(--accent-bright)]">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-muted)]">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-line)] text-xs font-medium text-[var(--accent-bright)]">
                    <span className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                      {item.meta || ''}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 ml-2">
                      Open
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

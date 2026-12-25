import { BookOpen, Download, ExternalLink, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DetailView } from '../components/DetailView';
import { isSafeMediaUrl } from '../lib/api';
import { downloadLibraryPdf } from '../lib/exports';
import type { LibraryCategory, LibraryItem } from '../types';

interface LibraryPageProps {
  items: LibraryItem[];
}

const CATEGORIES: Array<'All' | LibraryCategory> = ['All', 'Books', 'Articles', 'Essays', 'Study Notes'];

export function LibraryPage({ items }: LibraryPageProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | LibraryCategory>('All');
  const [search, setSearch] = useState('');
  const [readingItem, setReadingItem] = useState<LibraryItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch = activeCategory === 'All' || item.category === activeCategory;
      const queryMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.content || '').toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [items, activeCategory, search]);

  const handleDownloadPdf = (item: LibraryItem) => {
    downloadLibraryPdf(item);
  };

  const getFullParagraphs = (item: LibraryItem): string[] => {
    const raw = (item.content && item.content.trim())
      ? item.content.trim()
      : (item.contentPreview && item.contentPreview.trim())
      ? item.contentPreview.trim()
      : item.summary;
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  };

  if (readingItem) {
    const others = items.filter((i) => i.id !== readingItem.id);
    return (
      <DetailView
        backLabel="Back to Library"
        onBack={() => setReadingItem(null)}
        badge={readingItem.category}
        title={readingItem.title}
        subtitle={`Authored by ${readingItem.author}`}
        hideHeroImage
        meta={[
          { label: 'Author', value: readingItem.author },
          { label: 'Category', value: readingItem.category },
          { label: 'Year', value: String(readingItem.year) },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDownloadPdf(readingItem)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            {isSafeMediaUrl(readingItem.downloadUrl) && (
              <a
                href={readingItem.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-main)] hover:border-[var(--accent-border)]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Original File</span>
              </a>
            )}
          </div>
        }
        moreHeading="Other Books & Writings"
        moreItems={others.map((vol) => ({
          id: vol.id,
          title: vol.title,
          subtitle: `${vol.author} · ${vol.summary}`,
          badge: vol.category,
          meta: String(vol.year),
          onSelect: () => setReadingItem(vol),
        }))}
        emptyMoreText="No other volumes in the library yet."
      >
        <div className="space-y-5">
          {readingItem.summary && (
            <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-line)] text-sm italic text-[var(--ink-muted)]">
              {readingItem.summary}
            </div>
          )}
          <div className="space-y-4 text-sm sm:text-base leading-8 text-[var(--ink-main)] border-t border-[var(--border-line)] pt-6 whitespace-pre-line">
            {getFullParagraphs(readingItem).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>
      </DetailView>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-main)] tracking-tight">
            Class Library
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Read the complete text right in the reader or download any volume directly as a formatted PDF.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
          {filtered.length} Volumes
        </div>
      </div>

      {/* Category Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-main)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-main)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books, essays, or authors..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--ink-main)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]"
          />
        </div>
      </div>

      {/* Library Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] rounded-2xl p-12 text-center text-sm text-[var(--ink-muted)]">
          No library items matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => {
                setReadingItem(item);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setReadingItem(item);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="flex flex-col justify-between bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] mb-3">
                  <span className="font-semibold text-[#B47B1D] dark:text-[#E0A947]">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.year}</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[var(--ink-main)] leading-snug mb-1.5">
                  {item.title}
                </h2>
                <p className="text-xs font-medium text-[var(--ink-muted)] mb-3">
                  By {item.author}
                </p>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed line-clamp-3 mb-6">
                  {item.summary}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-[var(--border-line)]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReadingItem(item);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadPdf(item);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--ink-main)] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                {isSafeMediaUrl(item.downloadUrl) && (
                  <a
                    href={item.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Open external file"
                    className="inline-flex items-center justify-center p-2 rounded-lg border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-[var(--ink-main)] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}


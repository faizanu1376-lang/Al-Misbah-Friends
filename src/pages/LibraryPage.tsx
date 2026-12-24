import { BookOpen, Download, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isSafeMediaUrl } from '../lib/api';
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
        item.summary.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [items, activeCategory, search]);

  const handleDownload = (item: LibraryItem) => {
    if (isSafeMediaUrl(item.downloadUrl)) {
      const a = document.createElement('a');
      a.href = item.downloadUrl!;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      return;
    }
    const text = `${item.title}\nBy ${item.author} (${item.year})\nCategory: ${item.category}\n\n${item.summary}\n\n${item.contentPreview || ''}`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E2DA] dark:border-[#22302C] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
            Class Library
          </h1>
          <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1.5">
            Curated books, thoughtful articles, student essays, and collaborative study notes.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#6B7772] dark:text-[#92A39C]">
          {filtered.length} Volumes
        </div>
      </div>

      {/* Category Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#ECE9E2] dark:bg-[#16211E] w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-white dark:bg-[#0D1412] text-[#141A18] dark:text-[#F2F4F2]'
                  : 'text-[#5D6964] dark:text-[#92A39C] hover:text-[#141A18] dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#7C8882] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books, essays, or authors..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] text-[#141A18] dark:text-[#F2F4F2] placeholder:text-[#8A9690] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
          />
        </div>
      </div>

      {/* Library Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-12 text-center text-sm text-[#64706B] dark:text-[#92A39C]">
          No library items matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-6 transition-colors hover:border-[#0F5132]/45 dark:hover:border-[#34D399]/45"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#6B7772] dark:text-[#92A39C] mb-3">
                  <span className="font-medium text-[#B47B1D] dark:text-[#E0A947]">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.year}</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[#141A18] dark:text-[#F2F4F2] leading-snug mb-1.5">
                  {item.title}
                </h2>
                <p className="text-xs font-medium text-[#5D6964] dark:text-[#96A6A0] mb-3">
                  By {item.author}
                </p>
                <p className="text-sm text-[#4F5B56] dark:text-[#A3B0AA] leading-relaxed line-clamp-3 mb-6">
                  {item.summary}
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-4 border-t border-[#EFECE5] dark:border-[#1E2B27]">
                <button
                  onClick={() => setReadingItem(item)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read</span>
                </button>
                <button
                  onClick={() => handleDownload(item)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#F1EEE7] dark:bg-[#1B2824] text-[#141A18] dark:text-[#F2F4F2] hover:bg-[#E5E0D5] dark:hover:bg-[#243530] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Reader Preview Modal */}
      {readingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setReadingItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#24342F] rounded-2xl p-6 sm:p-8 relative max-h-[85vh] overflow-y-auto"
          >
            <button
              onClick={() => setReadingItem(null)}
              aria-label="Close reader"
              className="absolute top-4 right-4 p-2 rounded-lg text-[#66736D] hover:bg-[#F1EEE7] dark:hover:bg-[#1B2824] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="text-xs text-[#B47B1D] dark:text-[#E0A947] font-medium mb-2">
              {readingItem.category} · {readingItem.year}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18] dark:text-[#F2F4F2] mb-1">
              {readingItem.title}
            </h2>
            <p className="text-sm text-[#64706B] dark:text-[#92A39C] mb-6">
              Authored by {readingItem.author}
            </p>
            <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#38433E] dark:text-[#C5D1CC] border-t border-[#EFECE5] dark:border-[#1E2B27] pt-5 mb-6">
              <p>{readingItem.summary}</p>
              {readingItem.contentPreview && (
                <p className="italic font-display text-lg text-[#1F2B26] dark:text-[#E4EDE8]">
                  “{readingItem.contentPreview}”
                </p>
              )}
            </div>
            <button
              onClick={() => handleDownload(readingItem)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Copy</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

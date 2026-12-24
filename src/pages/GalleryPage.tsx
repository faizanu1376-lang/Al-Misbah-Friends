import { Play, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaFrame } from '../components/MediaFrame';
import { isSafeMediaUrl } from '../lib/api';
import type { GalleryItem } from '../types';

interface GalleryPageProps {
  items: GalleryItem[];
}

export function GalleryPage({ items }: GalleryPageProps) {
  const [filter, setFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.mediaType === filter);
  }, [items, filter]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E2DA] dark:border-[#22302C] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
            Al-Misbah Gallery
          </h1>
          <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1.5">
            Photographs and video memories curated and uploaded through the Admin Panel.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#ECE9E2] dark:bg-[#16211E] self-start">
          {(['all', 'photo', 'video'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilter(mode)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors capitalize cursor-pointer ${
                filter === mode
                  ? 'bg-white dark:bg-[#0D1412] text-[#141A18] dark:text-[#F2F4F2]'
                  : 'text-[#5D6964] dark:text-[#92A39C] hover:text-[#141A18] dark:hover:text-white'
              }`}
            >
              {mode === 'all' ? 'All Media' : `${mode}s`}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-12 text-center text-sm text-[#64706B] dark:text-[#92A39C]">
          No {filter === 'all' ? 'media items' : `${filter}s`} in the gallery yet. Upload photos or videos from the Admin Panel.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelected(item)}
              className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] text-left aspect-[4/3] cursor-pointer"
            >
              {item.mediaType === 'video' && isSafeMediaUrl(item.mediaUrl) ? (
                <div className="relative w-full h-full bg-[#0C1411]">
                  <video
                    src={item.mediaUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/90 text-[#141A18] flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
                      <Play className="w-5 h-5 ml-0.5 fill-current" />
                    </div>
                  </div>
                </div>
              ) : (
                <MediaFrame
                  src={item.mediaUrl}
                  alt={item.title}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackTitle={item.title}
                />
              )}

              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white">
                <div className="text-xs font-mono tabular-nums text-white/75 mb-0.5">
                  {item.date} · {item.mediaType}
                </div>
                <div className="font-display text-lg font-medium leading-snug">{item.title}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#0F1715] text-white rounded-2xl overflow-hidden border border-white/15 relative"
          >
            <button
              onClick={() => setSelected(null)}
              aria-label="Close viewer"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {selected.mediaType === 'video' && isSafeMediaUrl(selected.mediaUrl) ? (
              <video
                src={selected.mediaUrl}
                controls
                autoPlay
                className="w-full max-h-[70vh] bg-black"
              />
            ) : (
              <MediaFrame
                src={selected.mediaUrl}
                alt={selected.title}
                className="w-full max-h-[70vh] bg-black"
                imgClassName="w-full max-h-[70vh] object-contain"
                fallbackTitle={selected.title}
              />
            )}
            <div className="p-6">
              <div className="text-xs font-mono tabular-nums text-white/60 mb-1">
                {selected.date} · {selected.mediaType}
              </div>
              <h2 className="font-display text-2xl font-semibold">{selected.title}</h2>
              {selected.caption && (
                <p className="text-sm text-white/75 mt-1.5">{selected.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

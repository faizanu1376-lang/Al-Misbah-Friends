import { Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { isSafeMediaUrl } from '../lib/api';

interface MediaFrameProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
}

export function MediaFrame({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  fallbackTitle,
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);
  const valid = isSafeMediaUrl(src) && !failed;

  if (!valid) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F5132]/15 via-[#E5E2DA]/40 to-[#B47B1D]/15 dark:from-[#0F5132]/30 dark:via-[#182420] dark:to-[#B47B1D]/20 text-[#495550] dark:text-[#9AA8A2] p-4 text-center ${className}`}
      >
        <ImageIcon className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.5} />
        {fallbackTitle ? (
          <span className="text-xs font-medium leading-snug max-w-[180px]">{fallbackTitle}</span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}

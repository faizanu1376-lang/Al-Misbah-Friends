interface BrandLogoProps {
  size?: number;
  className?: string;
  inverted?: boolean;
  src?: string;
}

export function BrandLogo({ size = 56, className = '', inverted = false, src }: BrandLogoProps) {
  if (src && src.trim()) {
    return (
      <img
        src={src.trim()}
        alt="AL-Misbah Friends logo"
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-xl object-cover shrink-0 ${className}`}
      />
    );
  }

  const strokeMain = inverted ? '#F4E5C2' : '#0F5132';
  const strokeAccent = inverted ? '#E0A947' : '#B47B1D';
  const flameFill = inverted ? '#E0A947' : '#B47B1D';
  const bgArch = inverted ? 'rgba(20, 32, 27, 0.55)' : 'rgba(15, 81, 50, 0.06)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer octagonal architectural seal */}
      <rect
        x="14"
        y="14"
        width="52"
        height="52"
        rx="6"
        transform="rotate(45 40 40)"
        stroke={strokeAccent}
        strokeWidth="1.4"
        strokeOpacity="0.65"
      />
      <rect
        x="12"
        y="12"
        width="56"
        height="56"
        rx="8"
        fill={bgArch}
        stroke={strokeMain}
        strokeWidth="1.6"
      />
      {/* Pointed arch frame */}
      <path
        d="M24 58V39C24 29 31.5 22 40 17C48.5 22 56 29 56 39V58"
        stroke={strokeAccent}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Lantern hanging loop */}
      <circle cx="40" cy="26" r="2.2" stroke={strokeMain} strokeWidth="1.4" />
      <line x1="40" y1="28.2" x2="40" y2="31" stroke={strokeMain} strokeWidth="1.4" />
      {/* Lantern dome & body */}
      <path
        d="M32 36C32 32.5 35.5 31 40 31C44.5 31 48 32.5 48 36H32Z"
        stroke={strokeMain}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M33.5 36L31.5 51H48.5L46.5 36"
        stroke={strokeMain}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Luminous flame */}
      <path
        d="M40 38.5C41.8 41.2 43.2 43.2 43.2 45.2C43.2 47.1 41.8 48.5 40 48.5C38.2 48.5 36.8 47.1 36.8 45.2C36.8 43.2 38.2 41.2 40 38.5Z"
        fill={flameFill}
      />
      {/* Lantern base */}
      <line x1="28" y1="54.5" x2="52" y2="54.5" stroke={strokeMain} strokeWidth="1.8" strokeLinecap="round" />
      <line x1="31" y1="58" x2="49" y2="58" stroke={strokeAccent} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

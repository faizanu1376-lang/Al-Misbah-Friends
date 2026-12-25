import { BrandLogo } from './BrandLogo';

interface WelcomeSplashProps {
  onEnter: () => void;
  styleLabel: string;
  logoUrl?: string;
}

const MOTES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 98}%`,
  size: i % 3 === 0 ? 7 : i % 2 === 0 ? 5 : 4,
  dur: `${3.6 + (i % 5) * 0.75}s`,
  delay: `${(i % 7) * 0.45}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 14)}px`,
  color: i % 3 === 0 ? '#F3D58D' : i % 2 === 0 ? '#E0A947' : '#F8F4E6',
}));

export function WelcomeSplash({ onEnter, styleLabel, logoUrl }: WelcomeSplashProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden px-6 text-center"
      style={{
        background: 'linear-gradient(145deg, var(--accent-deep) 0%, #07100c 52%, var(--accent-mid) 125%)',
      }}
    >
      {/* Sprinkling Golden Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {MOTES.map((m) => (
          <span
            key={m.id}
            className="sprinkle-mote absolute top-0 rounded-full"
            style={
              {
                left: m.left,
                width: m.size,
                height: m.size,
                backgroundColor: m.color,
                boxShadow: `0 0 10px ${m.color}`,
                '--dur': m.dur,
                '--delay': m.delay,
                '--drift': m.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle architectural concentric ring */}
      <div
        className="pointer-events-none absolute w-[520px] h-[520px] rounded-full border border-[#E0A947]/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute w-[360px] h-[360px] rounded-full border border-white/10"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        <div className="mb-7 p-4 rounded-3xl bg-white/[0.06] border border-[#E0A947]/35 backdrop-blur-sm sparkle-twinkle">
          <BrandLogo size={76} inverted src={logoUrl} />
        </div>

        <p className="font-mono text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#EBD29A] mb-4">
          {styleLabel}
        </p>

        <h1
          className="font-display font-semibold uppercase tracking-[0.04em] text-[#FCF8EE] leading-[1.1] text-balance mb-5"
          style={{ fontSize: 'clamp(1.9rem, 5.2vw, 3.8rem)' }}
        >
          WELCOME TO THE AL-MISBAH FRIENDS CLUB PORTAL
        </h1>

        <p className="text-sm sm:text-base text-[#D4E0DA]/85 max-w-lg mb-9 leading-relaxed">
          AL-Misbah Friends · Celebrating scholarship, speech, art, service, and enduring brotherhood across nine vibrant wings.
        </p>

        <button
          onClick={onEnter}
          className="px-8 py-3.5 text-sm font-semibold tracking-wider uppercase rounded-2xl bg-[#E0A947] text-[#141A18] hover:bg-[#EBBC67] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer shadow-xl shadow-black/25"
        >
          Enter Portal
        </button>
      </div>
    </div>
  );
}

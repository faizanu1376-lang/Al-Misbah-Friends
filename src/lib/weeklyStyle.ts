/**
 * 500 Automatic Weekly Decorative Styles Engine.
 * Changes decor automatically every 7 days without modifying saved data.
 */
export interface WeeklyStyle {
  index: number; // 1..500
  label: string;
  gradientAngle: number;
  patternType: 'lattice' | 'dots' | 'arch' | 'diamond' | 'waves' | 'grid' | 'stars' | 'diagonal' | 'rings' | 'chevrons';
  radiusClass: string;
  ribbonLabel: string;
  borderStyle: string;
  glowOpacity: number;
  flourishSymbol: string;
}

const PATTERN_TYPES: WeeklyStyle['patternType'][] = [
  'lattice',
  'dots',
  'arch',
  'diamond',
  'waves',
  'grid',
  'stars',
  'diagonal',
  'rings',
  'chevrons',
];

const ADJECTIVES = [
  'Lantern', 'Courtyard', 'Crescent', 'Manuscript', 'Celestial',
  'Amber', 'Archway', 'Monograph', 'Mosaic', 'Heritage',
];

const MOTIFS = [
  'Edition', 'Folio', 'Harmony', 'Pavilion', 'Signature',
];

const FLOURISHES = ['✦', '❖', '◈', '✧', '◇'];

const RADIUS_OPTIONS = ['rounded-2xl', 'rounded-3xl', 'rounded-xl', 'rounded-[22px]', 'rounded-[28px]'];

const RIBBONS = [
  'Weekly Edition · AL-Misbah Friends',
  'Curated Portal Decor',
  'Fellowship Seasonal Edition',
  'Lantern Chronicle Styling',
  'Grand Courtyard Edition',
];

export function getCurrentWeekStyleIndex(): number {
  const weekNumber = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
  return (weekNumber % 500) + 1;
}

export function getWeeklyStyle(customIndex?: number): WeeklyStyle {
  const safeIndex =
    typeof customIndex === 'number' && customIndex >= 1 && customIndex <= 500
      ? Math.floor(customIndex)
      : getCurrentWeekStyleIndex();

  const zero = safeIndex - 1;
  const patternType = PATTERN_TYPES[zero % PATTERN_TYPES.length];
  const adj = ADJECTIVES[Math.floor(zero / 10) % ADJECTIVES.length];
  const motif = MOTIFS[Math.floor(zero / 100) % MOTIFS.length];
  const flourishSymbol = FLOURISHES[zero % FLOURISHES.length];
  const radiusClass = RADIUS_OPTIONS[Math.floor(zero / 20) % RADIUS_OPTIONS.length];
  const ribbonLabel = RIBBONS[Math.floor(zero / 50) % RIBBONS.length];
  const gradientAngle = 115 + ((zero * 17) % 140);
  const glowOpacity = 0.08 + ((zero % 7) * 0.02);

  return {
    index: safeIndex,
    label: `${adj} ${motif} #${String(safeIndex).padStart(3, '0')}`,
    gradientAngle,
    patternType,
    radiusClass,
    ribbonLabel,
    borderStyle: zero % 2 === 0 ? 'solid' : 'solid',
    glowOpacity,
    flourishSymbol,
  };
}

export function getPatternBackgroundCss(patternType: WeeklyStyle['patternType']): string {
  switch (patternType) {
    case 'dots':
      return 'radial-gradient(currentColor 1px, transparent 1px)';
    case 'grid':
      return 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)';
    case 'diagonal':
      return 'repeating-linear-gradient(45deg, currentColor 0px, currentColor 1px, transparent 1px, transparent 14px)';
    case 'diamond':
      return 'linear-gradient(135deg, currentColor 1px, transparent 1px), linear-gradient(45deg, currentColor 1px, transparent 1px)';
    case 'rings':
      return 'radial-gradient(circle at center, transparent 10px, currentColor 11px, transparent 12px)';
    case 'waves':
      return 'repeating-radial-gradient(circle at 0 0, transparent 0, currentColor 1px, transparent 16px)';
    default:
      return 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)';
  }
}

export type FormatId = '16:9' | '9:16' | '4:5' | '1:1' | '4:3';
export type LayoutRule = 'stack' | 'crop-safe' | 'title-first';

export interface Slide {
  id: string;
  kicker: string;
  title: string;
  body: string;
  bullets: string[];
  stat: string;
  statLabel: string;
  visual: 'bars' | 'rings' | 'grid' | 'wave' | 'dots' | 'steps';
  hue: number;
  speakerNotes: string;
}

export interface FormatSpec {
  id: FormatId;
  label: string;
  use: string;
  width: number;
  height: number;
  /** Fraction of the frame kept clear on each edge for platform UI. */
  safe: { top: number; right: number; bottom: number; left: number };
  /** Rough character budget for body copy at a readable size. */
  bodyCapacity: number;
}

export const FORMATS: FormatSpec[] = [
  { id: '16:9', label: '16:9', use: 'Original deck', width: 1920, height: 1080, safe: { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 }, bodyCapacity: 340 },
  { id: '9:16', label: '9:16', use: 'Stories / Reels', width: 1080, height: 1920, safe: { top: 0.14, right: 0.06, bottom: 0.18, left: 0.06 }, bodyCapacity: 210 },
  { id: '4:5', label: '4:5', use: 'Feed portrait', width: 1080, height: 1350, safe: { top: 0.06, right: 0.06, bottom: 0.08, left: 0.06 }, bodyCapacity: 260 },
  { id: '1:1', label: '1:1', use: 'Square post', width: 1080, height: 1080, safe: { top: 0.06, right: 0.06, bottom: 0.06, left: 0.06 }, bodyCapacity: 190 },
  { id: '4:3', label: '4:3', use: 'Classic / docs', width: 1440, height: 1080, safe: { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 }, bodyCapacity: 300 },
];

export const LAYOUT_RULES: { id: LayoutRule; label: string; blurb: string }[] = [
  { id: 'stack', label: 'Stack', blurb: 'Title, copy and visual stack vertically in reading order.' },
  { id: 'crop-safe', label: 'Crop-safe', blurb: 'Visual shrinks and stays inside the safe zone; copy gets priority.' },
  { id: 'title-first', label: 'Title-first', blurb: 'Oversized title leads; body condenses to a supporting line.' },
];

/** Layout rules change how much copy fits before it feels cramped. */
export const RULE_CAPACITY_FACTOR: Record<LayoutRule, number> = {
  stack: 1,
  'crop-safe': 1.2,
  'title-first': 0.72,
};

export function formatById(id: FormatId): FormatSpec {
  const found = FORMATS.find((f) => f.id === id);
  if (!found) throw new Error(`Unknown format: ${id}`);
  return found;
}

export function resolveRule(
  slideId: string,
  globalRule: LayoutRule,
  overrides: Record<string, LayoutRule | undefined>,
): LayoutRule {
  return overrides[slideId] ?? globalRule;
}

export type OverflowLevel = 'ok' | 'tight' | 'overflow';

export interface OverflowReport {
  level: OverflowLevel;
  /** Estimated copy load as a percentage of the format's budget. */
  loadPercent: number;
  message: string;
}

/**
 * Heuristic only: weighs body length, bullet text and title length against a
 * per-format character budget adjusted by the layout rule. It flags risk; it
 * does not measure real rendered text.
 */
export function assessOverflow(slide: Slide, formatId: FormatId, rule: LayoutRule): OverflowReport {
  const format = formatById(formatId);
  const bulletChars = slide.bullets.join('').length;
  const load = slide.body.length + bulletChars * 0.85 + Math.max(0, slide.title.length - 34) * 2.2;
  const capacity = format.bodyCapacity * RULE_CAPACITY_FACTOR[rule];
  const ratio = load / capacity;
  const loadPercent = Math.round(ratio * 100);
  if (ratio > 1.05) {
    return {
      level: 'overflow',
      loadPercent,
      message: `Likely overflow in ${formatId} — copy is ~${loadPercent}% of the readable budget. Shorten the body or try Crop-safe.`,
    };
  }
  if (ratio > 0.82) {
    return {
      level: 'tight',
      loadPercent,
      message: `Tight in ${formatId} (~${loadPercent}% of budget). Check the smallest text before exporting.`,
    };
  }
  return { level: 'ok', loadPercent, message: `Fits comfortably in ${formatId} (~${loadPercent}% of budget).` };
}

export interface ManifestItem {
  file: string;
  slideId: string;
  slideTitle: string;
  format: FormatId;
  dimensions: string;
  layoutRule: LayoutRule;
  overflow: OverflowLevel;
  speakerNotes: string | null;
}

export interface ExportManifest {
  generatedBy: string;
  simulated: true;
  deck: string;
  includeSpeakerNotes: boolean;
  formats: FormatId[];
  itemCount: number;
  warnings: string[];
  items: ManifestItem[];
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'slide';
}

export function buildManifest(args: {
  deckTitle: string;
  slides: Slide[];
  formats: FormatId[];
  globalRule: LayoutRule;
  overrides: Record<string, LayoutRule | undefined>;
  includeSpeakerNotes: boolean;
}): ExportManifest {
  const items: ManifestItem[] = [];
  const warnings: string[] = [];
  for (const formatId of args.formats) {
    const format = formatById(formatId);
    args.slides.forEach((slide, index) => {
      const rule = resolveRule(slide.id, args.globalRule, args.overrides);
      const report = assessOverflow(slide, formatId, rule);
      if (report.level !== 'ok') {
        warnings.push(`Slide ${index + 1} “${slide.title}” (${formatId}): ${report.level} at ~${report.loadPercent}% of copy budget.`);
      }
      items.push({
        file: `${String(index + 1).padStart(2, '0')}-${slugify(slide.title)}-${formatId.replace(':', 'x')}.pdf`,
        slideId: slide.id,
        slideTitle: slide.title,
        format: formatId,
        dimensions: `${format.width}×${format.height}`,
        layoutRule: rule,
        overflow: report.level,
        speakerNotes: args.includeSpeakerNotes ? slide.speakerNotes : null,
      });
    });
  }
  return {
    generatedBy: 'Format Studio — independent concept demo by Danish Munawar (simulated export, no files rendered)',
    simulated: true,
    deck: args.deckTitle,
    includeSpeakerNotes: args.includeSpeakerNotes,
    formats: [...args.formats],
    itemCount: items.length,
    warnings,
    items,
  };
}

import { describe, expect, it } from 'vitest';
import { assessOverflow, buildManifest, formatById, resolveRule, type Slide } from './logic';
import { SLIDES } from './data';

const slide = (overrides: Partial<Slide>): Slide => ({ ...SLIDES[0], ...overrides });

describe('format specs', () => {
  it('keeps the original deck at 1920×1080 landscape', () => {
    const f = formatById('16:9');
    expect([f.width, f.height]).toEqual([1920, 1080]);
  });
  it('gives 9:16 the largest top/bottom safe zones for platform UI', () => {
    const story = formatById('9:16');
    expect(story.safe.top).toBeGreaterThan(formatById('1:1').safe.top);
    expect(story.safe.bottom).toBeGreaterThan(formatById('4:5').safe.bottom);
  });
});

describe('resolveRule', () => {
  it('uses the global rule when a slide has no override', () => {
    expect(resolveRule('s1', 'stack', {})).toBe('stack');
  });
  it('prefers a per-slide override over the global rule', () => {
    expect(resolveRule('s1', 'stack', { s1: 'title-first' })).toBe('title-first');
  });
});

describe('assessOverflow', () => {
  it('passes a short slide in every format', () => {
    const short = slide({ title: 'Short', body: 'Brief copy.', bullets: [] });
    for (const id of ['16:9', '9:16', '4:5', '1:1', '4:3'] as const) {
      expect(assessOverflow(short, id, 'stack').level).toBe('ok');
    }
  });
  it('flags long copy in 1:1 sooner than in 16:9', () => {
    const long = slide({ body: 'x'.repeat(230), bullets: ['y'.repeat(40), 'z'.repeat(40)] });
    expect(assessOverflow(long, '1:1', 'stack').level).toBe('overflow');
    expect(assessOverflow(long, '16:9', 'stack').level).not.toBe('overflow');
  });
  it('crop-safe buys headroom and title-first spends it', () => {
    const s = SLIDES[3];
    const crop = assessOverflow(s, '1:1', 'crop-safe').loadPercent;
    const stack = assessOverflow(s, '1:1', 'stack').loadPercent;
    const title = assessOverflow(s, '1:1', 'title-first').loadPercent;
    expect(crop).toBeLessThan(stack);
    expect(title).toBeGreaterThan(stack);
  });
});

describe('buildManifest', () => {
  const base = {
    deckTitle: 'Mock deck',
    slides: SLIDES,
    globalRule: 'stack' as const,
    overrides: { s4: 'crop-safe' as const },
  };
  it('creates one item per slide per selected format', () => {
    const m = buildManifest({ ...base, formats: ['9:16', '1:1'], includeSpeakerNotes: false });
    expect(m.itemCount).toBe(SLIDES.length * 2);
    expect(m.simulated).toBe(true);
  });
  it('includes speaker notes only when toggled on', () => {
    const off = buildManifest({ ...base, formats: ['4:5'], includeSpeakerNotes: false });
    const on = buildManifest({ ...base, formats: ['4:5'], includeSpeakerNotes: true });
    expect(off.items.every((i) => i.speakerNotes === null)).toBe(true);
    expect(on.items[0].speakerNotes).toBe(SLIDES[0].speakerNotes);
  });
  it('applies per-slide overrides and records dimensions + warnings', () => {
    const m = buildManifest({ ...base, formats: ['1:1'], includeSpeakerNotes: true });
    expect(m.items.find((i) => i.slideId === 's4')?.layoutRule).toBe('crop-safe');
    expect(m.items[0].dimensions).toBe('1080×1080');
    expect(m.items[0].file).toMatch(/^01-.*-1x1\.pdf$/);
    expect(Array.isArray(m.warnings)).toBe(true);
  });
  it('returns an empty queue when no formats are selected', () => {
    const m = buildManifest({ ...base, formats: [], includeSpeakerNotes: false });
    expect(m.itemCount).toBe(0);
    expect(m.warnings).toEqual([]);
  });
});

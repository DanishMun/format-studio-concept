import { useMemo, useState } from 'react';
import { DECK_TITLE, SLIDES } from './data';
import {
  FORMATS,
  LAYOUT_RULES,
  assessOverflow,
  buildManifest,
  formatById,
  resolveRule,
  type FormatId,
  type LayoutRule,
  type Slide,
} from './logic';

type ViewMode = 'single' | 'compare' | 'grid';

function Visual({ slide }: { slide: Slide }) {
  const bars = [38, 62, 48, 80, 58, 92];
  return (
    <div className={`visual visual-${slide.visual}`} style={{ '--hue': slide.hue } as React.CSSProperties} aria-hidden="true">
      {slide.visual === 'bars' && bars.map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
      {slide.visual === 'rings' && (<><i /><i /><i /></>)}
      {slide.visual === 'grid' && Array.from({ length: 12 }).map((_, i) => <span key={i} />)}
      {slide.visual === 'dots' && Array.from({ length: 20 }).map((_, i) => <span key={i} />)}
      {slide.visual === 'steps' && bars.slice(0, 4).map((h, i) => <span key={i} style={{ height: `${30 + i * 20}%` }} />)}
      {slide.visual === 'wave' && (<svg viewBox="0 0 200 80" preserveAspectRatio="none"><path d="M0 62 C35 58 45 30 75 36 S125 62 155 34 S190 16 200 20 L200 80 L0 80 Z" /></svg>)}
      <strong className="visual-stat">{slide.stat}<small>{slide.statLabel}</small></strong>
    </div>
  );
}

function SlideCanvas({
  slide, formatId, rule, showSafe, compact = false,
}: {
  slide: Slide; formatId: FormatId; rule: LayoutRule; showSafe: boolean; compact?: boolean;
}) {
  const format = formatById(formatId);
  const report = assessOverflow(slide, formatId, rule);
  const portrait = format.height > format.width;
  return (
    <figure className="canvas-wrap">
      <div
        className={`canvas rule-${rule} ${portrait ? 'is-portrait' : ''} ${compact ? 'is-compact' : ''}`}
        style={{ aspectRatio: `${format.width} / ${format.height}`, '--hue': slide.hue } as React.CSSProperties}
        role="img"
        aria-label={`Preview of slide “${slide.title}” reflowed to ${formatId} using the ${rule} layout rule. ${report.message}`}
      >
        {showSafe && (
          <div
            className="safe-zone"
            aria-hidden="true"
            style={{
              top: `${format.safe.top * 100}%`, right: `${format.safe.right * 100}%`,
              bottom: `${format.safe.bottom * 100}%`, left: `${format.safe.left * 100}%`,
            }}
          ><span>Safe zone</span></div>
        )}
        <div className="canvas-inner">
          <p className="kicker">{slide.kicker}</p>
          <h3>{slide.title}</h3>
          <p className="canvas-body">{slide.body}</p>
          <ul>{slide.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
          <Visual slide={slide} />
        </div>
      </div>
      <figcaption>
        <span>{formatId} · {format.width}×{format.height} · {LAYOUT_RULES.find((r) => r.id === rule)?.label}</span>
        <span className={`badge badge-${report.level}`}>
          {report.level === 'ok' ? 'Fits' : report.level === 'tight' ? `Tight · ${report.loadPercent}%` : `Overflow risk · ${report.loadPercent}%`}
        </span>
      </figcaption>
    </figure>
  );
}

export default function App() {
  const [slideId, setSlideId] = useState(SLIDES[3].id);
  const [formatId, setFormatId] = useState<FormatId>('9:16');
  const [view, setView] = useState<ViewMode>('compare');
  const [globalRule, setGlobalRule] = useState<LayoutRule>('stack');
  const [overrides, setOverrides] = useState<Record<string, LayoutRule | undefined>>({});
  const [showSafe, setShowSafe] = useState(true);
  const [exportFormats, setExportFormats] = useState<FormatId[]>(['9:16', '4:5', '1:1']);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [manifestText, setManifestText] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const slide = SLIDES.find((s) => s.id === slideId) ?? SLIDES[0];
  const slideIndex = SLIDES.indexOf(slide);
  const activeRule = resolveRule(slide.id, globalRule, overrides);
  const report = assessOverflow(slide, formatId, activeRule);

  const manifest = useMemo(
    () => buildManifest({ deckTitle: DECK_TITLE, slides: SLIDES, formats: exportFormats, globalRule, overrides, includeSpeakerNotes: includeNotes }),
    [exportFormats, globalRule, overrides, includeNotes],
  );

  const toggleExportFormat = (id: FormatId) => {
    setManifestText('');
    setExportFormats((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const generate = () => {
    setManifestText(JSON.stringify(manifest, null, 2));
    setCopyStatus('');
  };

  const download = () => {
    const text = manifestText || JSON.stringify(manifest, null, 2);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'format-studio-export-manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(manifestText || JSON.stringify(manifest, null, 2));
      setCopyStatus('Manifest copied to clipboard.');
    } catch {
      setCopyStatus('Clipboard unavailable here — use Download JSON instead.');
    }
  };

  return (
    <div className="page">
      <a className="skip" href="#studio">Skip to the studio</a>
      <header className="hero">
        <p className="eyebrow">Independent concept demo · by Danish Munawar</p>
        <h1>Format Studio</h1>
        <p className="lede">
          One 16:9 deck, reflowed for the places it actually gets shared — stories, feeds and
          square posts — with a bulk export queue that can carry speaker notes along.
        </p>
        <p className="disclaimer" role="note">
          <strong>Unofficial concept.</strong> This is an independent demo built for a job
          application. It is not affiliated with, endorsed by, or built by Pitch. No Pitch logos,
          assets or private data are used — every slide below is invented mock content, and export
          is simulated.
        </p>
        <div className="gap-card">
          <h2>Why this layer?</h2>
          <p>
            Pitch&rsquo;s help centre states slides are 1920×1080 landscape and portrait or other
            ratios aren&rsquo;t possible, and that PDF export runs one presentation at a time
            without speaker notes or comments. Format Studio explores the missing export /
            social-format layer on top of a deck — it does not rebuild the editor.
          </p>
          <p className="sources">
            Sources:{' '}
            <a href="https://help.pitch.com/en/articles/5524801-frequently-asked-questions" target="_blank" rel="noreferrer">Pitch help centre FAQ</a>
            {' · '}
            <a href="https://help.pitch.com/en/articles/3551638-export-a-presentation-to-pdf" target="_blank" rel="noreferrer">Export a presentation to PDF</a>
          </p>
        </div>
      </header>

      <main id="studio" className="studio">
        <section className="panel controls" aria-labelledby="controls-heading">
          <h2 id="controls-heading">1 · Reflow</h2>

          <fieldset>
            <legend>Target format</legend>
            <div className="chip-row">
              {FORMATS.map((f) => (
                <button key={f.id} type="button" className="chip" aria-pressed={formatId === f.id} onClick={() => setFormatId(f.id)}>
                  <strong>{f.label}</strong><span>{f.use}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>View</legend>
            <div className="segmented" role="group" aria-label="Preview view mode">
              {([['single', 'Single'], ['compare', 'Before / after'], ['grid', 'All formats']] as [ViewMode, string][]).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Layout rule (whole deck)</legend>
            <div className="rule-list">
              {LAYOUT_RULES.map((r) => (
                <label key={r.id} className="rule-option">
                  <input type="radio" name="global-rule" value={r.id} checked={globalRule === r.id} onChange={() => setGlobalRule(r.id)} />
                  <span><strong>{r.label}</strong><small>{r.blurb}</small></span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor="slide-rule">Layout rule for slide {slideIndex + 1} only</label>
            <select
              id="slide-rule"
              value={overrides[slide.id] ?? ''}
              onChange={(e) => setOverrides((prev) => ({ ...prev, [slide.id]: (e.target.value || undefined) as LayoutRule | undefined }))}
            >
              <option value="">Use deck rule ({LAYOUT_RULES.find((r) => r.id === globalRule)?.label})</option>
              {LAYOUT_RULES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </div>

          <label className="switch-row">
            <input type="checkbox" checked={showSafe} onChange={(e) => setShowSafe(e.target.checked)} />
            <span>Show safe-zone guides<small>Space platforms reserve for their own UI, widest on 9:16.</small></span>
          </label>

          <div className={`report report-${report.level}`} role="status">
            <strong>{report.level === 'ok' ? '✓ Fits' : report.level === 'tight' ? '△ Tight fit' : '⚠ Overflow warning'}</strong>
            <p>{report.message}</p>
            <div className="meter" aria-hidden="true"><span style={{ width: `${Math.min(report.loadPercent, 100)}%` }} /></div>
            <small>Heuristic estimate from copy length vs. a per-format budget — not a real text measurement.</small>
          </div>
        </section>

        <section className="panel stage" aria-labelledby="stage-heading">
          <div className="stage-head">
            <h2 id="stage-heading">2 · Preview</h2>
            <p>{DECK_TITLE}</p>
          </div>

          <div className="slide-picker" role="group" aria-label="Choose a mock slide">
            {SLIDES.map((s, i) => {
              const r = assessOverflow(s, formatId, resolveRule(s.id, globalRule, overrides));
              return (
                <button key={s.id} type="button" aria-pressed={s.id === slideId} onClick={() => setSlideId(s.id)}>
                  <span className="thumb" style={{ '--hue': s.hue } as React.CSSProperties} aria-hidden="true">{i + 1}</span>
                  <span>{s.title}</span>
                  {r.level !== 'ok' && <em className={`dot dot-${r.level}`} aria-label={`${r.level} in ${formatId}`}>!</em>}
                </button>
              );
            })}
          </div>

          {view === 'single' && (
            <div className="stage-single"><SlideCanvas slide={slide} formatId={formatId} rule={activeRule} showSafe={showSafe} /></div>
          )}
          {view === 'compare' && (
            <div className="stage-compare">
              <div><h3 className="stage-label">Before — original</h3><SlideCanvas slide={slide} formatId="16:9" rule="stack" showSafe={showSafe} /></div>
              <div className="arrow" aria-hidden="true">→</div>
              <div><h3 className="stage-label">After — reflowed</h3><SlideCanvas slide={slide} formatId={formatId} rule={activeRule} showSafe={showSafe} /></div>
            </div>
          )}
          {view === 'grid' && (
            <div className="stage-grid">
              {FORMATS.map((f) => (
                <SlideCanvas key={f.id} slide={slide} formatId={f.id} rule={f.id === '16:9' ? 'stack' : activeRule} showSafe={showSafe} compact />
              ))}
            </div>
          )}
          <p className="notes-preview"><strong>Speaker notes (mock):</strong> {slide.speakerNotes}</p>
        </section>

        <section className="panel export" aria-labelledby="export-heading">
          <h2 id="export-heading">3 · Bulk export queue</h2>
          <p className="simulated">
            Simulated export: no PDFs are rendered here. Generating the queue produces a manifest
            describing exactly what a real exporter would create — one file per slide per format.
          </p>
          <fieldset>
            <legend>Formats to export</legend>
            <div className="check-grid">
              {FORMATS.map((f) => (
                <label key={f.id}>
                  <input type="checkbox" checked={exportFormats.includes(f.id)} onChange={() => toggleExportFormat(f.id)} />
                  {f.label} <small>{f.width}×{f.height}</small>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="switch-row">
            <input type="checkbox" checked={includeNotes} onChange={(e) => { setIncludeNotes(e.target.checked); setManifestText(''); }} />
            <span>Include speaker notes<small>The thing one-at-a-time PDF export can&rsquo;t carry today.</small></span>
          </label>

          <p className="queue-summary" role="status">
            Queue: <strong>{manifest.itemCount} file{manifest.itemCount === 1 ? '' : 's'}</strong>
            {' '}({SLIDES.length} slides × {exportFormats.length} format{exportFormats.length === 1 ? '' : 's'})
            {manifest.warnings.length > 0 && <> · <strong>{manifest.warnings.length} copy warning{manifest.warnings.length === 1 ? '' : 's'}</strong></>}
          </p>
          {manifest.warnings.length > 0 && (
            <ul className="warnings">{manifest.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          )}

          <div className="export-actions">
            <button type="button" className="primary" onClick={generate} disabled={exportFormats.length === 0}>Generate export manifest</button>
            <button type="button" onClick={download} disabled={exportFormats.length === 0}>Download JSON</button>
            <button type="button" onClick={copy} disabled={exportFormats.length === 0}>Copy manifest</button>
          </div>
          {exportFormats.length === 0 && <p className="hint">Pick at least one format to build the queue.</p>}
          {copyStatus && <p role="status">{copyStatus}</p>}
          {manifestText && (
            <div className="field">
              <label htmlFor="manifest">Export manifest (simulated)</label>
              <textarea id="manifest" readOnly rows={16} value={manifestText} />
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>
          Format Studio — an independent, unofficial concept by Danish Munawar, built with mock
          data for demonstration. Not affiliated with Pitch. No external images or fonts; all
          visuals are CSS.
        </p>
      </footer>
    </div>
  );
}

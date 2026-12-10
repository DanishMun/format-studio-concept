# Format Studio — independent concept demo

**An independent, unofficial concept by Danish Munawar. Not affiliated with, endorsed by, or
built by Pitch.** No Pitch logos, assets, or private data are used. All deck content is invented
mock data, all visuals are CSS-only, and export is simulated (no PDFs are rendered).

## The problem

Two limits documented in Pitch's own help centre:

- Slides are 1920×1080 landscape, and portrait or other aspect ratios aren't possible —
  <https://help.pitch.com/en/articles/5524801-frequently-asked-questions>
- PDF export runs one presentation at a time and can't include speaker notes or comments —
  <https://help.pitch.com/en/articles/3551638-export-a-presentation-to-pdf>

So a deck that needs to become a story, a feed post, or a square share image has to be rebuilt
elsewhere by hand, and its speaker notes get left behind.

## The feature

Format Studio is a concept for the missing **export / social-format layer** on top of an existing
deck — deliberately not a rebuild of the editor:

- A mock 6-slide 16:9 deck (invented content, CSS-only visuals) that reflows live to
  **9:16, 4:5, 1:1 and 4:3**.
- **Safe-zone guides** per format (widest top/bottom on 9:16, where platform UI sits), toggleable.
- **Per-slide layout rules** — Stack, Crop-safe, Title-first — set globally for the deck or
  overridden per slide.
- **Before/after** comparison and an **all-formats grid** view.
- **Overflow warnings** from a transparent heuristic: copy length (body + bullets + long titles)
  weighed against a per-format readable budget, adjusted by the layout rule. It flags risk; it
  does not measure rendered text.
- **Bulk export queue (simulated):** pick formats, toggle including speaker notes, and generate a
  JSON **export manifest** — one planned file per slide per format, with dimensions, layout rule,
  overflow status, notes, and copy warnings. Download it or copy it. No real PDF generation, and
  the UI says so.

Accessible and responsive: labelled controls, `aria-pressed` toggles, visible focus states,
semantic landmarks, and `prefers-reduced-motion` support. No external images or fonts.

## Run

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```

Vitest unit tests cover format specs/safe zones, per-slide rule resolution, the overflow
heuristic (including rule headroom), and manifest generation (item counts, speaker-notes toggle,
overrides, empty queue).

## Build

```bash
npm run build
```

Produces a static build in `dist/` (type-checked with `tsc` first).

## Stack

Vite + React + TypeScript + Vitest. Core logic lives in `src/logic.ts` (pure, unit-tested),
mock content in `src/data.ts`, UI in `src/App.tsx`.

# TruthCall Web Design System

- **Page Kind**: `software` (consumer security & caller-ID utility)
- **Single Source of Truth**: CSS custom properties in `apps/web/src/app/globals.css` (`:root` and `html.dark`), mirrored by `LIGHT_TOKENS` / `DARK_TOKENS` in `apps/mobile/src/theme.tsx`.

## Color Tokens

### Light (`:root` / `LIGHT_TOKENS`)
- **Accent**: `--tc-accent` `#0E7A5F` (Emerald Trust), `--tc-accent-ink` `#FCFCFD`
- **Surfaces**: `--tc-bg` / `--tc-hero-from` `#EDF7F2` (canvas), `--tc-surface` `#E5EEEA` (cards), `--tc-surface-soft` `#F7FCF9` (inputs & elevated pills)
- **Ink**: `--tc-ink` `#000000` (primary), `--tc-ink-2` `#383838` (secondary), `--tc-ink-muted` `#515151` (muted)
- **Hairlines**: `--tc-border` `#CFD8D3`
- **Semantic**: `--tc-safe` `#0E7A5F`, `--tc-spam` `#C8303A`

### Dark (`html.dark` / `DARK_TOKENS`)
- **Accent**: `--tc-accent` `#C8303A` (Crimson Alert), `--tc-accent-ink` `#FCFCFD`
- **Surfaces**: `--tc-bg` / `--tc-hero-from` `#0A0A0C` (canvas), `--tc-surface` `#121315` (cards), `--tc-surface-soft` `#16161A` (inputs & elevated pills)
- **Ink**: `--tc-ink` `#FAF8F9` (primary), `--tc-ink-2` `#E5E5E4` (secondary), `--tc-ink-muted` `#D6D6D5` (muted)
- **Hairlines**: `--tc-border` `#222325`
- **Semantic**: `--tc-safe` `#22C55E`, `--tc-spam` `#C8303A`

## Shape & Elevation
- **Cards**: `.tc-card` uses `16px` border-radius (`cardRadius: 16`), `1px solid var(--tc-border)`, and dark-mode shadow `0 12px 32px rgba(0, 0, 0, 0.45)`.
- **Controls**: Pill CTAs and theme/account chips use `rounded-full` (`controlRadius: 9999`).

## Typography
- **Font Family**: `Host Grotesk` (`--font-host-grotesk` via `next/font/google`) with `-apple-system, BlinkMacSystemFont, sans-serif` fallback.
- **Numeric Alignment**: `.tabular-nums` (`font-variant-numeric: tabular-nums`) for E.164 phone numbers and spam scores.

## Motion Primitives
- **CSS Primitives (`apps/web/src/app/globals.css`)**:
  - `.tc-card-interactive`: subtle `-2px` hover lift (`160ms ease`)
  - `.tc-btn`: `scale(0.98)` active press
  - `.tc-skeleton`: `tc-shimmer` loading gradient (`1.4s ease-in-out infinite`)
  - `.tc-reveal`: `tc-content-handoff` blur/translate reveal (`280ms cubic-bezier(0.22, 1, 0.36, 1)`)
  - `.tc-origin-menu`: top-right `tc-origin-pop` dropdown transition (`200ms`)
  - `.tc-pill-glide`: segmented pill transform/width transition (`340ms` / `260ms`)
  - `.tc-page-enter`: subtle `6px` vertical fade-in (`260ms`), with all animations/transitions disabled under `prefers-reduced-motion: reduce`
- **Component Primitives (`apps/web/src/components/MotionPrimitives.tsx`)**:
  - `MagneticButton`: cursor-tracking button tilt
  - `HoldToConfirmButton`: press-and-hold destructive action guard
  - `ProgressButton`: inline indeterminate progress bar during async submission

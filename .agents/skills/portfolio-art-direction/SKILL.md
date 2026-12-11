---
name: portfolio-art-direction
description: >-
  Project-specific art direction, PHASE PORTRAIT visual identity, GSAP motion
  discipline, WCAG 2.2 AA accessibility, and factual integrity rules for
  BEYOND THE CODE (Arif Erdem Taşgın's AI-powered portfolio).
---

# BEYOND THE CODE — Art Direction & Engineering Standards

## 1. Visual Identity: PHASE PORTRAIT

Inspired by mathematical phase portraits (`Differential_Equations_Homework_1`), tree/graph topologies (`Binary-Search-Tree-C`), and ML pipelines (`WeatherConditionsInWW2`), without turning the site into an academic math textbook.

### Palette Tokens
- **Obsidian** (`--bg-obsidian`): `#08090C` — Cinematic dark opening, Technical DNA, Selected Projects, Ask Arif AI, Contact.
- **Graphite** (`--bg-graphite`): `#151820` — Elevated dark surfaces, chat panels, code evidence blocks.
- **Off-White Paper** (`--bg-paper`): `#F0F0E8` — Contrasting editorial light chapters (The Engineer, Recruiter View, Resume).
- **Ink Dark** (`--ink-dark`): `#111318` — Primary text on `#F0F0E8`.
- **Muted Silver** (`--text-muted`): `#A6ABB8` — Secondary text on dark surfaces (WCAG AA).
- **Muted Slate** (`--text-muted-light`): `#4A4F5C` — Secondary text on `#F0F0E8` (WCAG AA).
- **Electric Periwinkle** (`--accent`): `#9299FF` — Restrained purposeful accent for active trajectory nodes, focus indicators, and key interactive states. Never flood the page with neon.

### Typography (Full Turkish Support: `ğ ş ı İ ö ü ç`)
- **Display**: `Bricolage Grotesque` (`--font-display`, `subsets: ["latin", "latin-ext"]`).
- **Body**: `IBM Plex Sans` (`--font-body`, `subsets: ["latin", "latin-ext"]`).
- **Mono**: `JetBrains Mono` (`--font-mono`, `subsets: ["latin", "latin-ext"]`) — Use ONLY for real code snippets, algorithmic complexity (`O(1)`), commit SHAs, and tabular technical metrics; NEVER for decorative eyebrow labels.

## 2. Anti-Slop Editorial Rules

- **NO** tracked-out `ALL-CAPS` eyebrow labels above every heading.
- **NO** middle-dot meta strings (`A · B · C`).
- **NO** identical rounded SaaS card grids everywhere; use asymmetric 12-column editorial grids, crisp hairline rules (`1px solid`), generous whitespace, and purposeful light/dark transitions.
- **NO** single-word italic/colored accent tricks inside display headlines.
- **NO** skill percentage bars, fake terminals, invented metrics, fake testimonials, stock portraits, or glowing particle backgrounds.
- **YES** to `text-wrap: balance` on display headings, `font-variant-numeric: tabular-nums` on dates/numbers, and `< 80ch` readable body line lengths.

## 3. Motion & GSAP Rules

- Register plugins once client-side (`ScrollTrigger`, `SplitText`, `Flip`, `DrawSVGPlugin`, `MorphSVGPlugin`, `ScrollToPlugin`).
- Always use `useGSAP()` from `@gsap/react` with a container `scope` ref and `contextSafe` for interactive callbacks.
- Always wrap responsive/accessibility animations in `gsap.matchMedia()` checking `(min-width: 1024px)`, `(max-width: 1023px)`, and `(prefers-reduced-motion: reduce)`.
- Animate ONLY compositor-friendly properties (`x`, `y`, `scale`, `rotation`, `autoAlpha`, `opacity`, SVG `stroke-dashoffset` / `drawSVG`). Never animate `width`, `height`, `top`, `left`, `margin`, or `padding`.
- On horizontal scroll galleries driven by `containerAnimation`, the parent horizontal tween MUST use `ease: "none"`.
- Never hijack scrolling. Disable pinning on mobile (`<1024px`) and under `prefers-reduced-motion: reduce`.
- Call `ScrollTrigger.refresh()` after fonts/content settle; never ship `markers: true`.

## 4. Accessibility & Truthfulness

- Target WCAG 2.2 AA: semantic HTML (`<button>`, `<a>`, `<nav>`, `<main>`), visible `:focus-visible` ring (`#9299FF`), keyboard equivalents for all pointer/hover interactions, `aria-live="polite"` on dynamic states.
- Never fabricate employment history, projects, awards, screenshots, or CV/contact details.
- Clearly distinguish **team contributions vs. individual contributions** (e.g., `GhostHunter` is a 3-person team project in `yakup-efe-akca/ghost-hunter-game`).
- Differentiate **Featured Projects** (highest technical depth) from **Additional Projects** (`All Projects`).

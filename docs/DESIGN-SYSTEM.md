# Design System — PHASE PORTRAIT

## 1. Three Evaluated Concepts & Selection Rationale

Before writing UI code, three visual concepts were evaluated against originality, recruiter usability, WCAG 2.2 AA accessibility, and Lighthouse performance:

1. **Concept A — PHASE PORTRAIT (Selected):** Editorial dark/light rhythm inspired by Arif's `Differential_Equations_Homework_1` (Lotka-Volterra closed phase trajectories), `Binary-Search-Tree-C` topology, and `WeatherConditionsInWW2` data pipelines. Features a single evolving SVG construct (*The Phase Construct*) tying chapters together without WebGL overhead.
2. **Concept B — MONOLITH ARCHIVE:** High-contrast Swiss technical monograph mostly on `#F0F0E8` paper with a fixed left index. Very readable for recruiters, but lacks the cinematic dark opening and spatial transformation requested in the brief.
3. **Concept C — KINETIC OPTICS:** Full-dark 2.5D CSS perspective planes. Strong initial spectacle, but causes eye fatigue on long technical case studies and adds unnecessary mobile rendering cost.

## 2. Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-obsidian` | `#08090C` | Cinematic opening, Technical DNA, Selected Projects, Contact |
| `--bg-graphite` | `#151820` | Elevated dark surfaces, Ask Arif AI band, code excerpt frames |
| `--bg-paper` | `#F0F0E8` | Contrasting light editorial sections (The Engineer, Recruiter View, Resume) |
| `--ink-dark` | `#111318` | High-contrast primary typography on `#F0F0E8` |
| `--text-muted` | `#A6ABB8` | Secondary text on dark backgrounds (WCAG AA compliant) |
| `--text-muted-light` | `#4A4F5C` | Secondary text on `#F0F0E8` (WCAG AA compliant) |
| `--accent` | `#9299FF` | Electric Periwinkle — active phase nodes, focus rings, key trajectories only |

## 3. Typography (Full Turkish Glyph Support)

Loaded via `next/font/google` with `subsets: ["latin", "latin-ext"]` (`ğ`, `ş`, `ı`, `İ`, `ö`, `ü`, `ç`):
- **Display (`--font-display`):** `Bricolage Grotesque` (`text-wrap: balance` on headings).
- **Body (`--font-body`):** `IBM Plex Sans` (readable `< 80ch` line lengths, `tabular-nums` for dates/metrics).
- **Mono (`--font-mono`):** `JetBrains Mono` (strictly for real code excerpts, algorithmic complexity like `O(1)`, commit counts, and byte metrics).

## 4. Anti-Slop & Accessibility Standards

- Zero skill percentage bars, fake terminal boxes, glowing particle fields, or stock portraits.
- Team contributions (`GhostHunter`) are visually and structurally separated from individual contributions.
- Minimum `24×24px` interactive hit targets (verified in Lighthouse `target-size` audit) and `2px solid #9299FF` `:focus-visible` outlines.

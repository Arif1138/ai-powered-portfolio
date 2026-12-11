# Motion System — GSAP & Scroll Choreography

## 1. Why GSAP + ScrollTrigger (and Why No Lenis)

GSAP (`v3.15.1`) with `@gsap/react` (`useGSAP`) handles timelines, `SplitText`, `DrawSVGPlugin`, `ScrollToPlugin`, and `ScrollTrigger` in one unified engine. Native browser scrolling was chosen over Lenis to guarantee zero conflict with keyboard navigation, fixed modals (`FloatingAssistantWidget`), `prefers-reduced-motion`, and mobile touch momentum.

## 2. React Lifecycle & Memory Safety

[`src/lib/motion/gsap-setup.ts`](../src/lib/motion/gsap-setup.ts) registers plugins once client-side. Inside [`HomeMotionStage.tsx`](../src/components/home/HomeMotionStage.tsx):
- All animations live inside `useGSAP(() => { const mm = gsap.matchMedia(); ... return () => mm.revert(); }, { scope: rootRef })`.
- Interactive handlers (chapter jump rail, project jump buttons, DNA topology node clicks) use `contextSafe()`.
- `document.fonts.ready.then(() => ScrollTrigger.refresh())` recalculates pin offsets once webfonts finish loading.

## 3. Scene-by-Scene Choreography

1. **Chapter 1 — Cinematic Introduction (`#chapter-intro`):**
   - On load: `SplitText` (`type: "lines"`, `mask: "lines"`, `aria: "auto"`) reveals `BEYOND THE CODE.`, while `DrawSVGPlugin` traces *The Phase Construct* orbits.
   - On desktop scroll (`>=1024px`): A `145vh` outer wrapper with CSS `position: sticky` inner frame scrubs hero copy lift/scale and counter-rotates the inner/outer SVG phase orbits (`svgOrigin: "280 280"`).
2. **Chapter 2 — The Engineer (`#chapter-engineer`):**
   - Scrubbed vertical timeline spine (`scaleY: 0 -> 1`, `transformOrigin: "top center"`) avoids layout recalculation (`height` is never animated).
3. **Chapter 3 — Technical DNA (`#chapter-dna`):**
   - Interactive SVG Phase Topology Graph smoothly moves its orbital focus indicator between nodes using `contextSafe` tweens.
4. **Chapter 4 — Selected Projects (`#projects-pin-stage`):**
   - Desktop (`>=1024px`, `!reduceMotion`) sets `data-horizontal="true"` on `[data-projects-track]`, pins `#projects-pin-stage` at `top 64px` (below sticky header), and translates cards horizontally using **`ease: "none"`** (required so `containerAnimation` inner reveals stay 1:1 with vertical scroll).
   - Jump buttons (`01`..`04`) use `ScrollToPlugin` to seek directly to each card's scroll progress so users are never trapped.
   - Mobile (`<1024px`) and `prefers-reduced-motion: reduce` skip pinning entirely and stack cards in a responsive vertical grid.

## 4. Accessibility & Performance Guardrails

- Content is **never** hidden in CSS at `opacity: 0` before JS loads; SSR HTML is immediately readable.
- Only compositor properties (`x`, `y`, `scale`, `rotation`, `autoAlpha`, SVG `stroke-dashoffset`) are animated.
- `ScrollTrigger.sort()` runs after registering pin triggers so the right-hand chapter progress rail (`refreshPriority: -1`) tracks accurate post-pin scroll offsets.

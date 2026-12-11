interface ProjectAbstractDiagramProps {
  slug: string;
  alt: string;
}

/**
 * Abstract technical schematic displayed only when a repository has no verified
 * screenshot artifact, explicitly labeled in the UI rather than faking screenshots.
 */
export function ProjectAbstractDiagram({ slug, alt }: ProjectAbstractDiagramProps) {
  if (slug === "snake-game-c") {
    return (
      <svg viewBox="0 0 420 220" role="img" aria-label={alt} className="h-full w-full" fill="none">
        <rect x="24" y="24" width="164" height="164" stroke="rgba(240,240,232,0.22)" />
        <path d="M24 65 H188 M24 106 H188 M24 147 H188 M65 24 V188 M106 24 V188 M147 24 V188" stroke="rgba(240,240,232,0.08)" />
        <rect x="65" y="65" width="41" height="41" fill="rgba(146,153,255,0.28)" stroke="#9299FF" />
        <rect x="106" y="65" width="41" height="41" fill="rgba(240,240,232,0.12)" stroke="#F0F0E8" />
        <rect x="106" y="106" width="41" height="41" fill="rgba(240,240,232,0.06)" stroke="rgba(240,240,232,0.45)" />
        <circle cx="315" cy="106" r="58" stroke="#9299FF" strokeWidth="1.5" strokeDasharray="6 4" />
        <circle cx="315" cy="106" r="24" stroke="rgba(240,240,232,0.35)" />
        <circle cx="315" cy="48" r="5" fill="#9299FF" />
        <circle cx="366" cy="134" r="5" fill="#F0F0E8" />
      </svg>
    );
  }

  if (slug === "lotka-volterra-ode") {
    return (
      <svg viewBox="0 0 420 220" role="img" aria-label={alt} className="h-full w-full" fill="none">
        <line x1="36" y1="184" x2="384" y2="184" stroke="rgba(240,240,232,0.25)" />
        <line x1="60" y1="24" x2="60" y2="196" stroke="rgba(240,240,232,0.25)" />
        <path
          d="M128 110 C124 58, 198 34, 272 52 C336 68, 356 128, 314 162 C266 196, 152 178, 128 110 Z"
          stroke="#9299FF"
          strokeWidth="1.75"
        />
        <path
          d="M148 112 C152 72, 210 56, 260 70 C310 84, 322 132, 282 152 C238 174, 158 154, 148 112 Z"
          stroke="rgba(240,240,232,0.55)"
          strokeDasharray="4 4"
        />
        <circle cx="226" cy="110" r="4" fill="#9299FF" />
      </svg>
    );
  }

  if (slug === "binary-search-tree-c") {
    return (
      <svg viewBox="0 0 420 220" role="img" aria-label={alt} className="h-full w-full" fill="none">
        <line x1="210" y1="44" x2="128" y2="104" stroke="rgba(240,240,232,0.35)" />
        <line x1="210" y1="44" x2="292" y2="104" stroke="rgba(146,153,255,0.6)" />
        <line x1="128" y1="104" x2="84" y2="168" stroke="rgba(240,240,232,0.25)" />
        <line x1="128" y1="104" x2="170" y2="168" stroke="rgba(240,240,232,0.25)" />
        <line x1="292" y1="104" x2="336" y2="168" stroke="rgba(146,153,255,0.45)" />
        <circle cx="210" cy="44" r="14" fill="#151820" stroke="#F0F0E8" />
        <circle cx="128" cy="104" r="14" fill="#151820" stroke="#F0F0E8" />
        <circle cx="292" cy="104" r="14" fill="#151820" stroke="#9299FF" />
        <circle cx="84" cy="168" r="11" fill="#151820" stroke="rgba(240,240,232,0.5)" />
        <circle cx="170" cy="168" r="11" fill="#151820" stroke="rgba(240,240,232,0.5)" />
        <circle cx="336" cy="168" r="11" fill="#151820" stroke="#9299FF" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 420 220" role="img" aria-label={alt} className="h-full w-full" fill="none">
      <line x1="48" y1="110" x2="372" y2="110" stroke="rgba(240,240,232,0.2)" />
      <rect x="44" y="84" width="68" height="52" stroke="rgba(240,240,232,0.45)" />
      <rect x="148" y="72" width="84" height="76" stroke="#9299FF" />
      <rect x="268" y="60" width="108" height="100" fill="rgba(146,153,255,0.12)" stroke="#F0F0E8" />
      <circle cx="78" cy="110" r="4" fill="#F0F0E8" />
      <circle cx="190" cy="110" r="4" fill="#9299FF" />
      <circle cx="322" cy="110" r="5" fill="#9299FF" />
    </svg>
  );
}

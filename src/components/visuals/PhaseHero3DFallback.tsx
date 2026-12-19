interface PhaseHero3DFallbackProps {
  label: string;
  caption?: string;
}

/**
 * Unboxed editorial SVG dynamical phase portrait used for SSR,
 * prefers-reduced-motion, unsupported WebGL, and context-loss fallback.
 */
export function PhaseHero3DFallback({
  label,
  caption,
}: PhaseHero3DFallbackProps) {
  return (
    <div
      data-hero-3d-mode="fallback"
      className="flex flex-col items-center justify-center gap-3"
    >
      <svg
        viewBox="0 0 360 360"
        role="img"
        aria-label={label}
        className="h-auto w-full max-w-[320px] sm:max-w-[380px] lg:max-w-[440px]"
        fill="none"
      >
        <line x1="20" y1="180" x2="340" y2="180" stroke="rgba(240,240,232,0.14)" />
        <line x1="180" y1="20" x2="180" y2="340" stroke="rgba(240,240,232,0.14)" />
        <line
          x1="56"
          y1="296"
          x2="304"
          y2="64"
          stroke="rgba(146,153,255,0.18)"
          strokeDasharray="4 6"
        />
        <path
          data-hero-phase-path="outer"
          d="M 52 194 C 42 98, 130 42, 224 56 C 306 68, 326 164, 294 236 C 260 310, 150 324, 88 270 C 64 248, 56 222, 52 194 Z"
          stroke="rgba(240,240,232,0.68)"
          strokeWidth="1.25"
        />
        <path
          data-hero-phase-path="inner"
          d="M 102 186 C 98 124, 150 86, 208 96 C 262 106, 274 162, 250 212 C 228 260, 154 270, 118 234 C 106 220, 102 204, 102 186 Z"
          stroke="#9299FF"
          strokeWidth="1.65"
        />
        <path
          data-hero-phase-path="core"
          d="M 136 184 C 134 146, 166 124, 200 130 C 232 136, 238 168, 224 196 C 210 224, 168 230, 146 210 C 139 202, 136 194, 136 184 Z"
          stroke="rgba(146,153,255,0.52)"
          strokeWidth="1.15"
        />
        <circle cx="180" cy="180" r="6" fill="#9299FF" />
        <circle cx="180" cy="180" r="16" stroke="#9299FF" strokeOpacity="0.48" />
        <circle cx="224" cy="56" r="4" fill="#F0F0E8" />
        <circle cx="294" cy="236" r="4" fill="#F0F0E8" />
        <circle cx="102" cy="186" r="4" fill="#9299FF" />
        <circle cx="250" cy="212" r="3.5" fill="#9299FF" />
      </svg>
      {caption ? (
        <p className="font-mono text-xs text-silver">{caption}</p>
      ) : null}
    </div>
  );
}

interface PhaseConstructSvgProps {
  className?: string;
  label: string;
}

/**
 * Primary signature visual ("The Phase Construct"):
 * Derived from Lotka-Volterra closed phase trajectories, binary tree node topology,
 * and coupled engineering flow lines. Pure SVG with explicit data-phase-* hooks
 * for GPU-composited GSAP DrawSVG & rotation choreography.
 */
export function PhaseConstructSvg({ className = "", label }: PhaseConstructSvgProps) {
  return (
    <svg
      viewBox="0 0 560 560"
      role="img"
      aria-label={label}
      className={className}
      fill="none"
    >
      {/* Coordinate crosshairs */}
      <g stroke="rgba(240,240,232,0.12)" strokeWidth="1">
        <line x1="40" y1="280" x2="520" y2="280" />
        <line x1="280" y1="40" x2="280" y2="520" />
        <circle cx="280" cy="280" r="210" strokeDasharray="4 6" />
        <circle cx="280" cy="280" r="138" strokeDasharray="2 8" />
      </g>

      {/* Outer Lotka-Volterra phase orbit */}
      <g data-phase-orbit="outer">
        <path
          data-phase-orbit-path="outer"
          d="M 140 295 C 122 182, 218 96, 336 112 C 446 128, 476 248, 434 344 C 392 440, 258 468, 178 408 C 148 386, 146 342, 140 295 Z"
          stroke="#F0F0E8"
          strokeOpacity="0.72"
          strokeWidth="1.5"
        />
      </g>

      {/* Inner equilibrium trajectory */}
      <g data-phase-orbit="inner">
        <path
          data-phase-orbit-path="inner"
          d="M 196 286 C 188 212, 248 158, 322 168 C 390 178, 412 246, 384 312 C 356 376, 266 392, 218 352 C 200 338, 198 312, 196 286 Z"
          stroke="#9299FF"
          strokeWidth="1.75"
        />
      </g>

      {/* Topological nodes (C, Java, Python, Algorithms, Data Structures) */}
      <g data-phase-nodes="true">
        <line
          data-phase-ray="true"
          x1="280"
          y1="280"
          x2="336"
          y2="112"
          stroke="rgba(146,153,255,0.42)"
          strokeWidth="1"
        />
        <line
          data-phase-ray="true"
          x1="280"
          y1="280"
          x2="434"
          y2="344"
          stroke="rgba(240,240,232,0.22)"
          strokeWidth="1"
        />
        <line
          data-phase-ray="true"
          x1="280"
          y1="280"
          x2="178"
          y2="408"
          stroke="rgba(240,240,232,0.22)"
          strokeWidth="1"
        />
        <line
          data-phase-ray="true"
          x1="280"
          y1="280"
          x2="140"
          y2="295"
          stroke="rgba(146,153,255,0.35)"
          strokeWidth="1"
        />

        <circle cx="280" cy="280" r="7" fill="#9299FF" />
        <circle cx="280" cy="280" r="16" stroke="#9299FF" strokeOpacity="0.45" strokeWidth="1" />

        <circle cx="336" cy="112" r="5" fill="#F0F0E8" />
        <circle cx="434" cy="344" r="5" fill="#F0F0E8" />
        <circle cx="178" cy="408" r="5" fill="#F0F0E8" />
        <circle cx="140" cy="295" r="5" fill="#9299FF" />
        <circle cx="322" cy="168" r="4" fill="#9299FF" />
      </g>
    </svg>
  );
}

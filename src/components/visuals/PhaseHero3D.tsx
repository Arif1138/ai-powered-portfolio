"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { PhaseHero3DFallback } from "@/components/visuals/PhaseHero3DFallback";

interface PhaseHero3DProps {
  label: string;
  caption: string;
  statusWebgl: string;
  statusFallback: string;
}

const LazyPhaseHero3DCanvas = dynamic(
  () => import("@/components/visuals/PhaseHero3DCanvas"),
  {
    ssr: false,
    loading: () => (
      <PhaseHero3DFallback label="Phase Construct — Dynamical System Trajectory" />
    ),
  }
);

/**
 * Loads the Three.js WebGL hero strictly on desktop (>= 1024px) when motion is allowed,
 * keeping mobile LCP/TBT fast and honoring prefers-reduced-motion with zero WebGL overhead.
 */
export function PhaseHero3D(props: PhaseHero3DProps) {
  const [enable3d, setEnable3d] = useState(false);

  useEffect(() => {
    const desktopMq = window.matchMedia("(min-width: 1024px)");
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const evaluate = () => {
      if (desktopMq.matches && !reduceMq.matches) {
        rafId = window.requestAnimationFrame(() => setEnable3d(true));
      } else {
        setEnable3d(false);
      }
    };

    evaluate();
    desktopMq.addEventListener("change", evaluate);
    reduceMq.addEventListener("change", evaluate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      desktopMq.removeEventListener("change", evaluate);
      reduceMq.removeEventListener("change", evaluate);
    };
  }, []);

  if (!enable3d) {
    return (
      <div className="flex flex-col items-center justify-center gap-2">
        <PhaseHero3DFallback label={props.label} caption={props.caption} />
        <span className="font-mono text-[11px] text-silver/80">
          {props.statusFallback}
        </span>
      </div>
    );
  }

  return <LazyPhaseHero3DCanvas {...props} />;
}

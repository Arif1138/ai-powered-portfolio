"use client";

import { useEffect, useRef } from "react";
import { MOTION_QUERIES } from "@/lib/motion/gsap-setup";

export interface PhaseFieldState {
  /** Continuous chapter index 0..6 driven directly by ScrollTrigger */
  chapterProgress: number;
  /** Light ground blend factor: 0 on dark Obsidian/Graphite, 1 on Off-White Paper */
  paperMix: number;
  /** Normalized pointer offset -1..1 */
  pointerX: number;
  pointerY: number;
}

interface PhasePortraitFieldProps {
  stateRef: React.MutableRefObject<PhaseFieldState>;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Full-viewport mathematical Canvas engine ("PHASE PORTRAIT 2.0").
 * Draws continuous dynamical trajectories driven by ScrollTrigger progress,
 * pausing automatically when off-screen, hidden, or under reduced motion.
 */
export function PhasePortraitField({ stateRef }: PhasePortraitFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceQuery = window.matchMedia(MOTION_QUERIES.reduceMotion);
    let reduced = reduceQuery.matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let timePhase = 0;
    let lastTs = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const isCompact = width < 1024;

      if (!reduced && !document.hidden && !isCompact) {
        timePhase += dt * 0.32;
      }

      const st = stateRef.current;
      const p = clamp(st.chapterProgress, 0, 6);
      const paper = clamp(st.paperMix, 0, 1);
      const px = st.pointerX * (isCompact ? 8 : 22);
      const py = st.pointerY * (isCompact ? 6 : 16);

      ctx.clearRect(0, 0, width, height);

      // Anchor center shifts gracefully by chapter so active copy remains crisp
      // Ch 0 (Hero): slightly right-of-center; Ch 1 (Engineer): subtle sweep;
      // Ch 2 (DNA): left-of-center; Ch 3 (Projects): peripheral subtle framing;
      // Ch 4 (Ask Arif): left-anchored; Ch 5 (Recruiter): ultra-quiet; Ch 6 (Contact): centered right equilibrium
      const cxAnchors = [
        width * (isCompact ? 0.5 : 0.72),
        width * (isCompact ? 0.5 : 0.34),
        width * (isCompact ? 0.5 : 0.3),
        width * 0.5,
        width * (isCompact ? 0.5 : 0.28),
        width * 0.5,
        width * (isCompact ? 0.5 : 0.74),
      ];
      const cyAnchors = [
        height * 0.52,
        height * 0.5,
        height * 0.52,
        height * 0.5,
        height * 0.54,
        height * 0.5,
        height * 0.48,
      ];

      const idxLow = Math.floor(p);
      const idxHigh = Math.min(6, idxLow + 1);
      const frac = p - idxLow;
      const cx = lerp(cxAnchors[idxLow]!, cxAnchors[idxHigh]!, frac) + px;
      const cy = lerp(cyAnchors[idxLow]!, cyAnchors[idxHigh]!, frac) + py;

      // Quiet down opacity in text-heavy Projects & Recruiter chapters
      const visibilityEnvelope =
        p > 2.6 && p < 3.6
          ? 0.32
          : p > 4.6 && p < 5.5
            ? 0.25
            : 1;

      const baseScale = Math.min(width, height) * (isCompact ? 0.34 : 0.38);

      // Adaptive palette blending between dark Obsidian/Graphite and Off-White Paper
      const rStroke = Math.round(lerp(240, 17, paper));
      const gStroke = Math.round(lerp(240, 19, paper));
      const bStroke = Math.round(lerp(232, 24, paper));
      const baseAlpha = lerp(0.18, 0.11, paper) * visibilityEnvelope;
      const accentAlpha = lerp(0.36, 0.22, paper) * visibilityEnvelope;

      // Blend parameters across scenes
      const orbitRings = isCompact ? 2 : 3;
      const steps = isCompact ? 56 : 84;
      const unfold = clamp(1 - Math.abs(p - 1), 0, 1); // peaks on Scene 2 (Engineer)
      const attractConverge = clamp(p - 5, 0, 1); // peaks on Scene 7 (Contact)

      // Subtle coordinate crosshairs passing through dynamic anchor
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${rStroke}, ${gStroke}, ${bStroke}, ${baseAlpha * 0.45})`;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();

      // Nested continuous Lotka-Volterra / trajectory curves
      for (let ring = 0; ring < orbitRings; ring++) {
        const ringFactor = 0.54 + ring * 0.28;
        const radius = baseScale * ringFactor * (1 - attractConverge * 0.25);
        const ecc = lerp(0.22, 0.42, unfold) * (1 - attractConverge * 0.55);
        const rot = timePhase * (ring % 2 === 0 ? 0.35 : -0.22) + p * 0.45 + ring * 0.4;

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          // Slight predator-prey harmonic deformation
          const rMod =
            radius *
            (1 +
              ecc * Math.cos(theta * 2 + rot) +
              0.09 * Math.sin(theta * 3 - timePhase * 0.5));
          const x =
            cx +
            rMod * Math.cos(theta) +
            unfold * Math.sin(theta) * (width * 0.14);
          const y = cy + rMod * Math.sin(theta) * (1 - unfold * 0.28);

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        if (ring === 1) {
          ctx.strokeStyle = `rgba(146, 153, 255, ${accentAlpha})`;
          ctx.lineWidth = 1.35;
        } else {
          ctx.strokeStyle = `rgba(${rStroke}, ${gStroke}, ${bStroke}, ${baseAlpha})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      // Subtle phase vector ticks (sampled sparingly for performance)
      if (!isCompact) {
        const tickCount = 12;
        ctx.strokeStyle = `rgba(146, 153, 255, ${accentAlpha * 0.72})`;
        ctx.lineWidth = 1;
        for (let k = 0; k < tickCount; k++) {
          const a = (k / tickCount) * Math.PI * 2 + timePhase * 0.2;
          const r = baseScale * 0.92;
          const tx = cx + Math.cos(a) * r;
          const ty = cy + Math.sin(a) * r * (1 - unfold * 0.25);
          const dx = -Math.sin(a) * 10;
          const dy = Math.cos(a) * 10;
          ctx.beginPath();
          ctx.moveTo(tx - dx * 0.5, ty - dy * 0.5);
          ctx.lineTo(tx + dx * 0.5, ty + dy * 0.5);
          ctx.stroke();
        }
      }

      // Orbiting tracer node along equilibrium trajectory
      const nodeAngle = timePhase * 0.95 + p * 1.1;
      const nodeR = baseScale * 0.82 * (1 - attractConverge * 0.25);
      const nx = cx + Math.cos(nodeAngle) * nodeR * (1 + 0.22 * Math.cos(nodeAngle * 2 + p * 0.45));
      const ny = cy + Math.sin(nodeAngle) * nodeR * (1 - unfold * 0.28);

      ctx.fillStyle = `rgba(146, 153, 255, ${clamp(accentAlpha * 2.1, 0.2, 0.85)})`;
      ctx.beginPath();
      ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Equilibrium center node
      ctx.strokeStyle = `rgba(146, 153, 255, ${accentAlpha})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced && !isCompact) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const startOrRenderOnce = () => {
      window.cancelAnimationFrame(rafId);
      lastTs = 0;
      const isCompact = width < 1024;
      if (reduced || isCompact) {
        drawFrame(performance.now());
      } else if (!document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else {
        startOrRenderOnce();
      }
    };

    const handleReduceChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      startOrRenderOnce();
    };

    resize();
    startOrRenderOnce();

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    reduceQuery.addEventListener("change", handleReduceChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      reduceQuery.removeEventListener("change", handleReduceChange);
    };
  }, [stateRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-phase-canvas="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}

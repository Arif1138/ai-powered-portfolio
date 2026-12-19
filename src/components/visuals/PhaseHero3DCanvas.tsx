"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { PhaseHero3DFallback } from "@/components/visuals/PhaseHero3DFallback";

interface PhaseHero3DCanvasProps {
  label: string;
  caption: string;
  statusWebgl: string;
  statusFallback: string;
}

function buildPhaseOrbitPoints(
  radius: number,
  eccentricity: number,
  tiltX: number,
  tiltZ: number,
  zWaveAmp: number,
  segments = 160
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const euler = new THREE.Euler(tiltX, 0, tiltZ);
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    // Closed harmonic approximation of Lotka-Volterra phase orbit
    const r =
      radius *
      (1 +
        eccentricity * Math.cos(theta * 2) +
        0.08 * Math.sin(theta * 3));
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta) * 0.86;
    const z = Math.sin(theta * 2) * zWaveAmp;
    points.push(new THREE.Vector3(x, y, z).applyEuler(euler));
  }
  return points;
}

function hasWebglSupport(): boolean {
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext("webgl2") ||
          testCanvas.getContext("webgl") ||
          testCanvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export default function PhaseHero3DCanvas({
  label,
  caption,
  statusWebgl,
  statusFallback,
}: PhaseHero3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceQuery.matches || !hasWebglSupport()) {
      setFallbackActive(true);
      return;
    }

    const isMobile = window.innerWidth < 1024;
    const width = Math.max(260, container.clientWidth || 380);
    const height = Math.max(260, container.clientHeight || width);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute("aria-label", label);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 7.6);

    const systemGroup = new THREE.Group();
    scene.add(systemGroup);

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    // 1. Subtle 3D coordinate axes (X, Y, Z)
    const axisLength = 2.65;
    const axisPoints = [
      new THREE.Vector3(-axisLength, 0, 0),
      new THREE.Vector3(axisLength, 0, 0),
      new THREE.Vector3(0, -axisLength * 0.85, 0),
      new THREE.Vector3(0, axisLength * 0.85, 0),
      new THREE.Vector3(0, 0, -axisLength * 0.72),
      new THREE.Vector3(0, 0, axisLength * 0.72),
    ];
    const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPoints);
    const axisMat = new THREE.LineBasicMaterial({
      color: 0xf0f0e8,
      transparent: true,
      opacity: 0.18,
    });
    geometriesToDispose.push(axisGeo);
    materialsToDispose.push(axisMat);
    systemGroup.add(new THREE.LineSegments(axisGeo, axisMat));

    // 2. Three nested closed Lotka-Volterra phase-portrait orbits
    const orbitConfigs = [
      { radius: 2.05, ecc: 0.16, tx: 0.58, tz: 0.24, zWave: 0.42, color: 0xf0f0e8, opacity: 0.45 },
      { radius: 1.56, ecc: 0.22, tx: -0.44, tz: -0.32, zWave: 0.52, color: 0x9299ff, opacity: 0.9 },
      { radius: 1.05, ecc: 0.18, tx: 0.82, tz: -0.58, zWave: 0.34, color: 0x9299ff, opacity: 0.58 },
      { radius: 2.38, ecc: 0.12, tx: -0.22, tz: 0.74, zWave: 0.3, color: 0xa6abb8, opacity: 0.28 },
    ];

    const orbitLines: THREE.Line[] = [];
    const orbitData: THREE.Vector3[][] = [];

    for (const cfg of orbitConfigs) {
      const pts = buildPhaseOrbitPoints(
        cfg.radius,
        cfg.ecc,
        cfg.tx,
        cfg.tz,
        cfg.zWave,
        isMobile ? 108 : 160
      );
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
      });
      geometriesToDispose.push(geo);
      materialsToDispose.push(mat);
      const line = new THREE.Line(geo, mat);
      systemGroup.add(line);
      orbitLines.push(line);
      orbitData.push(pts);
    }

    // 3. Equilibrium core & wireframe halo
    const coreGeo = new THREE.IcosahedronGeometry(0.18, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x9299ff,
    });
    const haloGeo = new THREE.IcosahedronGeometry(0.42, 1);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x9299ff,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    geometriesToDispose.push(coreGeo, haloGeo);
    materialsToDispose.push(coreMat, haloMat);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    systemGroup.add(coreMesh, haloMesh);

    // 4. Saddle / tracer nodes positioned on primary orbits
    const tracerGeo = new THREE.SphereGeometry(0.065, 12, 12);
    const tracerMat = new THREE.MeshBasicMaterial({ color: 0xf0f0e8 });
    const accentTracerMat = new THREE.MeshBasicMaterial({ color: 0x9299ff });
    geometriesToDispose.push(tracerGeo);
    materialsToDispose.push(tracerMat, accentTracerMat);

    const tracers: { mesh: THREE.Mesh; orbitIdx: number; offset: number; speed: number }[] = [
      { mesh: new THREE.Mesh(tracerGeo, accentTracerMat), orbitIdx: 1, offset: 0.12, speed: 0.085 },
      { mesh: new THREE.Mesh(tracerGeo, tracerMat), orbitIdx: 0, offset: 0.48, speed: -0.055 },
      { mesh: new THREE.Mesh(tracerGeo, accentTracerMat), orbitIdx: 2, offset: 0.76, speed: 0.11 },
    ];
    for (const tr of tracers) {
      systemGroup.add(tr.mesh);
    }

    // 5. Restrained phase-space particle field (<=140 desktop, <=56 mobile)
    const particleCount = isMobile ? 56 : 132;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 1.65 + (i % 5) * 0.24;
      pPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      pPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.85;
      pPositions[i * 3 + 2] = radius * Math.cos(phi) * 0.72;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x9299ff,
      size: isMobile ? 0.045 : 0.036,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    geometriesToDispose.push(particleGeo);
    materialsToDispose.push(particleMat);
    const particles = new THREE.Points(particleGeo, particleMat);
    systemGroup.add(particles);

    // Runtime state (no React re-renders)
    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let scrollFactor = 0;
    let isVisible = true;
    let rafId = 0;
    let elapsed = 0;
    let lastTs = 0;
    let disposed = false;

    const handlePointerMove = (e: PointerEvent) => {
      targetPointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetPointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const handleScroll = () => {
      const heroEl = container.closest("#chapter-intro");
      if (!heroEl) return;
      const rect = heroEl.getBoundingClientRect();
      const span = Math.max(1, rect.height);
      scrollFactor = Math.max(0, Math.min(1, -rect.top / span));
    };

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(260, container.clientWidth || 380);
      const h = Math.max(260, container.clientHeight || w);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      window.cancelAnimationFrame(rafId);
      setFallbackActive(true);
    };

    const handleReduceChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        window.cancelAnimationFrame(rafId);
        setFallbackActive(true);
      }
    };

    const animate = (ts: number) => {
      if (disposed || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;

      pointerX += (targetPointerX - pointerX) * 0.06;
      pointerY += (targetPointerY - pointerY) * 0.06;

      // Subtle pointer + scroll-linked transformation
      systemGroup.rotation.y = elapsed * 0.14 + pointerX * 0.34 + scrollFactor * 1.15;
      systemGroup.rotation.x = 0.28 + pointerY * 0.24 - scrollFactor * 0.42;
      systemGroup.rotation.z = Math.sin(elapsed * 0.18) * 0.08 + scrollFactor * 0.18;

      const scale = 1 - scrollFactor * 0.16;
      systemGroup.scale.setScalar(scale);

      camera.position.x = pointerX * 0.35;
      camera.position.y = 0.35 - pointerY * 0.24 + scrollFactor * 0.55;
      camera.position.z = 7.6 - scrollFactor * 1.1;
      camera.lookAt(0, 0, 0);

      haloMesh.rotation.y = -elapsed * 0.35;
      haloMesh.rotation.x = elapsed * 0.22;
      particles.rotation.y = elapsed * 0.04;

      // Counter-rotate outer ring gently for organic depth
      if (orbitLines[0]) {
        orbitLines[0].rotation.z = elapsed * 0.06;
      }

      // Advance orbital tracer nodes along verified parametric curves
      for (const tr of tracers) {
        const pts = orbitData[tr.orbitIdx];
        if (!pts || pts.length === 0) continue;
        const t = ((elapsed * tr.speed + tr.offset) % 1 + 1) % 1;
        const idx = Math.min(pts.length - 1, Math.floor(t * (pts.length - 1)));
        const pt = pts[idx];
        if (pt) {
          tr.mesh.position.copy(pt);
        }
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (disposed || rafId || !isVisible || document.hidden) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(animate);
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) {
          startLoop();
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const handleVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        startLoop();
      }
    };

    if (window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    reduceQuery.addEventListener("change", handleReduceChange);

    handleScroll();
    startLoop();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      reduceQuery.removeEventListener("change", handleReduceChange);

      for (const geo of geometriesToDispose) {
        geo.dispose();
      }
      for (const mat of materialsToDispose) {
        mat.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [label]);

  if (fallbackActive) {
    return (
      <div className="flex flex-col items-center justify-center gap-2">
        <PhaseHero3DFallback label={label} caption={caption} />
        <span className="font-mono text-[11px] text-silver/80">{statusFallback}</span>
      </div>
    );
  }

  return (
    <div
      data-hero-3d-mode="webgl"
      className="flex flex-col items-center justify-center gap-2"
    >
      <div
        ref={containerRef}
        className="h-[300px] w-full max-w-[340px] sm:h-[360px] sm:max-w-[400px] lg:h-[420px] lg:max-w-[460px]"
      />
      <p className="font-mono text-xs text-silver">{caption}</p>
      <p className="font-mono text-[11px] text-periwinkle/80">{statusWebgl}</p>
    </div>
  );
}

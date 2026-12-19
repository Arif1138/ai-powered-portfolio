"use client";

import { useRef, useState } from "react";
import {
  PhasePortraitField,
  type PhaseFieldState,
} from "@/components/visuals/PhasePortraitField";
import type { Locale } from "@/lib/i18n/config";
import {
  gsap,
  MOTION_QUERIES,
  refreshScrollTriggerAfterFonts,
  registerGsapPlugins,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from "@/lib/motion/gsap-setup";

interface ChapterMeta {
  id: string;
  label: string;
  isPaper?: boolean;
}

interface HomeMotionStageProps {
  locale: Locale;
  projectSlugs: { slug: string; title: string }[];
  children: React.ReactNode;
}

export function HomeMotionStage({
  locale,
  projectSlugs,
  children,
}: HomeMotionStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState("chapter-intro");
  const [activeProjectIdx, setActiveProjectIdx] = useState(0);

  const phaseFieldRef = useRef<PhaseFieldState>({
    chapterProgress: 0,
    paperMix: 0,
    pointerX: 0,
    pointerY: 0,
  });

  const chapters: ChapterMeta[] =
    locale === "tr"
      ? [
          { id: "chapter-intro", label: "Giriş" },
          { id: "chapter-engineer", label: "Mühendis", isPaper: true },
          { id: "chapter-dna", label: "Teknik DNA" },
          { id: "chapter-projects", label: "Projeler" },
          { id: "chapter-assistant", label: "Ask Arif AI" },
          { id: "chapter-recruiter", label: "İşe Alım", isPaper: true },
          { id: "chapter-contact", label: "İletişim" },
        ]
      : [
          { id: "chapter-intro", label: "Intro" },
          { id: "chapter-engineer", label: "Engineer", isPaper: true },
          { id: "chapter-dna", label: "DNA" },
          { id: "chapter-projects", label: "Projects" },
          { id: "chapter-assistant", label: "Ask Arif" },
          { id: "chapter-recruiter", label: "Recruiter", isPaper: true },
          { id: "chapter-contact", label: "Contact" },
        ];

  const { contextSafe } = useGSAP(
    () => {
      registerGsapPlugins();
      const root = rootRef.current;
      if (!root) return;

      // Subtle GPU-friendly pointer feedback for the morphing mathematical field
      const pxTo = gsap.quickTo(phaseFieldRef.current, "pointerX", {
        duration: 0.6,
        ease: "power3.out",
      });
      const pyTo = gsap.quickTo(phaseFieldRef.current, "pointerY", {
        duration: 0.6,
        ease: "power3.out",
      });

      const handlePointerMove = (e: PointerEvent) => {
        if (window.matchMedia(MOTION_QUERIES.reduceMotion).matches) return;
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        pxTo(nx);
        pyTo(ny);
      };

      if (window.matchMedia("(pointer: fine)").matches) {
        window.addEventListener("pointermove", handlePointerMove, { passive: true });
      }

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: MOTION_QUERIES.isDesktop,
          isMobile: MOTION_QUERIES.isMobile,
          reduceMotion: MOTION_QUERIES.reduceMotion,
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {
            isDesktop: false,
            isMobile: true,
            reduceMotion: false,
          };

          const headline = root.querySelector<HTMLElement>("#hero-headline");
          const projectsTrack = root.querySelector<HTMLElement>("[data-projects-track]");
          let splitInstance: SplitText | null = null;

          // Continuous chapter progress driver for PhasePortraitField (desktop & mobile)
          chapters.forEach((chapter, index) => {
            const el = root.querySelector(`#${chapter.id}`);
            if (!el) return;
            const targetPaper = chapter.isPaper ? 1 : 0;

            ScrollTrigger.create({
              trigger: el,
              start: "top 65%",
              end: "bottom 35%",
              onEnter: () => {
                if (reduceMotion) {
                  phaseFieldRef.current.chapterProgress = index;
                  phaseFieldRef.current.paperMix = targetPaper;
                } else {
                  gsap.to(phaseFieldRef.current, {
                    chapterProgress: index,
                    paperMix: targetPaper,
                    duration: 0.75,
                    ease: "power2.out",
                    overwrite: "auto",
                  });
                }
              },
              onEnterBack: () => {
                if (reduceMotion) {
                  phaseFieldRef.current.chapterProgress = index;
                  phaseFieldRef.current.paperMix = targetPaper;
                } else {
                  gsap.to(phaseFieldRef.current, {
                    chapterProgress: index,
                    paperMix: targetPaper,
                    duration: 0.75,
                    ease: "power2.out",
                    overwrite: "auto",
                  });
                }
              },
            });
          });

          if (!reduceMotion) {
            // Scene 1: Hero entrance (SplitText on desktop only — avoids mobile LCP forced reflow)
            if (isDesktop && headline) {
              splitInstance = SplitText.create(headline, {
                type: "lines",
                mask: "lines",
                aria: "auto",
                autoSplit: true,
                onSplit(self) {
                  return gsap.from(self.lines, {
                    yPercent: 105,
                    autoAlpha: 0,
                    stagger: 0.09,
                    duration: 0.75,
                    ease: "power3.out",
                    clearProps: "transform",
                  });
                },
              });
            }

            const heroPhasePaths = root.querySelectorAll("[data-hero-phase-path]");
            if (heroPhasePaths.length > 0) {
              gsap.fromTo(
                heroPhasePaths,
                { drawSVG: "0% 0%" },
                {
                  drawSVG: "0% 100%",
                  duration: 1.0,
                  stagger: 0.14,
                  ease: "power2.out",
                }
              );
            }

            // Scene 1: Desktop scroll-scrubbed kinetic headline shift
            const introSection = root.querySelector("#chapter-intro");
            const heroCopy = root.querySelector("[data-hero-copy]");
            const heroLineTop = root.querySelector("[data-hero-line='top']");
            const heroLineBottom = root.querySelector("[data-hero-line='bottom']");

            if (isDesktop && introSection && heroCopy) {
              const introTl = gsap.timeline({
                scrollTrigger: {
                  id: "intro-scrub",
                  trigger: introSection,
                  start: "top 64px",
                  end: "bottom bottom",
                  scrub: 0.7,
                },
              });

              introTl.to(heroCopy, { y: -28, opacity: 0.55, ease: "none" }, 0);
              if (heroLineTop && heroLineBottom) {
                introTl
                  .to(heroLineTop, { x: -24, ease: "none" }, 0)
                  .to(heroLineBottom, { x: 24, ease: "none" }, 0);
              }
            }

            // Scene 2: Engineer curved trajectory spine & 6-node progression
            const engineerSection = root.querySelector("#chapter-engineer");
            const engineerCurve = root.querySelector("[data-engineer-curve]");
            const timelineSpine = root.querySelector("[data-timeline-spine]");
            const monogram = root.querySelector("[data-engineer-monogram]");
            const timelineItems = root.querySelectorAll("[data-timeline-item]");

            if (engineerSection && engineerCurve) {
              gsap.fromTo(
                engineerCurve,
                { drawSVG: "0% 0%" },
                {
                  drawSVG: "0% 100%",
                  ease: "none",
                  scrollTrigger: {
                    trigger: engineerSection,
                    start: "top 75%",
                    end: "bottom 70%",
                    scrub: 0.65,
                  },
                }
              );
            }

            if (engineerSection && timelineSpine) {
              gsap.fromTo(
                timelineSpine,
                { scaleY: 0 },
                {
                  scaleY: 1,
                  transformOrigin: "top center",
                  ease: "none",
                  scrollTrigger: {
                    trigger: engineerSection,
                    start: "top 75%",
                    end: "bottom 65%",
                    scrub: 0.6,
                  },
                }
              );
            }

            if (engineerSection && monogram) {
              gsap.fromTo(
                monogram,
                { rotation: -6 },
                {
                  rotation: 0,
                  ease: "none",
                  scrollTrigger: {
                    trigger: engineerSection,
                    start: "top 80%",
                    end: "center center",
                    scrub: 0.6,
                  },
                }
              );
            }

            if (timelineItems.length > 0) {
              gsap.from(timelineItems, {
                y: 18,
                autoAlpha: 0,
                stagger: 0.08,
                duration: 0.5,
                ease: "power2.out",
                clearProps: "transform,opacity,visibility",
                scrollTrigger: {
                  trigger: engineerSection,
                  start: "top 78%",
                  fastScrollEnd: true,
                  once: true,
                },
              });
            }

            // Scene 3: Technical DNA reveal
            const dnaSection = root.querySelector("#chapter-dna");
            const dnaReveals = root.querySelectorAll("[data-dna-reveal]");
            if (dnaSection && dnaReveals.length > 0) {
              gsap.from(dnaReveals, {
                y: 18,
                autoAlpha: 0,
                stagger: 0.08,
                duration: 0.5,
                ease: "power2.out",
                clearProps: "transform,opacity,visibility",
                scrollTrigger: {
                  trigger: dnaSection,
                  start: "top 82%",
                  fastScrollEnd: true,
                  once: true,
                },
              });
            }

            // Scene 4: Desktop Pinned Horizontal Showcase (ease: "none" required)
            const projectsStage = root.querySelector<HTMLElement>("#projects-pin-stage");
            const progressBar = root.querySelector<HTMLElement>("[data-projects-progress]");

            if (isDesktop && projectsStage && projectsTrack) {
              projectsTrack.dataset.horizontal = "true";

              const getDistance = () =>
                Math.max(0, projectsTrack.scrollWidth - projectsStage.clientWidth + 64);

              const horizontalTween = gsap.to(projectsTrack, {
                x: () => -getDistance(),
                ease: "none",
                scrollTrigger: {
                  id: "projects-horizontal",
                  trigger: projectsStage,
                  pin: true,
                  scrub: 0.75,
                  start: "top 64px",
                  end: () => `+=${Math.max(500, getDistance())}`,
                  invalidateOnRefresh: true,
                  onUpdate: (self) => {
                    if (progressBar) {
                      gsap.set(progressBar, { scaleX: self.progress });
                    }
                    const idx = Math.min(
                      projectSlugs.length - 1,
                      Math.round(self.progress * Math.max(1, projectSlugs.length - 1))
                    );
                    setActiveProjectIdx(idx);
                  },
                },
              });

              const projectMedias = projectsTrack.querySelectorAll("[data-project-media]");
              projectMedias.forEach((media, idx) => {
                if (idx === 0) return;
                gsap.from(media, {
                  scale: 0.96,
                  opacity: 0.78,
                  ease: "none",
                  scrollTrigger: {
                    containerAnimation: horizontalTween,
                    trigger: media,
                    start: "left 92%",
                    end: "left 60%",
                    scrub: true,
                  },
                });
              });
            }

            // Scene 5: Ask Arif AI Knowledge Network & Console Choreography
            const assistantSection = root.querySelector("#chapter-assistant");
            if (assistantSection) {
              const ragOrbit = assistantSection.querySelector("[data-rag-orbit]");
              const ragEdges = assistantSection.querySelectorAll("[data-rag-edge]");
              const ragNodes = assistantSection.querySelectorAll("[data-rag-node]");
              const ragRing = assistantSection.querySelector("[data-rag-ring]");
              const ragConsole = assistantSection.querySelector("[data-rag-console]");

              if (ragOrbit) {
                gsap.fromTo(
                  ragOrbit,
                  { drawSVG: "0% 0%" },
                  {
                    drawSVG: "0% 100%",
                    duration: 0.9,
                    ease: "power2.out",
                    scrollTrigger: {
                      trigger: assistantSection,
                      start: "top 86%",
                      fastScrollEnd: true,
                      once: true,
                    },
                  }
                );
              }

              if (ragEdges.length > 0) {
                gsap.from(ragEdges, {
                  autoAlpha: 0,
                  duration: 0.55,
                  stagger: 0.05,
                  ease: "power2.out",
                  clearProps: "opacity,visibility",
                  scrollTrigger: {
                    trigger: assistantSection,
                    start: "top 86%",
                    fastScrollEnd: true,
                    once: true,
                  },
                });
              }

              if (ragNodes.length > 0) {
                gsap.from(ragNodes, {
                  scale: 0.78,
                  autoAlpha: 0,
                  transformOrigin: "center center",
                  stagger: 0.05,
                  duration: 0.45,
                  ease: "power2.out",
                  clearProps: "transform,opacity,visibility",
                  scrollTrigger: {
                    trigger: assistantSection,
                    start: "top 86%",
                    fastScrollEnd: true,
                    once: true,
                  },
                });
              }

              if (isDesktop && ragRing) {
                gsap.to(ragRing, {
                  rotation: 20,
                  svgOrigin: "210 170",
                  ease: "none",
                  scrollTrigger: {
                    trigger: assistantSection,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: 0.8,
                  },
                });
              }

              gsap.from(ragConsole ?? assistantSection, {
                y: 20,
                autoAlpha: 0,
                duration: 0.55,
                ease: "power2.out",
                clearProps: "transform,opacity,visibility",
                scrollTrigger: {
                  trigger: assistantSection,
                  start: "top 90%",
                  fastScrollEnd: true,
                  once: true,
                },
              });
            }

            // Scene 7: Contact Equilibrium Attractor Convergence
            const contactSection = root.querySelector("#chapter-contact");
            if (contactSection) {
              const contactPaths = contactSection.querySelectorAll(
                "[data-contact-equilibrium-path]"
              );
              if (contactPaths.length > 0) {
                gsap.fromTo(
                  contactPaths,
                  { drawSVG: "0% 0%" },
                  {
                    drawSVG: "0% 100%",
                    duration: 1.0,
                    stagger: 0.14,
                    ease: "power2.out",
                    scrollTrigger: {
                      trigger: contactSection,
                      start: "top 86%",
                      fastScrollEnd: true,
                      once: true,
                    },
                  }
                );
              }
            }

            // Scenes 6-7: Restrained reveals with guaranteed fast-scroll clearing
            ["#chapter-recruiter", "#chapter-contact"].forEach((selector) => {
              const section = root.querySelector(selector);
              if (!section) return;
              gsap.from(section, {
                y: 20,
                autoAlpha: 0,
                duration: 0.5,
                ease: "power2.out",
                clearProps: "transform,opacity,visibility",
                scrollTrigger: {
                  trigger: section,
                  start: "top 92%",
                  fastScrollEnd: true,
                  once: true,
                },
              });
            });
          }

          // Chapter indicator triggers registered AFTER pin triggers
          chapters.forEach((chapter, index) => {
            const el = root.querySelector(`#${chapter.id}`);
            if (!el) return;
            const isLast = index === chapters.length - 1;
            ScrollTrigger.create({
              trigger: el,
              start: isLast ? "top 75%" : "top 50%",
              end: isLast ? "bottom bottom" : "bottom 50%",
              refreshPriority: -1,
              onToggle: (self) => {
                if (self.isActive) {
                  setActiveChapter(chapter.id);
                }
              },
            });
          });

          ScrollTrigger.sort();
          refreshScrollTriggerAfterFonts();

          return () => {
            if (projectsTrack) {
              delete projectsTrack.dataset.horizontal;
            }
            splitInstance?.revert();
          };
        }
      );

      return () => {
        window.removeEventListener("pointermove", handlePointerMove);
        mm.revert();
      };
    },
    { scope: rootRef }
  );

  const scrollToChapter = contextSafe((chapterId: string) => {
    const target = rootRef.current?.querySelector(`#${chapterId}`);
    if (!target) return;
    const reduceMotion = window.matchMedia(MOTION_QUERIES.reduceMotion).matches;
    if (reduceMotion) {
      target.scrollIntoView({ behavior: "auto" });
      return;
    }
    gsap.to(window, {
      scrollTo: { y: target, offsetY: 64 },
      duration: 0.75,
      ease: "power2.inOut",
    });
  });

  const jumpToProject = contextSafe((index: number, slug: string) => {
    const bounded = Math.max(0, Math.min(projectSlugs.length - 1, index));
    setActiveProjectIdx(bounded);
    const horizontalTrigger = ScrollTrigger.getById("projects-horizontal");
    const reduceMotion = window.matchMedia(MOTION_QUERIES.reduceMotion).matches;

    if (horizontalTrigger && !reduceMotion) {
      const denom = Math.max(1, projectSlugs.length - 1);
      const ratio = bounded / denom;
      const targetY =
        horizontalTrigger.start +
        (horizontalTrigger.end - horizontalTrigger.start) * ratio;
      gsap.to(window, {
        scrollTo: { y: targetY },
        duration: 0.65,
        ease: "power2.inOut",
      });
      return;
    }

    const card = rootRef.current?.querySelector(`#project-card-${slug}`);
    if (card) {
      card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  });

  return (
    <div ref={rootRef} className="relative">
      <PhasePortraitField stateRef={phaseFieldRef} />

      {/* Desktop Chapter Navigation Rail */}
      <nav
        aria-label="Chapter progress"
        data-no-print="true"
        className="fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1 xl:flex"
      >
        {chapters.map((chapter) => {
          const isActive = activeChapter === chapter.id;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => scrollToChapter(chapter.id)}
              aria-label={chapter.label}
              aria-current={isActive ? "true" : undefined}
              className="group flex min-h-6 min-w-6 items-center justify-end gap-2 rounded-sm px-2 py-1 text-xs transition-colors"
            >
              <span className="hidden rounded bg-obsidian/90 px-2 py-0.5 font-mono text-[11px] text-paper group-hover:inline group-focus-visible:inline">
                {chapter.label}
              </span>
              <span
                className={`block h-2 w-2 rounded-full border transition-all ${
                  isActive
                    ? "scale-125 border-periwinkle bg-periwinkle"
                    : "border-silver/60 bg-transparent group-hover:border-periwinkle"
                }`}
              />
            </button>
          );
        })}
      </nav>

      <div
        onClick={(event) => {
          const jumpBtn = (event.target as HTMLElement).closest<HTMLButtonElement>(
            "[data-project-jump-idx]"
          );
          if (jumpBtn) {
            const idx = Number(jumpBtn.dataset.projectJumpIdx);
            const slug = jumpBtn.dataset.projectJumpSlug ?? "";
            if (!Number.isNaN(idx) && slug) {
              jumpToProject(idx, slug);
            }
            return;
          }

          const stepBtn = (event.target as HTMLElement).closest<HTMLButtonElement>(
            "[data-project-step]"
          );
          if (stepBtn) {
            const delta = stepBtn.dataset.projectStep === "prev" ? -1 : 1;
            const nextIdx = Math.max(
              0,
              Math.min(projectSlugs.length - 1, activeProjectIdx + delta)
            );
            const target = projectSlugs[nextIdx];
            if (target) {
              jumpToProject(nextIdx, target.slug);
            }
          }
        }}
        data-active-project-idx={activeProjectIdx}
      >
        {children}
      </div>
    </div>
  );
}

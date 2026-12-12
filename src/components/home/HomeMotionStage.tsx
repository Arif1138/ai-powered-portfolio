"use client";

import { useRef, useState } from "react";
import {
  gsap,
  MOTION_QUERIES,
  refreshScrollTriggerAfterFonts,
  registerGsapPlugins,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from "@/lib/motion/gsap-setup";
import type { Locale } from "@/lib/i18n/config";

interface ChapterMeta {
  id: string;
  label: string;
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

  const chapters: ChapterMeta[] =
    locale === "tr"
      ? [
          { id: "chapter-intro", label: "Giriş" },
          { id: "chapter-engineer", label: "Mühendis" },
          { id: "chapter-dna", label: "Teknik DNA" },
          { id: "chapter-projects", label: "Projeler" },
          { id: "chapter-assistant", label: "Ask Arif AI" },
          { id: "chapter-recruiter", label: "İşe Alım" },
          { id: "chapter-contact", label: "İletişim" },
        ]
      : [
          { id: "chapter-intro", label: "Intro" },
          { id: "chapter-engineer", label: "Engineer" },
          { id: "chapter-dna", label: "DNA" },
          { id: "chapter-projects", label: "Projects" },
          { id: "chapter-assistant", label: "Ask Arif" },
          { id: "chapter-recruiter", label: "Recruiter" },
          { id: "chapter-contact", label: "Contact" },
        ];

  const { contextSafe } = useGSAP(
    () => {
      registerGsapPlugins();
      const root = rootRef.current;
      if (!root) return;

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

          // Scene 1: Hero entrance (SplitText + DrawSVG)
          const headline = root.querySelector<HTMLElement>("#hero-headline");
          let splitInstance: SplitText | null = null;
          const projectsTrack = root.querySelector<HTMLElement>("[data-projects-track]");

          if (!reduceMotion) {
          if (headline) {
            splitInstance = SplitText.create(headline, {
              type: "lines",
              mask: "lines",
              aria: "auto",
              autoSplit: true,
              onSplit(self) {
                return gsap.from(self.lines, {
                  yPercent: 100,
                  autoAlpha: 0,
                  stagger: 0.08,
                  duration: 0.7,
                  ease: "power3.out",
                  clearProps: "transform",
                });
              },
            });
          }

          const orbitPaths = root.querySelectorAll("[data-phase-orbit-path]");
          if (orbitPaths.length > 0) {
            gsap.fromTo(
              orbitPaths,
              { drawSVG: "0% 0%" },
              {
                drawSVG: "0% 100%",
                duration: 1.1,
                stagger: 0.16,
                ease: "power2.out",
              }
            );
          }

          // Scene 1: Desktop scroll-scrubbed hero transformation
          const introSection = root.querySelector("#chapter-intro");
          const heroCopy = root.querySelector("[data-hero-copy]");
          const outerOrbit = root.querySelector("[data-phase-orbit='outer']");
          const innerOrbit = root.querySelector("[data-phase-orbit='inner']");
          const phaseNodes = root.querySelector("[data-phase-nodes='true']");

          if (isDesktop && introSection && heroCopy && outerOrbit && innerOrbit) {
            const introTl = gsap.timeline({
              scrollTrigger: {
                id: "intro-scrub",
                trigger: introSection,
                start: "top 64px",
                end: "bottom bottom",
                scrub: 0.8,
              },
            });

            introTl
              .to(heroCopy, { y: -36, scale: 0.96, opacity: 0.45, ease: "none" }, 0)
              .to(
                outerOrbit,
                { rotation: 46, scale: 1.07, svgOrigin: "280 280", ease: "none" },
                0
              )
              .to(
                innerOrbit,
                { rotation: -62, scale: 0.95, svgOrigin: "280 280", ease: "none" },
                0
              );

            if (phaseNodes) {
              introTl.to(
                phaseNodes,
                { rotation: 16, svgOrigin: "280 280", ease: "none" },
                0
              );
            }
          }

          // Scene 2: Engineer timeline spine & monogram
          const engineerSection = root.querySelector("#chapter-engineer");
          const timelineSpine = root.querySelector("[data-timeline-spine]");
          const monogram = root.querySelector("[data-engineer-monogram]");
          const timelineItems = root.querySelectorAll("[data-timeline-item]");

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
              { rotation: -8 },
              {
                rotation: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: engineerSection,
                  start: "top 80%",
                  end: "center center",
                  scrub: 0.7,
                },
              }
            );
          }

          if (timelineItems.length > 0) {
            gsap.from(timelineItems, {
              y: 18,
              autoAlpha: 0,
              stagger: 0.1,
              duration: 0.55,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: engineerSection,
                start: "top 70%",
                once: true,
              },
            });
          }

          // Scene 3: Technical DNA entrance
          const dnaSection = root.querySelector("#chapter-dna");
          const dnaReveals = root.querySelectorAll("[data-dna-reveal]");
          if (dnaSection && dnaReveals.length > 0) {
            gsap.from(dnaReveals, {
              y: 20,
              autoAlpha: 0,
              stagger: 0.08,
              duration: 0.55,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: dnaSection,
                start: "top 75%",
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
              Math.max(0, projectsTrack.scrollWidth - projectsStage.clientWidth + 48);

            const horizontalTween = gsap.to(projectsTrack, {
              x: () => -getDistance(),
              ease: "none",
              scrollTrigger: {
                id: "projects-horizontal",
                trigger: projectsStage,
                pin: true,
                scrub: 0.8,
                start: "top 64px",
                end: () => `+=${Math.max(400, getDistance())}`,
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
                scale: 0.95,
                opacity: 0.72,
                ease: "none",
                scrollTrigger: {
                  containerAnimation: horizontalTween,
                  trigger: media,
                  start: "left 92%",
                  end: "left 55%",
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
                scale: 0.75,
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
              y: 22,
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

          // Scenes 6-7: Restrained one-shot section entrances
          ["#chapter-recruiter", "#chapter-contact"].forEach((selector) => {
            const section = root.querySelector(selector);
            if (!section) return;
            gsap.from(section, {
              y: 22,
              autoAlpha: 0,
              duration: 0.55,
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

          // Register chapter indicators AFTER pin triggers so spacer offsets are accurate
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
    setActiveProjectIdx(index);
    const horizontalTrigger = ScrollTrigger.getById("projects-horizontal");
    const reduceMotion = window.matchMedia(MOTION_QUERIES.reduceMotion).matches;

    if (horizontalTrigger && !reduceMotion) {
      const denom = Math.max(1, projectSlugs.length - 1);
      const ratio = index / denom;
      const targetY =
        horizontalTrigger.start +
        (horizontalTrigger.end - horizontalTrigger.start) * ratio;
      gsap.to(window, {
        scrollTo: { y: targetY },
        duration: 0.75,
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

      {/* Expose jump handler via custom event on data-project-jump buttons or pass cleanly? */}
      <div
        onClick={(event) => {
          const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
            "[data-project-jump-idx]"
          );
          if (!button) return;
          const idx = Number(button.dataset.projectJumpIdx);
          const slug = button.dataset.projectJumpSlug ?? "";
          if (!Number.isNaN(idx) && slug) {
            jumpToProject(idx, slug);
          }
        }}
        data-active-project-idx={activeProjectIdx}
      >
        {children}
      </div>
    </div>
  );
}

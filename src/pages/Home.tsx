import { FooterTransition } from "../components/FooterTransition";
import { FrameworkPopup } from "../components/FrameworkPopup";
import { MemoryTitle } from "../components/MemoryTitle";
import { MemoryPalace } from "../components/MemoryPalace";
import { ProjectScreens } from "../components/ProjectScreens";
import { projectScreens } from "../content/projectScreens";
import { ghostLines } from "../bot/personality/ghostLines";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Mouse } from "lucide-react";
import { Testimonials } from "../components/Testimonials";
import { HoverReveal } from "../components/HoverReveal";
import { PlanetCanvas } from "../components/PlanetCanvas";
import { InkHero } from "../components/InkHero";
import { MediaAsset } from "../components/MediaAsset";
import type { PlanetKind } from "../intro/dither/objects";
import { Typewriter } from "../components/Typewriter";
import { FloatingHeader, ThemeToggle, useTheme } from "../components/blocks";
import { LOAD_BLUR, LOAD_DURATION, STAGGER } from "../components/PageInteractions";
import { aeSaeProject } from "../content/aeSaeProject";
import { nurseProject } from "../content/nurseProject";
import { aeSaeCaseStudyHref, caseStudyHref } from "../router";
import { lockSmoothScroll, scrollToId, unlockSmoothScroll } from "../smoothScroll";

const img = {
  banner:
    "https://res.cloudinary.com/vwlr2h8r/image/upload/v1794764621/Contemplative_Computer_Beneath_the_Sunset.png",
  avatar:
    "https://res.cloudinary.com/vwlr2h8r/image/upload/v1794764699/ChatGPT_Image_Sep_25_2026_04_58_29_PM.jpg",
};

const hoverImg = {
  "clinical": [
    {
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/v1795071588/Akyrian_Teams_Oct_2025.jpg",
      "alt": "Akyrian team"
    }
  ],
  "award": [
    {
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/v1795071584/1680068709404.jpg",
      "alt": "IIT BHU All India Design Rush"
    },
    {
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/v1795071591/Hackathon_Gathering_in_a_Tech_Conference_Room.png",
      "alt": "Hackathon gathering in a conference room"
    }
  ],
  "football": [
    {
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/v1795071598/Thoughtful_Portrait_on_Green_Turf.png",
      "alt": "Portrait on the football turf"
    },
    {
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/v1795071580/1000019069.jpg",
      "alt": "Football memories"
    },
    {
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/v1795071594/It_was_a_crazy_crazy_fun_morning_with_u_all_we_hope_u_guys_had_fun.._1.jpg",
      "alt": "A fun morning with the football group"
    }
  ],
  "learning": [
    {
      "src": "/video/self-learning.mp4",
      "alt": "A self-learning human model",
      "type": "video" as const
    }
  ]
};

/** Fill these in to activate the footer links. */


const roles = ["Product designer", "Builder", "Footballer", "Human"];

function scrollTo(e: MouseEvent, id: string) {
  e.preventDefault();
  scrollToId(id);
}

type Project = { title: string; description?: string; href?: string; id?: string; planet: PlanetKind; tags: string[] };

const projects: Project[] = [
  {
    tags: ["Clinical Trial", "Product Design", "Solo Product Designer"],
    title: nurseProject.title,
    description: nurseProject.description,
    href: caseStudyHref,
    planet: "earth",
  },
  {
    tags: ["Clinical Trial", "Product Design", "Solo Product Designer", "System Design"],
    title: aeSaeProject.title,
    description: aeSaeProject.description,
    href: aeSaeCaseStudyHref,
    planet: "moon",
  },
  {
    tags: ["Passion Project", "Vibe Coding"],
    id: "project-memory-palace",
    title: "Memory Palace",
    description: "Creating a app to help me learn and remember more concepts with the help of Spaced Repetation",
    planet: "mars",
  },
];

/**
 * Project card: text on the left, a live dithered planet on the right,
 * spilling past the card edge as in the design. Hovering speeds the planet up;
 * linked cards also show the View cursor and open their case study.
 */
function ProjectCard({ title, description, href, id, planet, tags }: Project) {
  const [palaceOpen, setPalaceOpen] = useState(false);
  const [screensOpen, setScreensOpen] = useState(false);
  const screenVideos = href ? projectScreens[href] : undefined;
  const [hover, setHover] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const menuCloseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const closePalace = () => {
    setPalaceOpen(false);
    if (!canHover()) {
      clearTimeout(menuCloseTimer.current);
      setHover(false);
      setMenuVisible(false);
    }
  };
  const className = "relative flex min-h-[244px] cursor-pointer flex-col overflow-hidden rounded-[20px] border border-card-border bg-card px-[19px] pt-[20px] pb-[18px]";
  const openCaseStudy = () => { if (title === "Memory Palace") setPalaceOpen(true); else if (href) window.location.hash = href; };
  useEffect(() => {
    if (title !== "Memory Palace") return;
    const openPending = (event?: Event) => {
      let pending = event?.type === "portfolio:open-memory-palace";
      try {
        const stored = sessionStorage.getItem("open-memory-palace") === "1";
        pending = pending || stored;
        if (stored) sessionStorage.removeItem("open-memory-palace");
      } catch {
        /* storage may be unavailable; the direct event still works */
      }
      if (!pending) return;
      if (canHover()) setHover(true);
      setPalaceOpen(true);
      requestAnimationFrame(() => document.getElementById(id ?? "project-memory-palace")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    };
    openPending();
    window.addEventListener("portfolio:open-memory-palace", openPending);
    return () => window.removeEventListener("portfolio:open-memory-palace", openPending);
  }, [id, title]);
  const activate = () => {
    // Touch taps and dialog focus restoration must not emulate a sticky hover.
    if (title === "Memory Palace" && !canHover()) return;
    clearTimeout(menuCloseTimer.current);
    setHover(true);
    setMenuVisible(true);
  };
  const deactivate = () => {
    if (screensOpen || palaceOpen || location.hash === '#framework') return;
    setHover(false);
    clearTimeout(menuCloseTimer.current);
    menuCloseTimer.current = setTimeout(() => setMenuVisible(false), title === "Memory Palace" ? 80 : 700);
  };
  useEffect(() => () => clearTimeout(menuCloseTimer.current), []);
  useEffect(() => { const sync = () => { if(location.hash === '#framework') { setPalaceOpen(false); setScreensOpen(false); } }; window.addEventListener('hashchange',sync); window.addEventListener('open-framework',sync); return () => { window.removeEventListener('hashchange',sync); window.removeEventListener('open-framework',sync); }; }, []);

  return (
    <div
      id={id}
      data-fade data-project-reveal data-clover-ledge data-hover-sound="on"
      role={title === "Memory Palace" ? "button" : "link"} tabIndex={0} aria-haspopup={title === "Memory Palace" ? "dialog" : undefined} aria-label={title === "Memory Palace" ? "Open Memory Palace concept" : `Open case study: ${title}`}
      onClick={openCaseStudy}
      onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if ((event.key === "Enter" || event.key === " ") && (href || title === "Memory Palace")) { event.preventDefault(); openCaseStudy(); } }}
      onMouseEnter={activate} onMouseLeave={deactivate}
      onFocus={activate}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) deactivate(); }}
      className={`${className} ${title === "Memory Palace" ? "memory-project-card" : ""} ${hover ? "project-focus-selected" : ""}`}
    >
      <div className="relative z-10 flex w-[68%] max-w-[520px] flex-col gap-[10px]">
        <p className={`project-card-title text-[14px] leading-[18px] text-ink transition-[font-weight] duration-200 ${hover ? "font-medium" : "font-normal"}`}>{title === "Memory Palace" ? <MemoryTitle active={hover} /> : title}</p>
        {description && <p className="max-w-[392px] text-[12px] leading-[22px] text-body">{description}</p>}
      </div>
      <div className={`relative z-10 mt-auto flex flex-wrap gap-2 pt-5 pr-24 ${title === "Memory Palace" ? "memory-tags" : ""}`}>
        {tags.map((tag) => <span key={tag} className="rounded-full border border-line px-2.5 py-1 text-[12px] leading-none text-label">{tag}</span>)}
      </div>
      <div className={`project-card-planet pointer-events-none absolute bottom-[-113px] right-[-116px] h-[309px] w-[340px] max-sm:bottom-[-83px] max-sm:right-[-85px] max-sm:h-[227px] max-sm:w-[250px] ${menuVisible ? "project-card-planet-hidden" : ""}`}>
        <PlanetCanvas planet={planet} fast={hover} />
      </div>
      {title === "Memory Palace" && <img className="memory-hover-arch pointer-events-none absolute right-0 bottom-0" src={`${import.meta.env.BASE_URL}assets/memory-palace/arch.png`} alt="" aria-hidden="true" />}
      {title === "Memory Palace" && <MemoryPalace open={palaceOpen} onClose={closePalace} />}
      {screenVideos && <ProjectScreens open={screensOpen} onClose={() => setScreensOpen(false)} videos={screenVideos} />}
      {menuVisible && <div className={`project-focus-menu absolute top-[19px] right-[19px] z-30 flex max-w-[62%] flex-col items-end gap-2 ${hover ? "" : "is-closing"}`} onClick={(event) => event.stopPropagation()}>
        {title === "Memory Palace" ? <div className="flex flex-col items-end gap-2"><button type="button" className="project-action-chip" onClick={() => setPalaceOpen(true)}>Click to view concept</button><p className="text-[12px] italic">App will launch soon</p></div> : <>
        <p className="text-[12px] font-medium text-label opacity-65">Show me</p>
        <div className="flex flex-col items-end gap-2">
          <button type="button" className="project-action-chip disabled:cursor-not-allowed disabled:opacity-40" disabled={!screenVideos?.length} aria-haspopup="dialog" onClick={() => setScreensOpen(true)}>Screens</button>
          <button type="button" className="project-action-chip" onClick={openCaseStudy}>Case Study</button>
          
        </div>
        </>}
      </div>}
    </div>
  );
}

const navItem = "text-[14px] leading-[16.8px] text-ink transition-opacity hover:opacity-70";

export default function Home({
  animateEntrance = true,
  projectsRevealed,
  onRevealProjects,
}: {
  animateEntrance?: boolean;
  projectsRevealed: boolean;
  onRevealProjects: () => void;
}) {
  const [dark, toggleTheme] = useTheme();
  const initiallyHidden = useRef(!projectsRevealed);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const projectsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (projectsRevealed) return;
    const initialY = window.scrollY;
    const reveal = () => {
      setShowScrollHint(false);
      onRevealProjects();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - initialY) > 2) reveal();
    };
    const showHint = () => setShowScrollHint(true);
    if (document.querySelector<HTMLElement>("[data-hero-entrance]")?.dataset.entranceComplete === "true") showHint();
    window.addEventListener("home:entrance-complete", showHint);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("home:entrance-complete", showHint);
      window.removeEventListener("scroll", onScroll);
    };
  }, [projectsRevealed, onRevealProjects]);

  useLayoutEffect(() => {
    if (!projectsRevealed || !initiallyHidden.current) return;
    const section = projectsRef.current;
    if (!section) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const blocks = Array.from(section.querySelectorAll<HTMLElement>("[data-project-reveal]"));
    const animations = blocks.map((block, index) =>
      block.animate(
        reduced
          ? [{ opacity: 0.08 }, { opacity: 1 }]
          : [
              { opacity: 0.08, filter: `blur(${LOAD_BLUR}px)` },
              { opacity: 1, filter: "blur(0px)" },
            ],
        {
          duration: reduced ? 220 : LOAD_DURATION * 1000,
          delay: reduced ? 0 : index * STAGGER * 1000,
          easing: reduced ? "ease-out" : "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "backwards",
        },
      ),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [projectsRevealed]);
  const blurClass = "home-surround";
  return (
    <FooterTransition><div id="home-top" className="relative isolate min-h-screen overflow-x-clip font-sans text-body">
      <FrameworkPopup />
      {/* Floating nav */}
      <FloatingHeader className={blurClass} label="Main" themeToggle={<ThemeToggle dark={dark} onToggle={toggleTheme} />}>
        <a data-hover-sound="on" href="#/" onClick={(e) => scrollTo(e, "home-top")} className={navItem}>
          Home
        </a>
        <a data-hover-sound="on" href="#/" onClick={(e) => scrollTo(e, "playground")} className={`${navItem} group relative`}>
          Playground<span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-card px-2 py-1 text-[11px] text-label opacity-0 transition-opacity group-hover:opacity-100">Coming soon</span>
        </a>
        <a data-hover-sound="on" href="#/" onClick={(e) => scrollTo(e, "about")} className={`${navItem} group relative`}>
          About<span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-card px-2 py-1 text-[11px] text-label opacity-0 transition-opacity group-hover:opacity-100">Coming soon</span>
        </a>
      </FloatingHeader>

      <main className="relative z-10 mx-auto flex w-full flex-col gap-10 px-5 pt-[130px] md:w-[60%] md:px-0">
        <div data-hero-entrance className="flex flex-col gap-10">
        {/* Banner */}
        <div data-fade className={`${blurClass} flex h-[120px] items-center overflow-hidden rounded-[12px] bg-box sm:h-[190px]`}>
          <InkHero src={img.banner} alt="A person at a desk with a computer in a grassy landscape at sunset" />
        </div>

        {/* Intro */}
        <section data-clover-ledge id="about" className={`${blurClass} flex scroll-mt-[216px] flex-col gap-[30px]`}>
          <div data-fade className="flex items-center gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h1 className="text-[18px] leading-[21.6px] text-ink">Lavankit Dariwal</h1>
              <Typewriter words={roles} className="h-[18px] text-[14px] leading-[16.8px] text-body" />
            </div>
            <div className="relative size-[46px] shrink-0 overflow-hidden rounded-full">
              <MediaAsset
                type="image"
                src={img.avatar}
                alt="Lavankit Dariwal"
                className="size-full"
                mediaClassName="size-full object-cover"
                loading="lazy"
              />
              <span className="pointer-events-none absolute inset-0 rounded-full border border-line" />
            </div>
          </div>

          <div className="text-[14px] leading-[23.8px] text-body">
            <p data-fade className="tracking-[0.14px]">
              {`I am a designer who wants to know how things work. I currently work in the `}
              <HoverReveal images={hoverImg.clinical} caption="team">
                clinical trial industry
              </HoverReveal>
              {`, and I won the `}
              <HoverReveal images={hoverImg.award}>
                IIT BHU All India Design Rush
              </HoverReveal>
              {` along the way. I love the technical side of things. Lately, that means LLMs, how they are built, and where AI is heading next. Psychology pulls me in just as much. `}
            </p>
            <p data-fade className="mt-6 tracking-[0.14px]">
              {`I keep learning all of this so I can call myself `}
              <HoverReveal images={hoverImg.learning} scale={0.75}>
                a self-learning human model
              </HoverReveal>
              {` and my syllabus is whatever I get curious about.`}
            </p>
            <p data-fade className="mt-6">
              {`Outside of work, a free evening usually ends up on a `}
              <HoverReveal images={hoverImg.football}>
                football
              </HoverReveal>
              {` ground. If I don’t have a reason to play, I will find one.`}
            </p>
          </div>
        </section>
        </div>

        {/* Projects */}
        <section
          id="projects"
          ref={projectsRef}
          aria-hidden={!projectsRevealed}
          className={`${projectsRevealed ? "projects-revealed" : "projects-locked"} flex flex-col gap-5 pt-10`}
        >
          <div data-fade data-project-reveal className={`${blurClass} flex items-start justify-between gap-6`}>
            <h2 data-ghost-tip={ghostLines.tips.projects} data-ghost-tip-id="home-projects" className="text-[15px] leading-[19.2px] text-ink">Projects</h2>
            <p
              className="text-right text-[12px] leading-[19.2px] text-label italic"
              style={{ fontFamily: "'Open Sans:Italic', 'Open Sans', sans-serif", fontVariationSettings: '"wdth" 100' }}
            >
Hover on a card to explore
            </p>
          </div>
          <div className="flex flex-col gap-5">
            {projects.map((project, index) => (
              <ProjectCard
                key={project.title}
                {...project}
              />
            ))}
          </div>
        </section>

        <Testimonials className={blurClass} visible={projectsRevealed} />


      </main>
      {!projectsRevealed && (
        <div
          aria-hidden
          className={`scroll-prompt ${showScrollHint ? "is-visible" : ""}`}
        >
          <Mouse size={17} strokeWidth={1.6} />
          <span>Scroll</span>
        </div>
      )}
    </div></FooterTransition>
  );
}

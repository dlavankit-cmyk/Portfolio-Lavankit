import { ProcessPopup } from "../components/ProcessPopup";
import { MemoryTitle } from "../components/MemoryTitle";
import { MemoryPalace } from "../components/MemoryPalace";
import { ProjectScreens } from "../components/ProjectScreens";
import { projectScreens } from "../content/projectScreens";
import { ghostLines } from "../bot/personality/ghostLines";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Mouse } from "lucide-react";
import { Testimonials } from "../components/Testimonials";
import { HoverReveal } from "../components/HoverReveal";
import { NoiseTexture } from "../components/NoiseTexture";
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
      "src": "https://res.cloudinary.com/vwlr2h8r/image/upload/f_jpg,q_auto,w_700/v1795072844/IMG_1727.heic",
      "alt": "A self-learning human model"
    }
  ]
};

/** Fill these in to activate the footer links. */
const social = { twitter: "", linkedin: "", gmail: "" };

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
  const className = "relative flex min-h-[244px] cursor-pointer flex-col overflow-hidden rounded-[20px] border border-card-border bg-card px-[19px] pt-[20px] pb-[18px]";
  const openCaseStudy = () => { if (title === "Memory Palace") setPalaceOpen(true); else if (href) window.location.hash = href; };
  const activate = () => {
    clearTimeout(menuCloseTimer.current);
    setHover(true);
    setMenuVisible(true);
  };
  const deactivate = () => {
    if (screensOpen || palaceOpen || location.hash.startsWith('#process-')) return;
    setHover(false);
    clearTimeout(menuCloseTimer.current);
    menuCloseTimer.current = setTimeout(() => setMenuVisible(false), title === "Memory Palace" ? 80 : 700);
  };
  useEffect(() => () => clearTimeout(menuCloseTimer.current), []);
  useEffect(() => { const sync = () => { if(location.hash.startsWith('#process-')) { setPalaceOpen(false); setScreensOpen(false); } }; window.addEventListener('hashchange',sync); window.addEventListener('open-process',sync); return () => { window.removeEventListener('hashchange',sync); window.removeEventListener('open-process',sync); }; }, []);
  const showProcess = (event: React.MouseEvent) => { event.stopPropagation(); const projectId = title === 'Memory Palace' ? 'memory-palace' : href?.split('/').pop() ?? id ?? 'project'; window.dispatchEvent(new CustomEvent('open-process', { detail: projectId })); };
  return (
    <div
      id={id}
      data-fade data-project-reveal data-clover-ledge
      role={title === "Memory Palace" ? "button" : "link"} tabIndex={0} aria-haspopup={title === "Memory Palace" ? "dialog" : undefined} aria-label={title === "Memory Palace" ? "Open Memory Palace concept" : `Open case study: ${title}`}
      onClick={openCaseStudy}
      onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if ((event.key === "Enter" || event.key === " ") && (href || title === "Memory Palace")) { event.preventDefault(); openCaseStudy(); } }}
      onMouseEnter={activate} onMouseLeave={deactivate}
      onFocus={activate}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) deactivate(); }}
      className={`${className} ${title === "Memory Palace" ? "memory-project-card" : ""} ${hover ? "project-focus-selected" : ""}`}
    >
      <div className="relative z-10 flex w-[68%] max-w-[520px] flex-col gap-[10px]">
        <p className="text-[17px] leading-[28px] text-ink">{title === "Memory Palace" ? <MemoryTitle active={hover} /> : title}</p>
        {description && <p className="max-w-[392px] text-[14px] leading-[22px] text-body">{description}</p>}
      </div>
      <div className={`relative z-10 mt-auto flex flex-wrap gap-2 pt-5 pr-24 ${title === "Memory Palace" ? "memory-tags" : ""}`}>
        {tags.map((tag) => <span key={tag} className="rounded-full border border-line px-2.5 py-1 text-[11px] leading-none text-label">{tag}</span>)}
      </div>
      <div className={`project-card-planet pointer-events-none absolute top-[48px] right-[-116px] h-[309px] w-[340px] max-sm:top-[35px] max-sm:right-[-85px] max-sm:h-[227px] max-sm:w-[250px] ${menuVisible ? "project-card-planet-hidden" : ""}`}>
        <PlanetCanvas planet={planet} fast={hover} />
      </div>
      {title === "Memory Palace" && <img className="memory-hover-arch pointer-events-none absolute right-0 bottom-0" src={`${import.meta.env.BASE_URL}assets/memory-palace/arch.png`} alt="" aria-hidden="true" />}
      {title === "Memory Palace" && <MemoryPalace open={palaceOpen} onClose={() => setPalaceOpen(false)} />}
      {screenVideos && <ProjectScreens open={screensOpen} onClose={() => setScreensOpen(false)} videos={screenVideos} />}
      {menuVisible && <div className={`project-focus-menu absolute top-[19px] right-[19px] z-30 flex max-w-[62%] flex-col items-end gap-2 ${hover ? "" : "is-closing"}`} onClick={(event) => event.stopPropagation()}>
        {title === "Memory Palace" ? <div className="flex flex-col items-end gap-2"><button type="button" className="project-action-chip" onClick={() => setPalaceOpen(true)}>Click to view concept</button><p className="text-[12px] italic">App will launch soon</p><button type="button" className="project-action-chip" onClick={showProcess}>See Process</button></div> : <>
        <p className="text-[12px] font-medium text-label opacity-65">Show me</p>
        <div className="flex flex-col items-end gap-2">
          <button type="button" className="project-action-chip disabled:cursor-not-allowed disabled:opacity-40" disabled={!screenVideos?.length} aria-haspopup="dialog" onClick={() => setScreensOpen(true)}>Screens</button>
          <button type="button" className="project-action-chip" onClick={openCaseStudy}>Case Study</button>
          <button type="button" className="project-action-chip" onClick={showProcess}>See Process</button>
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
    const hintTimer = window.setTimeout(() => setShowScrollHint(true), 2000);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(hintTimer);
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
  const blurClass = "";
  return (
    <div id="home-top" className="relative isolate min-h-screen overflow-x-clip font-sans text-body">
      <NoiseTexture />
      <ProcessPopup />
      {/* Floating nav */}
      <FloatingHeader className={blurClass} label="Main" themeToggle={<ThemeToggle dark={dark} onToggle={toggleTheme} />}>
        <a href="#/" onClick={(e) => scrollTo(e, "home-top")} className={navItem}>
          Home
        </a>
        <a href="#/" onClick={(e) => scrollTo(e, "playground")} className={`${navItem} group relative`}>
          Playground<span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-card px-2 py-1 text-[11px] text-label opacity-0 transition-opacity group-hover:opacity-100">Coming soon</span>
        </a>
        <a href="#/" onClick={(e) => scrollTo(e, "about")} className={`${navItem} group relative`}>
          About<span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-card px-2 py-1 text-[11px] text-label opacity-0 transition-opacity group-hover:opacity-100">Coming soon</span>
        </a>
      </FloatingHeader>

      <main className="relative z-10 mx-auto flex w-full flex-col gap-10 px-5 pt-[130px] pb-10 md:w-[60%] md:px-0">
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
              <HoverReveal images={hoverImg.learning}>
                a self-learning human model
              </HoverReveal>
              . My syllabus is whatever I get curious about.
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

        {/* Footer */}
        <footer data-fade className={`${blurClass} flex flex-col gap-5 pt-[30px]`}>
          <div className="h-px bg-line" />
          <div className="flex items-center justify-end gap-10 text-[16px] leading-[19.2px] text-ink">
            <a href={social.twitter || undefined} target="_blank" rel="noreferrer" className="text-[14px] hover:opacity-70">
              Twitter
            </a>
            <a href={social.linkedin || undefined} target="_blank" rel="noreferrer" className="text-[14px] hover:opacity-70">
              Linkdhin
            </a>
            <a href={social.gmail || undefined} target="_blank" rel="noreferrer" className="text-[14px] hover:opacity-70">
              Gmail
            </a>
          </div>
        </footer>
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
    </div>
  );
}

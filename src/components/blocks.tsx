import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, ChevronDown, Moon } from "lucide-react";
import { createPortal } from "react-dom";
import { aeSaeCaseStudyHref, caseStudyHref, homeHref } from "../router";
import { runPixelTransition } from "../themeTransition";
import { scrollToId as smoothScrollTo } from "../smoothScroll";
import { SocialIcon } from "./SocialIcon";
import { MediaAsset } from "./MediaAsset";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Placeholders ---------- */

type PlaceholderKind = "IMAGE" | "VIDEO" | "LOGO" | "ICON";

/** One simple element so it is easy to swap for real media later. */
export function Placeholder({
  label,
  hint,
  className,
  tone = "default",
}: {
  label: PlaceholderKind;
  hint?: string;
  className?: string;
  tone?: "default" | "stat";
}) {
  return (
    <div
      className={cx(
        "flex flex-col items-center justify-center gap-1.5 rounded-[14px] px-6 text-center",
        tone === "stat" ? "bg-stat-ph text-white/40" : "bg-ph text-ph-text",
        className,
      )}
    >
      <span className="text-[11px] font-semibold tracking-[0.12em]">{label}</span>
      {hint && <span className="max-w-[46ch] text-[11px] leading-snug opacity-80">{hint}</span>}
    </div>
  );
}

/* ---------- Containers ---------- */
const mediaSizes: Record<string, readonly [number, number]> = {
  "/media/Ai_alert.mp4": [2322, 1306],
  "/media/Final_Video.mp4": [2322, 1306],
  "/media/Dashboard.mp4": [2720, 1530],
  "/media/Status.mp4": [2720, 1530],
  "/media/Source_Extraction.mp4": [2720, 1530],
  "/media/Translation_Flow.mp4": [2720, 1530],
  "/media/Old_Interface_UI.mp4": [2720, 1530],
  "/media/Limelight-1792496336612.mp4": [1920, 1080],
  "/media/EDC_Sandbox_Visit_1_Interface-v1.webp": [1854, 848],
  "/media/Insight_1.png": [944, 744],
  "/media/Insight_2.png": [944, 744],
  "/media/Insight_3-v1.webp": [1982, 758],
  "/media/AE_SAE_Value_Trebd-v1.webp": [1184, 666],
  "/media/Screenshot_2026-11-16_at_11.09.23_PM.png": [1634, 512],
};

export function MediaBox({
  label = "IMAGE",
  hint,
  ratio = "aspect-[2/1]",
  className,
  video,
  image,
  alt = "",
  cropBottom = 0,
}: {
  label?: PlaceholderKind;
  hint?: string;
  ratio?: string;
  className?: string;
  /** Optional video source. When set, it autoplays muted and loops. */
  video?: string;
  /** Optional real image source. Placeholders remain unchanged when omitted. */
  image?: string;
  alt?: string;
  cropBottom?: number;
}) {
  const isVideo = label === "VIDEO" || !!video;
  const size = mediaSizes[video ?? image ?? ""];
  const dimensions = size ? { width: size[0], height: size[1] } : undefined;
  return (
    <div
      data-fade
      className={cx(
        "relative flex overflow-hidden rounded-[14px] border border-card-border bg-card",
        video || image ? "p-0" : "p-5 sm:p-10",
        !video && !image ? ratio : undefined,
        className,
      )}
    >
      {video ? (
        <MediaAsset type="video" src={video} dimensions={dimensions} alt={alt} cropBottom={cropBottom} className="w-full" mediaClassName="block h-auto w-full" />
      ) : image ? (
        <MediaAsset type="image" src={image} dimensions={dimensions} loading="lazy" alt={alt} className="w-full" mediaClassName="block h-auto w-full" />
      ) : (
        <Placeholder label={isVideo ? "VIDEO" : label} hint={hint} className="flex-1" />
      )}
      {isVideo && !video && <PauseButton />}
    </div>
  );
}

function VideoEl({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
    setPaused(v.paused);
  };
  return (
    <>
      <video
        ref={ref}
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="m-auto max-h-full max-w-full rounded-[14px]"
      />
      <PauseButton paused={paused} onToggle={toggle} />
    </>
  );
}

function PauseButton({ paused: p, onToggle }: { paused?: boolean; onToggle?: () => void }) {
  const [local, setLocal] = useState(false);
  const paused = p ?? local;
  return (
    <button
      type="button"
      aria-label={paused ? "Play video" : "Pause video"}
      onClick={() => (onToggle ? onToggle() : setLocal((v) => !v))}
      className="absolute top-3 right-3 grid size-7 place-items-center rounded-[8px] border border-card-border bg-pill/90 text-ink transition-opacity hover:opacity-75"
    >
      {paused ? (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
          <path d="M2 1.2v7.6a.5.5 0 0 0 .76.43l6.1-3.8a.5.5 0 0 0 0-.86L2.76.77A.5.5 0 0 0 2 1.2Z" />
        </svg>
      ) : (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
          <rect x="1.5" y="1" width="2.4" height="8" rx="0.7" />
          <rect x="6.1" y="1" width="2.4" height="8" rx="0.7" />
        </svg>
      )}
    </button>
  );
}

export function Caption({ children }: { children: ReactNode }) {
  return <p data-fade className="mt-3 text-center text-[12px] text-label">{children}</p>;
}

/* ---------- Text ---------- */

/** Shared by eyebrow labels and body copy so they always match; only color differs. */
export const textStyle = "text-[15px] leading-[1.45] tracking-[-0.01em]";

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p data-fade className={cx(textStyle, "text-label")}>{children}</p>;
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 data-fade className="text-[20px] leading-[1.3] font-medium text-ink">{children}</h2>;
}

export function Body({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <p data-fade style={style} className={cx(textStyle, "text-body")}>{children}</p>;
}

/** Eyebrow, 8px, heading, 8px, body. Spans the full column. */
export function TextBlock({
  eyebrow,
  ghostTip,
  heading,
  children,
}: {
  eyebrow?: ReactNode;
  ghostTip?:string;
  heading: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div data-ghost-tip={ghostTip} className="flex flex-col gap-2">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <Heading>{heading}</Heading>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

/** Block D: text section + one full-column container + caption. */
export function TextMedia({
  id,
  ghostTip,
  eyebrow,
  heading,
  body,
  media,
  caption,
}: {
  ghostTip?:string;
  id?: string
  eyebrow?: ReactNode;
  heading: ReactNode;
  body?: ReactNode;
  media: ReactNode;
  caption?: ReactNode;
}) {
  return (
    <Block id={id}>
      <TextBlock ghostTip={ghostTip} eyebrow={eyebrow} heading={heading}>
        {body && <Body>{body}</Body>}
      </TextBlock>
      <div data-fade className="mt-6">{media}</div>
      {caption && <Caption>{caption}</Caption>}
    </Block>
  );
}

/** A content block. Pass `id` when it starts a sidebar chapter. */
export function Block({
  id,
  children,
  className,
}: {
  id?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section
      id={id}
      className={cx(id ? "mt-20 scroll-mt-28 sm:mt-24" : "mt-16 sm:mt-20", className)}
    >
      {children}
    </section>
  )
}

/* ---------- Shell ---------- */

export type Chapter = { id: string; label: string };

export function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const onScroll = () => {
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // At the very bottom, the last chapter is the one being read.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids[ids.length - 1];
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);
  return active;
}

/** Scrolls to a section without touching the URL hash, which is used for routing. */
function scrollToId(e: MouseEvent, id: string) {
  e.preventDefault();
  smoothScrollTo(id);
}

export function Sidebar({ chapters, active }: { chapters: Chapter[]; active: string | null }) {
  const [visible, setVisible] = useState(false);
  const itemCount = chapters.length;
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 80);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <nav
      aria-label="Chapters"
      data-sidebar-visible={visible}
      className="fixed top-28 left-[3vw] z-30 hidden w-[15vw] flex-col gap-6 md:flex"
    >
      <a data-hover-sound="on" href={homeHref} className="sidebar-home-link text-[13px] text-label transition-colors duration-200 hover:text-ink">
        <span className="sidebar-back-arrow" aria-hidden="true"><ArrowLeft className="arrow-current" size={14} /><ArrowLeft className="arrow-next" size={14} /></span>
        Home
      </a>
      <ul aria-hidden={!visible} inert={!visible} className="flex flex-col gap-2.5">
        {chapters.map((c, index) => (
          <li key={c.id}>
            <a
              data-sidebar-item
              data-hover-sound="on"
              style={{ transitionDelay: visible ? `${(index + 1) * 45}ms` : `${(itemCount - index - 2) * 45}ms` }}
              href={`#${c.id}`}
              onClick={(e) => scrollToId(e, c.id)}
              aria-current={active === c.id ? "true" : undefined}
              className={cx(
                "inline-block text-[13px] transition-[color,translate] duration-200 hover:translate-x-1 hover:text-ink motion-reduce:transition-none motion-reduce:hover:translate-x-0",
                active === c.id ? "font-medium text-ink" : "text-label",
              )}
            >
              {c.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Floating header shared by every page, so height, position and the theme
 * control slot are always identical. Pass the page's links as children.
 */
export function FloatingHeader({
  label,
  children,
  themeToggle,
  className,
}: {
  label: string;
  children: ReactNode;
  themeToggle: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-5 pt-10", className)}>
      <nav
        data-floating-header
        aria-label={label}
        className="pointer-events-auto relative flex h-11 max-w-full items-center gap-5 rounded-full bg-pill/90 pr-1.5 pl-6 text-[14px] leading-[16.8px] backdrop-blur-[10px] sm:gap-[30px] sm:pl-8"
      >
        {children}
        <div className="flex shrink-0 items-center border-l border-line pl-3">{themeToggle}</div>
        <span className="pointer-events-none absolute inset-0 rounded-full border border-pill-border" />
      </nav>
    </div>
  );
}

export function BreadcrumbPill({
  parent,
  current,
  children,
}: {
  parent: string;
  current: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const items = [
    { label: "Nurse Workflow", href: caseStudyHref },
    { label: "AESA Prediction", href: aeSaeCaseStudyHref },
    { label: "Memory Palace", href: homeHref, memory: true },
  ].filter((item) => item.label !== current);
  const show = () => {
    clearTimeout(closeTimer.current);
    setMounted(true);
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMounted(false), 460);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        hide();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <FloatingHeader label="Breadcrumb" themeToggle={children}>
        <div className="flex min-w-0 items-center gap-2">
          <a data-hover-sound="on" href={homeHref} className="sidebar-home-link shrink-0 text-[12px] text-label transition-colors hover:text-ink">
            <span className="sidebar-back-arrow breadcrumb-back-arrow" aria-hidden="true"><ArrowLeft className="arrow-current" size={12} /><ArrowLeft className="arrow-next" size={12} /></span>
            {parent}
          </a>
          <span className="text-label">›</span>
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={open}
            aria-haspopup="menu"
            data-hover-sound="on"
            onClick={() => open ? hide() : show()}
            className="project-switcher-trigger flex min-w-0 items-center gap-1 text-[12px] text-ink"
          >
            <span className="truncate">{current}</span>
            <span className="project-switcher-arrow" data-open={open} aria-hidden="true"><ChevronDown className="arrow-current" size={12} /><ChevronDown className="arrow-next" size={12} /></span>
          </button>
        </div>
      </FloatingHeader>
      {mounted && createPortal(
        <>
          <button
            type="button"
            aria-label="Close project menu"
            aria-hidden="true"
            tabIndex={-1}
            className="project-switcher-backdrop fixed inset-0 z-[39] cursor-default border-0 bg-page/10 p-0"
            data-open={open}
            onClick={hide}
          />
          <div
            role="menu"
            aria-label="Other projects"
            data-hover-sound="on"
            data-open={open}
            className="project-switcher-panel fixed top-[92px] left-1/2 z-50 flex w-[min(360px,calc(100vw-32px))] -translate-x-1/2 flex-col gap-1 rounded-2xl border border-card-border bg-pill/95 p-3 shadow-2xl backdrop-blur-xl"
          >
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-label">Other projects</p>
            {items.map((item, index) => (
              <a
                key={item.label}
                role="menuitem"
                data-hover-sound="on"
                href={item.href}
                style={{ transitionDelay: open ? `${index * 65}ms` : "0ms" }}
                className="project-switcher-link rounded-xl px-3 py-3 text-[14px] text-ink hover:bg-box focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                onClick={(event) => {
                  hide();
                  if (item.memory) {
                    event.preventDefault();
                    try {
                      sessionStorage.setItem("open-memory-palace", "1");
                    } catch {
                      /* session storage may be unavailable */
                    }
                    window.location.hash = homeHref;
                    window.setTimeout(() => window.dispatchEvent(new Event("portfolio:open-memory-palace")), 120);
                  }
                }}
              >
                {item.label}
              </a>
            ))}
          </div>
        </>,
        document.body,
      )}
    </>
  );
}

export function RequestFullProcess() {
  const [open, setOpen] = useState(false);
  return (
    <Block>
      <div data-fade className="flex flex-col gap-5 rounded-[14px] border border-card-border bg-card p-5 sm:min-h-[104px] sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-5">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-[18px] font-semibold text-ink">Want the full process?</p>
        </div>
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 shrink-0 items-center self-start rounded-full bg-btn px-4 text-[13px] font-semibold text-btn-text transition-opacity hover:opacity-85 sm:self-center"
          >
            Request full process
          </button>
        ) : (
          <div role="group" aria-label="Choose how to request the full process" className="flex shrink-0 flex-wrap gap-2 sm:self-center">
            <a href="mailto:lavankit777@gmail.com" className="social-contact-link inline-flex h-10 items-center gap-2 rounded-full border border-card-border bg-pill px-4 text-[13px] font-medium text-ink transition-colors hover:bg-box">
              <SocialIcon network="gmail" size={17} />
              Email
            </a>
            <a href="https://www.linkedin.com/in/lavankit-dariwal-3baa39242/" target="_blank" rel="noopener noreferrer" className="social-contact-link inline-flex h-10 items-center gap-2 rounded-full border border-card-border bg-pill px-4 text-[13px] font-medium text-ink transition-colors hover:bg-box">
              <SocialIcon network="linkedin" size={17} />
              LinkedIn
            </a>
          </div>
        )}
      </div>
    </Block>
  );
}

export function SourceLink({ href }: { href: string }) {
  return (
    <a
      data-hover-sound="on"
      href={href}
      target="_blank"
      rel="noreferrer"
      className="source-link inline-flex items-center gap-1 rounded-full border border-card-border bg-pill px-3 py-1.5 text-[12px] text-ink transition-opacity hover:opacity-70"
    >
      Source
      <span className="source-arrow-window" aria-hidden="true">
        <ArrowUpRight className="source-arrow-current" size={13} />
        <ArrowUpRight className="source-arrow-next" size={13} />
      </span>
    </a>
  );
}

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const applyTheme = (next: boolean) => {
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("case-study-theme", next ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
    setDark(next);
  };

  const toggleTheme = () => {
    const next = !dark;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      applyTheme(next);
      return;
    }
    runPixelTransition(next ? "dark" : "light", () => applyTheme(next));
  };

  return [dark, toggleTheme] as const;
}

export function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      data-hover-sound="on"
      data-interaction-sound="theme"
      data-next-theme={dark ? "light" : "dark"}
      className="grid size-8 shrink-0 place-items-center rounded-full text-body transition-colors hover:bg-box hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {dark ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <Moon size={15} strokeWidth={1.8} aria-hidden />
      )}
    </button>
  );
}

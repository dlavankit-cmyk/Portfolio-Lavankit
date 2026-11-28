import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockSmoothScroll, unlockSmoothScroll } from "../smoothScroll";
import "./framework-popup.css";

// All visible copy is kept here for editing.
export const frameworkCopy = {
  eyebrow: "Framework",
  title: "I start with the problem, not the screen.",
  subline: "How I think and how I work. No fixed template. The problem decides the route.",
  steps: [
    {
      title: "Go deep on the problem",
      body: "I don't start with a direction. I learn the industry, the problem, and then the exact problem, as deep as I can go.",
    },
    {
      title: "Talk to the people living it",
      body: "When I can reach users, I go to them instead of leaning on secondary research. I listen to what they actually face and why it's a problem. Or whether we're making it up.",
      fork: "Can I reach the users?",
      branches: [
        { label: "Yes", body: "Primary research. Conversations, and listening." },
        { label: "No", body: "Secondary research, as far as it goes." },
      ],
    },
    {
      title: "Break it down",
      body: "Every single point, pulled apart until I can see the exact problem.",
    },
    {
      title: "Solve it in the right form",
      body: "I don't think in screens first. Some problems need a product. Some need a changed process. Some need both. I propose whichever actually fixes it.",
      fork: "What does it need?",
      branches: [{ body: "A digital product" }, { body: "A changed process" }, { body: "Both" }],
    },
  ],
  closing: "I'd rather fix the right problem than design the expected screen.",
  loop: "Back to any step when something doesn't add up.",
};

function Illustration({ index }: { index: number }) {
  return (
    <svg
      className="framework-art"
      viewBox="0 0 72 72"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {index === 0 && (
        <>
          <path pathLength="1" d="M25 15H47 M20 28H52 M14 41H58 M8 54H64 M36 6V58" />
          <circle
            className="framework-mint"
            cx="36"
            cy="58"
            r="3"
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
      {index === 1 && (
        <>
          <path
            pathLength="1"
            d="M8 10H37Q42 10 42 15V31Q42 36 37 36H22L14 43V36H8Q3 36 3 31V15Q3 10 8 10Z M43 31H64Q69 31 69 36V55Q69 60 64 60H59V67L51 60H43Q38 60 38 55V39"
          />
          <path pathLength="1" style={{ animationDelay: "100ms" }} d="M12 19H32" />
          <path pathLength="1" style={{ animationDelay: "200ms" }} d="M12 26H26" />
          <path pathLength="1" style={{ animationDelay: "300ms" }} d="M47 40H61" />
          <path pathLength="1" style={{ animationDelay: "400ms" }} d="M47 47H61" />
          <path pathLength="1" style={{ animationDelay: "500ms" }} d="M47 54H56" />
          <circle
            className="framework-mint"
            cx="33"
            cy="43"
            r="2.5"
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
      {index === 2 && (
        <>
          <path pathLength="1" d="M10 10H31V31H10Z M41 10H62V31H41Z M10 41H31V62H10Z" />
          <path className="framework-mint" pathLength="1" d="M41 41H62V62H41Z" />
        </>
      )}
      {index === 3 && (
        <>
          <path
            pathLength="1"
            d="M36 5V20 M12 31V20H60V31 M36 20V31 M4 35H20V55H4Z M8 51H16 M43 39A8 8 0 1 0 43 51 M43 39V46H36 M56 35H68V52H56Z"
          />
          <path className="framework-mint" pathLength="1" d="M69 52A7 7 0 1 1 58 57 M69 52V59H63" />
        </>
      )}
    </svg>
  );
}

export function FrameworkPopup() {
  const [open, setOpen] = useState(false),
    [visible, setVisible] = useState(false);
  const [reached, setReached] = useState<boolean[]>([false, false, false, false]);
  const dialog = useRef<HTMLDialogElement>(null),
    scroller = useRef<HTMLDivElement>(null),
    steps = useRef<HTMLDivElement>(null),
    thread = useRef<SVGPathElement>(null);
  const trigger = useRef<HTMLElement | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const titleId = useId(),
    maskId = useId().replace(/:/g, "");
  const [loopBounds, setLoopBounds] = useState({ top: 0, height: 0 });
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const close = () => {
    setVisible(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        setOpen(false);
        if (location.hash === "#framework")
          history.replaceState(null, "", location.pathname + location.search);
      },
      reduced() ? 0 : 300,
    );
  };
  useEffect(() => {
    const sync = () => setOpen(location.hash === "#framework");
    const launch = (e: Event) => {
      trigger.current =
        (e as CustomEvent<HTMLElement>).detail ?? (document.activeElement as HTMLElement);
      history.replaceState(null, "", "#framework");
      setOpen(true);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("open-framework", launch);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("open-framework", launch);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!,
      focus = trigger.current ?? (document.activeElement as HTMLElement);
    const card = focus?.closest("[data-project-reveal]") as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lockSmoothScroll();
    setReached(reduced() ? [true, true, true, true] : [false, false, false, false]);
    el.showModal();
    setVisible(false);
    scroller.current!.scrollTop = 0;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      el.close();
      document.body.style.overflow = overflow;
      unlockSmoothScroll();
      (focus?.isConnected ? focus : card)?.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const root = scroller.current!,
      list = steps.current!;
    const rows = Array.from(list.querySelectorAll<HTMLElement>(".framework-step"));
    const update = () => {
      const start = rows[0].offsetTop + 35,
        end = rows[3].offsetTop + 35;
      const amount = reduced()
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              (root.getBoundingClientRect().bottom -
                list.getBoundingClientRect().top -
                start -
                60) /
                Math.max(1, end - start),
            ),
          );
      thread.current?.style.setProperty("stroke-dashoffset", String(1 - amount));
      setLoopBounds({ top: rows[1].offsetTop + 35, height: rows[3].offsetTop - rows[1].offsetTop });
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const i = rows.indexOf(entry.target as HTMLElement);
            setReached((old) => (old[i] ? old : old.map((v, index) => index === i || v)));
            observer.unobserve(entry.target);
          }
        });
      },
      { root, rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    rows.forEach((row) => observer.observe(row));
    const resize = new ResizeObserver(update);
    resize.observe(list);
    root.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      resize.disconnect();
      root.removeEventListener("scroll", update);
    };
  }, [open]);
  return createPortal(
    <dialog
      ref={dialog}
      className="framework-popup"
      data-visible={visible}
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      data-lenis-prevent
    >
      <button
        type="button"
        autoFocus
        className="framework-x"
        onClick={close}
        aria-label="Close framework"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          aria-hidden="true"
        >
          <path d="M5 5L15 15M15 5L5 15" />
        </svg>
      </button>
      <div ref={scroller} className="framework-scroll">
        <header className="framework-header">
          <span>{frameworkCopy.eyebrow}</span>
          <h2 id={titleId}>{frameworkCopy.title}</h2>
          <p>{frameworkCopy.subline}</p>
        </header>
        <div ref={steps} className="framework-steps">
          <svg
            className="framework-thread"
            viewBox="0 0 2 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M1 0V100"
              stroke="var(--line)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <path
              ref={thread}
              d="M1 0V100"
              pathLength="1"
              stroke="var(--cursor-green)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="1"
              strokeDashoffset="1"
            />
          </svg>
          {frameworkCopy.steps.map((step, i) => (
            <section key={step.title} className="framework-step" data-reached={reached[i]}>
              <span className="framework-step-dot" aria-hidden="true" />
              <Illustration index={i} />
              <div className="framework-step-copy">
                <span className="framework-number">0{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                {step.branches && (
                  <div className="framework-fork">
                    <p>{step.fork}</p>
                    <div className="framework-branches">
                      {step.branches.map((branch) => (
                        <div key={branch.body}>
                          {"label" in branch && <span>{branch.label}</span>}
                          <p>{branch.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          ))}
          <aside
            className="framework-loop"
            data-reached={reached[3]}
            style={{ top: loopBounds.top, height: loopBounds.height }}
          >
            <svg viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <mask id={maskId}>
                  <path
                    className="framework-loop-reveal"
                    d="M2 99H35V1H2"
                    pathLength="1"
                    fill="none"
                    stroke="white"
                    strokeWidth="3"
                  />
                </mask>
              </defs>
              <path
                d="M2 99H35V1H2 M7 0L2 1L7 2"
                fill="none"
                stroke="var(--label)"
                strokeWidth="1"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
                mask={`url(#${maskId})`}
              />
            </svg>
            <p>{frameworkCopy.loop}</p>
          </aside>
        </div>
        <p className="framework-loop-note">{frameworkCopy.loop}</p>
        <p className="framework-closing">{frameworkCopy.closing}</p>
      </div>
    </dialog>,
    document.body,
  );
}

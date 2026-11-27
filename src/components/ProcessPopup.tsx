import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  modes,
  tools,
  beliefs,
  aiRules,
  currentlyInto,
  processProjects,
  getProcessProject,
  processVersion,
  type ModeId,
} from "../content/processData";
import { ProcessField } from "./ProcessField";
import { NoiseTexture } from "./NoiseTexture";
import { lockSmoothScroll, unlockSmoothScroll } from "../smoothScroll";
import "./process-popup.css";
const positions = [
  [22, 20],
  [69, 16],
  [85, 49],
  [65, 81],
  [23, 82],
  [10, 49],
];
const tabs = ["Process", "AI stack", "Beliefs"];
function Decode({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    let n = 0;
    setShown("·".repeat(text.length));
    const timer = setInterval(
      () => {
        n++;
        setShown(text.slice(0, n) + "·".repeat(Math.max(0, text.length - n)));
        if (n >= text.length) clearInterval(timer);
      },
      Math.max(6, 280 / text.length),
    );
    return () => clearInterval(timer);
  }, [text]);
  return (
    <span aria-label={text}>
      <span aria-hidden>{shown}</span>
    </span>
  );
}
export function ProcessPopup() {
  const [project, setProject] = useState<string | null>(null),
    [tab, setTab] = useState(0),
    [mode, setMode] = useState(0),
    [tool, setTool] = useState<number | null>(null),
    [belief, setBelief] = useState(0),
    [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    trigger = useRef<HTMLElement | null>(null),
    touch = useRef(0);
  const open = project !== null;
  const selectProject = (id: string) => {
    setProject(id);
    history.replaceState(null, "", `#process-${id}`);
  };
  const close = () => {
    setVisible(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        setProject(null);
        if (location.hash.startsWith("#process-"))
          history.replaceState(null, "", location.pathname + location.search);
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320,
    );
  };
  useEffect(() => {
    const sync = () => {
      const match = location.hash.match(/^#process-(.+)$/);
      if (match) {
        setProject(match[1]);
        setVisible(true);
      } else setProject(null);
    };
    const launch = (event: Event) => {
      trigger.current = document.activeElement as HTMLElement;
      setTab(0);
      setMode(0);
      selectProject((event as CustomEvent<string>).detail);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("open-process", launch);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("open-process", launch);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!,
      focus = trigger.current ?? (document.activeElement as HTMLElement);
    const parent = focus?.closest("[data-project-reveal]") as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lockSmoothScroll();
    el.showModal();
    setVisible(false);
    let second = 0;
    const frame = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(second);
      el.close();
      document.body.style.overflow = overflow;
      unlockSmoothScroll();
      (focus?.isConnected ? focus : parent)?.focus({ preventScroll: true });
    };
  }, [open]);
  const data = getProcessProject(project ?? "clinical-data-capture");
  const path = data.path.map((id) => positions[modes.findIndex((m) => m.id === id)]);
  const d = path.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const current = modes[mode];
  return createPortal(
    <dialog
      ref={dialog}
      className="process-popup"
      data-visible={visible}
      aria-modal="true"
      aria-label="How I work"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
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
      onKeyDown={(e) => {
        e.stopPropagation();
        if ((e.target as Element).closest('[role="tablist"]')) return;
        if (/^[1-6]$/.test(e.key)) {
          setTab(0);
          setMode(Number(e.key) - 1);
        }
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const delta = e.key === "ArrowRight" ? 1 : -1;
          if (tab === 2) setBelief((n) => (n + delta + 4) % 4);
          else setMode((n) => (n + delta + 6) % 6);
        }
      }}
      data-lenis-prevent
    >
      <NoiseTexture />
      <div className="process-content">
        <header className="process-top">
          <div
            role="tablist"
            aria-label="Process views"
            className="process-tabs"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const next = (tab + (e.key === "ArrowRight" ? 1 : 2)) % 3;
                setTab(next);
                (e.currentTarget.children[next] as HTMLElement).focus();
              }
            }}
          >
            {tabs.map((t, i) => (
              <button
                key={t}
                role="tab"
                id={`process-tab-${i}`}
                aria-selected={tab === i}
                tabIndex={tab === i ? 0 : -1}
                aria-controls="process-panel"
                onClick={() => {
                  setTab(i);
                  setTool(null);
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <button className="process-x" autoFocus onClick={close} aria-label="Close process">
            ×
          </button>
        </header>
        <div className="process-projects" aria-label="Choose a project">
          {Object.entries(processProjects).map(([id, p]) => (
            <button key={id} aria-pressed={project === id} onClick={() => selectProject(id)}>
              {p.title}
            </button>
          ))}
        </div>
        {tab === 0 && (
          <div className="process-textbook">
            <span>Discover → Define → Design → Deliver</span>
            <p>textbook version. not how it actually goes.</p>
          </div>
        )}
        <div
          className="process-layout"
          role="tabpanel"
          id="process-panel"
          aria-labelledby={`process-tab-${tab}`}
        >
          <div
            className="process-map"
            onTouchStart={(e) => {
              touch.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 45) setMode((n) => (n + (dx < 0 ? 1 : 5)) % 6);
            }}
          >
            {open && (
              <ProcessField mode={tab === 1 ? "ai" : current.id} belief={tab === 2 ? belief : -1} />
            )}
            <svg
              className="process-path"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              key={project}
            >
              {tab !== 2 && (
                <>
                  <path
                    className="process-route"
                    d={d}
                    fill="none"
                    stroke="var(--cursor-green)"
                    strokeWidth=".35"
                    pathLength="1"
                  />
                  {tool !== null &&
                    tools[tool].modes.map((id) => {
                      const p = positions[modes.findIndex((m) => m.id === id)];
                      return (
                        <path
                          key={id}
                          d={`M50 50 L${p[0]} ${p[1]}`}
                          stroke="var(--cursor-green)"
                          strokeWidth=".2"
                          opacity=".6"
                        />
                      );
                    })}
                </>
              )}
              <circle
                className="process-motion"
                opacity={tab === 2 ? 0 : 1}
                r=".8"
                fill="var(--cursor-green)"
              >
                <animateMotion dur="12s" repeatCount="indefinite" path={d} />
              </circle>
            </svg>
            {tab !== 2 && (
              <>
                {modes.map((m, i) => (
                  <button
                    key={m.id}
                    className="process-node"
                    data-selected={mode === i}
                    data-highlight={tool !== null && tools[tool].modes.includes(m.id)}
                    style={{ left: `${positions[i][0]}%`, top: `${positions[i][1]}%` }}
                    onClick={() => {
                      setMode(i);
                      setTab(0);
                    }}
                    aria-pressed={mode === i}
                  >
                    <span
                      className="process-node-disc"
                      style={{ transform: `scale(${0.65 + data.weights[m.id] / 130})` }}
                    />
                    <span>{m.label}</span>
                  </button>
                ))}
              </>
            )}
          </div>
          <div className="process-details" key={`${tab}-${project}`}>
            {tab === 0 && (
              <section key={current.id} className="process-copy">
                <span className="process-meta">MODE {mode + 1} / 6</span>
                <h2>
                  <Decode text={current.label} />
                </h2>
                <p>{current.copy}</p>
                {data.notes[current.id] && (
                  <div className="process-note">
                    <h3>On this project</h3>
                    <p>{data.notes[current.id]}</p>
                  </div>
                )}
                {current.id === "sideways" && data.borrowedFrom && (
                  <p>
                    {data.title} ← {data.borrowedFrom.from}: {data.borrowedFrom.idea}
                  </p>
                )}
              </section>
            )}
            {tab === 1 && (
              <>
                <h2>
                  <Decode text="My AI stack" />
                </h2>
                <div className="process-tools">
                  {tools.map((t, i) => (
                    <button
                      key={t.name}
                      onMouseEnter={() => setTool(i)}
                      onMouseLeave={() => setTool(null)}
                      onFocus={() => setTool(i)}
                      onBlur={() => setTool(null)}
                      onClick={() => setTool(i)}
                      aria-pressed={tool === i}
                    >
                      <strong>{t.name}</strong>
                      <span>{t.copy}</span>
                    </button>
                  ))}
                </div>
                <div className="process-rules">
                  {aiRules.map((rule) => (
                    <p key={rule}>{rule}</p>
                  ))}
                </div>
              </>
            )}
            {tab === 2 && (
              <>
                <h2>
                  <Decode text="What I believe" />
                </h2>
                {beliefs.map((b, i) => (
                  <div key={b.label} className="process-belief">
                    <button
                      aria-expanded={belief === i}
                      onMouseEnter={() => setBelief(i)}
                      onFocus={() => setBelief(i)}
                      onClick={() => setBelief(i)}
                    >
                      {b.label}
                    </button>
                    {belief === i && <p className="process-copy">{b.detail}</p>}
                  </div>
                ))}
                <div className="process-note">
                  <h3>Currently into</h3>
                  <p>{currentlyInto.join(" · ")}</p>
                </div>
              </>
            )}
          </div>
        </div>
        <footer className="process-footer">
          <span>No fixed order. The work decides.</span>
          <span>process v.{processVersion}, retrained on every project</span>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}

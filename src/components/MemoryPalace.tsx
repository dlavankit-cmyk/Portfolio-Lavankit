import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockSmoothScroll, unlockSmoothScroll } from "../smoothScroll";
import "./memory-palace.css";

// Edit the story here. Optional transparent PNGs live in public/assets/memory-palace/.
export const palaceHalls = [
  { title: "Memory Palace", sub: "A concept app for retaining what you learn.", kind: "title", assets: ["statue", "clouds"] },
  { title: "You forget most of what you learn.", sub: "Research on the forgetting curve suggests most new information fades within days. Books, courses and workshops rarely survive the week.", kind: "forget", assets: [] },
  { title: "Memory fades on a curve.", sub: "Revisit at the right moment and the curve resets higher.", kind: "review", assets: ["arch"] },
  { title: "Explain it. Don't reread it.", sub: "Rereading gives you recognition. Explaining gives you retrieval. The recall box is the most important moment in the product.", kind: "recall", assets: [] },
  { title: "Forgetting is not failure", sub: "It goes back to Hall 1. You rebuild. That's the whole game.", kind: "close", assets: ["head"], chip: "Concept · Case study coming soon" },
];
function Illustration({ name }: { name: string }) {
  const [missing, setMissing] = useState(false);
  return <div className={`palace-art palace-art-${name}`} aria-hidden="true">{missing ? <div className="palace-placeholder" /> : <img src={`${import.meta.env.BASE_URL}assets/memory-palace/${name}.png`} alt="" onError={() => setMissing(true)} draggable={false} />}</div>;
}
function Curve({ review, active }: { review: boolean; active: boolean }) {
  return <svg key={String(active)} className="palace-curve" viewBox="0 0 300 140" fill="none" aria-label={review ? "Timely reviews reset memory higher" : "Memory fades over time"} role="img">
    <path d="M10 125H290" stroke="#A88A62" strokeDasharray="3 6" opacity=".4" />
    <path className="palace-curve-line" pathLength="1" d={review ? "M10 70Q30 115 75 120L75 45Q100 90 150 96L150 22Q185 65 225 72L225 10Q255 40 290 44" : "M10 10C30 85 60 115 130 120S230 125 290 125"} stroke="#6F5532" strokeWidth="2" strokeLinecap="round" />
    <circle cx="290" cy={review ? 44 : 125} r="3" fill="#6F5532" />
  </svg>;
}
export function MemoryPalace({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [typed, setTyped] = useState(0);
  const titleId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ x: number; scroll: number; lastX: number; time: number; velocity: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const go = (index: number) => {
    const el = rail.current; if (!el) return;
    const next = Math.max(0, Math.min(4, index));
    const card = el.children[next] as HTMLElement;
    setActive(next);
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: reduced() ? "instant" : "smooth" });
  };
  const close = () => {
    if (closeTimer.current) return;
    setVisible(false);
    closeTimer.current = setTimeout(onClose, reduced() ? 0 : 350);
  };
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    const focus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; lockSmoothScroll();
    el.showModal(); setActive(0); setVisible(false);
    if (rail.current) rail.current.scrollLeft = 0;
    let second = 0;
    const frame = requestAnimationFrame(() => { second = requestAnimationFrame(() => setVisible(true)); });
    return () => {
      cancelAnimationFrame(frame); cancelAnimationFrame(second); clearTimeout(closeTimer.current); closeTimer.current = undefined;
      el.close(); setVisible(false); document.body.style.overflow = overflow; unlockSmoothScroll(); focus?.focus({ preventScroll: true });
    };
  }, [open]);
  const sample = "I remember it better when I explain it in my own words.";
  useEffect(() => {
    setTyped(0);
    if (!open || active !== 3) return;
    if (reduced()) { setTyped(sample.length); return; }
    const timer = setInterval(() => setTyped(n => { if (n >= sample.length) clearInterval(timer); return Math.min(sample.length, n + 1); }), 65);
    return () => clearInterval(timer);
  }, [open, active]);
  return createPortal(<dialog ref={dialog} className="palace-dialog" data-visible={visible} aria-modal="true" aria-label="Memory Palace — five halls" aria-labelledby={titleId}
    onCancel={e => { e.preventDefault(); close(); }} onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) close(); }}
    onKeyDown={e => { e.stopPropagation(); if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); } }} data-lenis-prevent>
    <div className="palace-shell" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <h2 id={titleId} className="palace-sr">Memory Palace</h2>
      <button autoFocus className="palace-x" onClick={close} aria-label="Close Memory Palace">×</button>
      <div ref={rail} className="palace-rail" onScroll={() => { const el = rail.current; if (!el) return; const center = el.scrollLeft + el.clientWidth / 2; let nearest = 0, distance = Infinity; Array.from(el.children).forEach((child, i) => { const c = child as HTMLElement; const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - center); if (d < distance) { nearest = i; distance = d; } }); setActive(nearest); }}
        onPointerDown={e => { if (e.pointerType !== "mouse" || (e.target as Element).closest("button")) return; const el = e.currentTarget; drag.current = { x: e.clientX, scroll: el.scrollLeft, lastX: e.clientX, time: performance.now(), velocity: 0, moved: false }; suppressClick.current = false; }}
        onPointerMove={e => { const d = drag.current; if (!d) return; const el = e.currentTarget; const delta = e.clientX - d.x; if (Math.abs(delta) > 5) { d.moved = true; el.setPointerCapture(e.pointerId); el.dataset.dragging = "true"; } if (!d.moved) return; const now = performance.now(); d.velocity = (e.clientX - d.lastX) / Math.max(1, now - d.time); d.lastX = e.clientX; d.time = now; el.scrollLeft = d.scroll - delta; el.style.setProperty("--palace-drift", `${Math.max(-12, Math.min(12, delta * .04))}px`); }}
        onPointerUp={e => { const d = drag.current; if (!d) return; const el = e.currentTarget; drag.current = null; delete el.dataset.dragging; el.style.setProperty("--palace-drift", "0px"); if (d.moved) { suppressClick.current = true; const width = (el.children[0] as HTMLElement).offsetWidth + parseFloat(getComputedStyle(el).gap); go(Math.round((el.scrollLeft - d.velocity * 130) / width)); } }}
        onPointerCancel={e => { drag.current = null; delete e.currentTarget.dataset.dragging; e.currentTarget.style.setProperty("--palace-drift", "0px"); go(active); }}>
        {palaceHalls.map((hall, i) => <article key={hall.title} className={`palace-card palace-${hall.kind}`} data-active={active === i} aria-label={`Hall ${i + 1}: ${hall.title}`} onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } if (active !== i) go(i); }}>
          <div className="palace-copy"><h3>{hall.title}</h3><p>{hall.sub}</p></div>
          {(hall.kind === "forget" || hall.kind === "review") && <Curve review={hall.kind === "review"} active={active === i} />}
          {hall.kind === "recall" && <div className="palace-recall"><span>In your own words</span><p>{typed ? sample.slice(0, typed) : " "}<b aria-hidden="true" /></p></div>}
          {hall.assets.map(name => <Illustration key={name} name={name} />)}
          {hall.chip && <div className="palace-ending"><span>{hall.chip}</span><div><button tabIndex={active === i ? 0 : -1} onClick={() => go(0)}>Back to Hall 1</button><button tabIndex={active === i ? 0 : -1} onClick={close}>Close</button></div></div>}
        </article>)}
      </div>
      <nav className="palace-nav" aria-label="Palace halls"><button onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous hall">←</button><div className="palace-progress">{palaceHalls.map((_, i) => <button key={i} aria-current={active === i ? "step" : undefined} onClick={() => go(i)}><span />Hall {i + 1}</button>)}</div><button onClick={() => go(active + 1)} disabled={active === 4} aria-label="Next hall">→</button></nav>
    </div>
  </dialog>, document.body);
}

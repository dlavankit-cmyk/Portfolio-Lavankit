import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X } from "lucide-react";
import type { ScreenVideo } from "../content/projectScreens";
import { lockSmoothScroll, unlockSmoothScroll } from "../smoothScroll";
import "./project-screens.css";

export function ProjectScreens({ open, onClose, videos }: {
  open: boolean; onClose: () => void; videos: ScreenVideo[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(0);
  const [changing, setChanging] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const heading = useId();
  const selectId = useId();
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!open || !videos.length) return;
    const el = dialog.current!;
    const returnFocus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lockSmoothScroll();
    setSelected(0); setPlaying(0); setFailed(false); setChanging(false); setMounted(true);
    el.showModal();
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setVisible(true)); });
    return () => {
      cancelAnimationFrame(first); cancelAnimationFrame(second);
      player.current?.pause();
      el.close();
      document.body.style.overflow = overflow;
      unlockSmoothScroll();
      returnFocus?.focus({ preventScroll: true });
    };
  }, [open, videos]);

  useEffect(() => {
    if (open) return;
    setVisible(false); setMounted(false);
  }, [open]);

  useEffect(() => {
    if (selected === playing) { setChanging(false); return; }
    setChanging(true);
    player.current?.pause();
    const timer = setTimeout(() => { setFailed(false); setPlaying(selected); setChanging(false); }, reduceMotion() ? 0 : 200);
    return () => clearTimeout(timer);
  }, [selected, playing]);

  const closing = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => { if (open) closing.current = false; }, [open]);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    player.current?.pause(); setVisible(false);
    closeTimer.current = setTimeout(onClose, reduceMotion() ? 0 : 340);
  };
  const current = videos[playing];
  return createPortal(
    <dialog ref={dialog} aria-labelledby={heading} className="screens-dialog" data-visible={visible}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } }}
      onKeyDown={(e) => e.stopPropagation()} data-lenis-prevent>
      <div className="screens-panel">
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <h2 id={heading} className="text-[18px] font-medium text-ink">UI screens</h2>
          <button type="button" autoFocus onClick={close} aria-label="Close UI screens" className="grid size-9 place-items-center rounded-full text-label hover:bg-box hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"><X size={20} /></button>
        </header>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-7">
          <label htmlFor={selectId} className="text-[14px] text-label">Choose a video</label>
          <div className="relative min-w-0 flex-1 sm:max-w-xl">
            <select id={selectId} value={selected} onChange={(e) => setSelected(Number(e.target.value))} className="w-full appearance-none rounded-lg border border-line bg-card py-2.5 pr-10 pl-3 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-accent">
              {videos.map((v, i) => <option key={v.src} value={i}>{v.title}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-label" />
          </div>
          <span aria-live="polite" className="text-[13px] text-label">{selected + 1} / {videos.length}</span>
        </div>
        <div className="screens-stage" data-changing={changing}>
          {mounted && current && <video key={current.src} ref={player} src={current.src} aria-label={current.title} controls autoPlay muted playsInline preload="metadata" onError={() => setFailed(true)} className="size-full object-contain" />}
          {failed && <p role="alert" className="absolute inset-0 grid place-content-center gap-3 bg-card p-5 text-center text-[14px] text-body">This video could not load.<button type="button" className="underline" onClick={() => { setFailed(false); player.current?.load(); }}>Try again</button></p>}
        </div>
      </div>
    </dialog>, document.body);
}

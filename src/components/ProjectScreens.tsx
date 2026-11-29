import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import type { ScreenVideo } from "../content/projectScreens";
import { lockSmoothScroll, unlockSmoothScroll } from "../smoothScroll";
import "./project-screens.css";
import { VideoControls } from "./MediaAsset";

export function ProjectScreens({ open, onClose, videos }: {
  open: boolean; onClose: () => void; videos: ScreenVideo[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(0);
  const [changing, setChanging] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const heading = useId();
  const cursor = useRef<HTMLDivElement>(null);
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!open || !videos.length) return;
    const el = dialog.current!;
    const returnFocus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lockSmoothScroll();
    setProgress(0); setPaused(true); setSelected(0); setPlaying(0); setFailed(false); setChanging(false); setMounted(true);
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
    const timer = setTimeout(() => { setFailed(false); setProgress(0); setPaused(true); setPlaying(selected); setChanging(false); }, reduceMotion() ? 0 : 200);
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
      onPointerMove={(e) => {
        const el = cursor.current;
        if (!el) return;
        el.style.opacity = e.pointerType === "mouse" && !reduceMotion() ? "1" : "0";
        el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }}
      onPointerLeave={() => { if (cursor.current) cursor.current.style.opacity = "0"; }}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } }}
      onKeyDown={(e) => e.stopPropagation()} data-lenis-prevent>
      <div className="screens-panel">
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <h2 id={heading} className="text-[18px] font-medium text-ink">UI screens</h2>
          <button type="button" autoFocus onClick={close} aria-label="Close UI screens" className="grid size-9 place-items-center rounded-full text-label hover:bg-box hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"><X size={20} /></button>
        </header>
        <div className="screens-stage" data-changing={changing}>
          {mounted && current && <video key={current.src} ref={player} src={current.src} aria-label={current.title} autoPlay muted playsInline preload="metadata" onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onEnded={() => setPaused(true)} onTimeUpdate={(e) => { const v = e.currentTarget; setProgress(Number.isFinite(v.duration) && v.duration > 0 ? v.currentTime / v.duration : 0); }} onError={() => setFailed(true)} className="size-full object-contain" />}
          {mounted && !failed && <>
            <VideoControls videoRef={player} paused={paused} onPausedChange={setPaused} showRestart={false} />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px] bg-white/20"><div className="h-full bg-white/80 transition-[width] duration-100" style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} /></div>
          </>}
          {failed && <p role="alert" className="absolute inset-0 grid place-content-center gap-3 bg-card p-5 text-center text-[14px] text-body">This video could not load.<button type="button" className="underline" onClick={() => { setFailed(false); player.current?.load(); }}>Try again</button></p>}
        </div>
        <footer className="screens-previews">
          <div className="mb-3 flex items-center justify-between gap-4 text-[14px] text-label" aria-live="polite"><p className="truncate">{videos[selected]?.title}</p><span className="shrink-0 text-[13px]">{selected + 1} / {videos.length}</span></div>
          <div className="screens-preview-strip" role="group" aria-label="Choose a UI video">
            {videos.map((v, i) => <button key={v.src} type="button" onClick={() => setSelected(i)} aria-pressed={selected === i} aria-label={`Play ${v.title}`} className="screens-preview">
              <span className="screens-preview-image">
                <img src={v.src.replace("/video/upload/", "/video/upload/so_0,w_320,f_jpg/").replace(/\.mp4$/, ".jpg")} alt="" loading="lazy" />
                <Play size={15} aria-hidden="true" className="screens-preview-play" />
              </span>
              <span className="screens-preview-title">{v.title.split(" · ")[0]}</span>
            </button>)}
          </div>
        </footer>
      </div>
      <div ref={cursor} aria-hidden="true" className="custom-cursor screens-cursor" />
    </dialog>, document.body);
}

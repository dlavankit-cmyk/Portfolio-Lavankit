import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Photo = { src: string; alt: string; type?: "image" | "video"; brightness?: number };

/** Anchored photo stacks stay still so exposed cards can be brought forward. */
export function HoverReveal({ children, images, caption, scale = 1 }: {
  children: ReactNode;
  images: Photo[];
  caption?: string;
  scale?: number;
}) {
  const galleryWidth = (images.length > 1 ? 231 : 166) * scale;
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [front, setFront] = useState(0);
  const [ratio, setRatio] = useState(4 / 3);
  const [pos, setPos] = useState({ left: 0, top: 0, below: false });
  const trigger = useRef<HTMLButtonElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  const keepOpen = () => clearTimeout(timer.current);
  const updatePosition = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(galleryWidth, window.innerWidth - 24);
    const height = images.length > 1 ? width * .72 : width / ratio + (caption ? 32 : 0);
    setPos({ left: Math.max(12, Math.min(r.left + r.width / 2 - width / 2, window.innerWidth - width - 12)), top: r.top < height + 26 ? r.bottom : r.top, below: r.top < height + 26 });
  };
  const closeSoon = () => {
    keepOpen();
    timer.current = setTimeout(() => setOpen(false), 160);
  };
  const show = () => {
    keepOpen();
    updatePosition();
    if (!open) setFront(0);
    setHasOpened(true);
    setOpen(true);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const videos = gallery.current?.querySelectorAll("video");
    videos?.forEach(video => {
      if (open) void video.play().catch(() => {});
      else video.pause();
    });
    return () => videos?.forEach(video => video.pause());
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const reposition = () => requestAnimationFrame(updatePosition);
    const dismiss = () => setOpen(false);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { trigger.current?.focus(); dismiss(); } };
    const outside = (e: PointerEvent) => {
      if (!trigger.current?.contains(e.target as Node) && !gallery.current?.contains(e.target as Node)) dismiss();
    };
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", dismiss);
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  return <>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={id} data-hover-sound="on"
      className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] text-[inherit] leading-[inherit] tracking-[inherit] underline decoration-ink decoration-dotted decoration-1 underline-offset-[3px] transition-colors hover:text-ink focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      onMouseEnter={show} onMouseLeave={closeSoon} onFocus={show} onBlur={closeSoon}
      onClick={show}>{children}</button>
    {createPortal(<div ref={gallery} id={id} role="group" aria-label={`Photos: ${typeof children === "string" ? children : "About me"}`}
      aria-hidden={!open} inert={!open} onMouseEnter={keepOpen} onMouseLeave={closeSoon} onFocus={keepOpen} onBlur={closeSoon}
      className="hover-photo-gallery fixed z-50" data-open={open} style={{ left: pos.left, top: pos.top, width: `min(${galleryWidth}px, calc(100vw - 24px))`, paddingTop: pos.below ? 12 : 0, paddingBottom: pos.below ? 0 : 12, transform: pos.below ? undefined : "translateY(-100%)" }}>
      <div className="relative" style={{ aspectRatio: images.length > 1 ? "1.4" : String(ratio) }}>
        {images.map((photo, i) => <button key={photo.src} type="button" aria-label={`Bring photo ${i + 1} to front: ${photo.alt}`}
          onMouseEnter={() => setFront(i)} onFocus={() => setFront(i)} onClick={() => setFront(i)}
          className="hover-photo-card absolute cursor-pointer rounded-md border border-line bg-card p-px shadow-[0_6px_16px_-6px_rgba(0,0,0,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          style={{ width: images.length > 1 ? "72%" : "100%", height: images.length > 1 ? "76%" : "100%", left: images.length > 1 ? `${i * (26 / Math.max(images.length - 1, 1))}%` : 0, top: images.length > 1 ? `${i * (21 / Math.max(images.length - 1, 1))}%` : 0, zIndex: front === i ? 10 : images.length - i, transform: `rotate(${images.length > 1 ? [-4, 3, -2][i % 3] : -2}deg) translateY(${front === i ? -2 : 0}px) scale(${front === i ? 1.03 : 1})` }}>
          {photo.type === "video" ? (
            <video src={hasOpened ? photo.src : undefined} aria-label={photo.alt} autoPlay={open} muted loop playsInline preload={open ? "auto" : "none"}
              onLoadedMetadata={(e) => { if (images.length === 1) setRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight); }}
              className="block size-full rounded-[4px] object-contain" />
          ) : (
          <img style={photo.brightness === undefined ? undefined : { filter: `brightness(${photo.brightness})` }} src={hasOpened ? photo.src : undefined} alt={photo.alt} draggable={false} onLoad={(e) => { if (images.length === 1) setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight); }} className="block size-full rounded-[4px] object-contain" />
          )}
        </button>)}
      </div>
      {caption && <p className="mt-2 text-center text-[14px] font-medium text-ink">{caption}</p>}
    </div>, document.body)}
  </>;
}

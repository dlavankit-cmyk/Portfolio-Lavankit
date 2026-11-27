import { useEffect, useRef, useState } from "react";

/** Erase before switching typeface, then quickly retype; cancel on hover reversal. */
export function MemoryTitle({ active }: { active: boolean }) {
  const title = "Memory Palace";
  const [text, setText] = useState(title);
  const current = useRef(title);
  const [editorial, setEditorial] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = title; setText(title); setEditorial(active); return;
    }
    let deleting = true;
    const timer = setInterval(() => {
      if (deleting) {
        current.current = current.current.slice(0, -1);
        if (!current.current.length) { deleting = false; setEditorial(active); }
      } else {
        current.current = title.slice(0, current.current.length + 1);
        if (current.current === title) clearInterval(timer);
      }
      setText(current.current);
    }, 10);
    return () => clearInterval(timer);
  }, [active]);
  return <span className="memory-title" data-editorial={editorial}><span className="sr-only">{title}</span><span aria-hidden="true">{text || "\u200b"}</span></span>;
}

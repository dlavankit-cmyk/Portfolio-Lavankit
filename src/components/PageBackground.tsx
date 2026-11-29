import { GlyphBackground } from "./animate-ui/backgrounds/glyph";

/** Full-page version of the animated glyph background used during loading. */
export function PageBackground({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 ${className}`}
      style={{ color: "var(--ink)", opacity: 0.85 }}
    >
      <GlyphBackground fontSize={10} interactive={false} />
    </div>
  );
}

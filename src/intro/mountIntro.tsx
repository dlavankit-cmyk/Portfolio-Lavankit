import { createPortal } from "react-dom";
import { GlyphBackground } from "../components/animate-ui/backgrounds/glyph";
import { createRoot } from "react-dom/client";
import { DitherIntro } from "./DitherIntro";

/** Mounts the dither intro into the static #intro shell from index.html. */
export function mountIntro(
  host: HTMLElement,
  hooks: { onReady: () => void; onUnavailable: () => void },
) {
  const root = createRoot(host);
  const background = document.querySelector<HTMLElement>("[data-intro-glyph]");
  root.render(
    <>
      {background &&
        createPortal(
          <GlyphBackground
            style={{ position: "absolute", inset: 0 }}
            fontSize={10}
            aria-hidden="true"
          />,
          background,
        )}
      <DitherIntro
        onUnavailable={hooks.onUnavailable}
        onReady={hooks.onReady}
      />
    </>,
  );
  return () => root.unmount();
}

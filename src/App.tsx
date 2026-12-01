import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import PortfolioBot from "./bot/PortfolioBot";
import { CustomCursor } from "./components/CustomCursor";
import { PageInteractions } from "./components/PageInteractions";
import CaseStudy from "./pages/CaseStudy";
import AeSaeCaseStudy from "./pages/AeSaeCaseStudy";
import Home from "./pages/Home";
import { useRoute, type Route } from "./router";
import { initSmoothScroll } from "./smoothScroll";
import { playInteractionSound } from "./interactionSounds";
import { INTRO_REVEAL_SECONDS } from "./intro/timing";

export default function App() {
  const route = useRoute();
  // Keep the first-scroll gate for the initial Home visit only. Case-study
  // navigation must not re-hide Projects when the visitor returns.
  const [projectsRevealed, setProjectsRevealed] = useState(() => route !== "home");
  const [firstHomeScroll, setFirstHomeScroll] = useState(false);
  const revealProjects = useCallback(() => {
    setProjectsRevealed(true);
    setFirstHomeScroll(true);
  }, []);
  // The black WebGL intro (index.html + src/intro/boot.ts) plays when a visit
  // starts on the homepage; Home mounts when it begins to fade away.
  const [homeReady, setHomeReady] = useState(() => !window.__introActive);
  const [introTransitionComplete, setIntroTransitionComplete] = useState(() => !window.__introActive);
  const showHome = route === "home" && homeReady;

  useEffect(() => {
    const reveal = () => setHomeReady(true);
    const complete = () => setIntroTransitionComplete(true);
    window.addEventListener("intro:reveal", reveal);
    window.addEventListener("intro:done", complete);
    window.__appReady = true;
    return () => {
      window.removeEventListener("intro:reveal", reveal);
      window.removeEventListener("intro:done", complete);
    };
  }, []);

  const visited = useRef(new Set<Route>());
  // Case studies animate on every open; returning Home starts at the top
  // without replaying its first-visit reveal.
  const animateEntrance = route !== "home" || (introTransitionComplete && !visited.current.has(route));
  useLayoutEffect(() => {
    if (route === "case-study" || route === "ae-sae-case-study" || (showHome && introTransitionComplete))
      visited.current.add(route);
    if (route !== "home") setProjectsRevealed(true);
  }, [route, showHome]);
  useEffect(() => initSmoothScroll(), []);
  useEffect(() => {
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>('[data-hover-sound="on"]');
      if (!target || target.closest('[data-hover-sound="off"]')) return;
      if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
      playInteractionSound("hover");
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>(
        'button, a, summary, select, input[type="checkbox"], input[type="radio"], [role="button"], [role="link"]',
      );
      if (!target || target.matches(":disabled, [aria-disabled='true']")) return;
      if (target.matches("[data-interaction-sound='intro']")) return;
      if (target.matches("[data-interaction-sound='theme']")) {
        playInteractionSound(
          target.getAttribute("data-next-theme") === "dark" ? "theme-dark" : "theme-light",
        );
        return;
      }
      playInteractionSound("click");
    };
    document.addEventListener("pointerover", onPointerOver, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerover", onPointerOver, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const page =
    route === "ae-sae-case-study" ? (
      <AeSaeCaseStudy animateEntrance={animateEntrance} />
    ) : route === "case-study" ? (
      <CaseStudy animateEntrance={animateEntrance} />
    ) : (
      showHome && (
        <Home
          animateEntrance={animateEntrance}
          projectsRevealed={projectsRevealed}
          onRevealProjects={revealProjects}
        />
      )
    );
  return (
    <>
      {/* Home is absent while the Saturn intro runs. Include readiness in the
          key so the wrapper mounts again after Home exists and can register
          every opening/scroll section. */}
      <PageInteractions
        key={`${route}-${showHome ? "ready" : "waiting"}`}
        playOpening={animateEntrance}
        openingDuration={route === "home" ? INTRO_REVEAL_SECONDS : undefined}
        blurOpening={route === "home"}
        scrollFade={route === "home"}
      >
        {page}
      </PageInteractions>
      <PortfolioBot
        firstScrollGate={route === "home" && !firstHomeScroll}
        firstScrollTriggered={firstHomeScroll}
        isHome={route === "home"}
      />
      <CustomCursor caseStudy={route !== "home"} />
    </>
  );
}

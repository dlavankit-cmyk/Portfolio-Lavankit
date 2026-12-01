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
  // Mount Home behind the loader as soon as its rising gradient starts.
  const [homeReady, setHomeReady] = useState(() => !window.__introActive);
  const showHome = route === "home" && homeReady;
  useEffect(() => {
    const title = route === "case-study"
      ? "Case Study 1 — Clinical Data Capture"
      : route === "ae-sae-case-study"
        ? "Case Study 2 — AE/SAE Prediction"
        : homeReady ? "Home / Hero" : "Loading";
    document.title = `${title} | Lavankit Dariwal`;
  }, [route, homeReady]);


  useEffect(() => {
    const reveal = () => {
      setHomeReady(true);
    };
    window.addEventListener("intro:reveal", reveal);
    window.__appReady = true;
    return () => window.removeEventListener("intro:reveal", reveal);
  }, []);

  const visited = useRef(new Set<Route>());
  // Case studies animate on every open; returning Home starts at the top
  // without replaying its first-visit reveal.
  const animateEntrance = route !== "home" || !visited.current.has(route);
  useLayoutEffect(() => {
    if (route === "case-study" || route === "ae-sae-case-study" || showHome)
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
      {/* Register Home entrance effects while the loader still covers it. */}
      <PageInteractions
        key={`${route}-${showHome ? "ready" : "waiting"}`}
        // Case studies use one mount-only animation on their center column;
        // PageInteractions' section reveals remain exclusive to Home.
        playOpening={route === "home" && animateEntrance}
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

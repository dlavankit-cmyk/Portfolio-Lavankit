import { ghostConfig as C } from "./ghostConfig";
import { ghostLines as L } from "./ghostLines";
import { hashText, resetStorage, ScrollDetector, storageRead, storageWrite } from "./core";
import type { GhostRuntime } from "./runtime";

let countedVisit = 0;
let didReset = false;

export function attachSiteInputs(r: GhostRuntime) {
  const abort = new AbortController(),
    signal = abort.signal;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      fn();
    }, delay);
    timers.add(timer);
    return timer;
  };
  const params = new URLSearchParams(location.search);
  if (params.get("ghostreset") === "1" && !didReset) {
    resetStorage();
    didReset = true;
    countedVisit = 0;
  }
  if (!countedVisit) {
    countedVisit = Number(storageRead("visits") || 0) + 1;
    storageWrite("visits", String(countedVisit));
  }
  const visits = countedVisit;
  r.schedule(C.site.greetingDelay, () =>
    r.emit("routeEnter", {
      pool: "returning." + (visits === 1 ? "first" : visits < 5 ? "again" : "many"),
      value: visits,
      chance: 1,
    }),
  );
  r.schedule(C.site.timeDelay, () => {
    if (Math.random() > C.probability.timeOfDay) return;
    const hour = new Date().getHours(),
      pool =
        hour < C.site.nightEnd || hour >= C.site.eveningEnd
          ? "night"
          : hour < C.site.morningEnd
            ? "morning"
            : hour < C.site.dayEnd
              ? "day"
              : "evening";
    r.emit("routeEnter", { pool: "timeOfDay." + pool, chance: 1 });
  });
  const date = new Date(),
    special = C.specialDates.find(
      (d) => d.month === date.getMonth() + 1 && d.day === date.getDate(),
    );
  if (special?.lines.length)
    r.schedule(C.site.specialDelay, () =>
      r.emit("easterEgg", {
        text: special.lines[Math.floor(Math.random() * special.lines.length)],
      }),
    );
  let dark = r.view.dark;
  const theme = new MutationObserver(() => {
    const next = document.documentElement.classList.contains("dark");
    if (next !== dark) {
      dark = next;
      r.view.dark = next;
      r.emit("themeChange", { id: dark ? "dark" : "light" });
    }
  });
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  const scroll = new ScrollDetector();
  const bottomSeen = new Set<string>();
  const path = () => (location.hash.startsWith("#/") ? location.hash.slice(1) : location.pathname);
  const onScroll = () => {
    r.activity("scroll");
    r.refreshNav();
    if (scroll.add(scrollY, performance.now())) r.emit("scrollFast");
    const height = document.documentElement.scrollHeight;
    if (
      height >= innerHeight * C.site.minPageHeights &&
      (scrollY + innerHeight) / height >= C.site.bottomDepth &&
      !bottomSeen.has(path())
    ) {
      bottomSeen.add(path());
      r.emit("scrollBottom");
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true, signal });
  window.addEventListener(
    "pointermove",
    (e) => r.activity("pointer", e.clientX, e.clientY, e.pointerType === "touch"),
    { passive: true, signal },
  );
  window.addEventListener(
    "pointerdown",
    (e) => r.activity("pointer", e.clientX, e.clientY, e.pointerType === "touch"),
    { passive: true, signal },
  );

  let typed = "",
    konami: string[] = [];
  const code = [
    "ArrowUp",
    "ArrowUp",
    "ArrowDown",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "b",
    "a",
  ];
  window.addEventListener(
    "keydown",
    (e) => {
      r.activity("key");
      if (
        (e.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable]:not([contenteditable=false])",
        ) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      konami.push(key);
      konami = konami.slice(-code.length);
      typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : "")).slice(-C.visuals.keyBuffer);
      if (typed.endsWith("ghost") || konami.join("|") === code.join("|")) {
        r.emit("easterEgg", { pool: "easter.partyStart" });
        r.startGame("party");
        typed = "";
        konami = [];
      }
      if (typed.endsWith("boo")) {
        r.emit("easterEgg", { pool: "easter.boo" });
        typed = "";
      }
    },
    { signal },
  );

  type Visible = { el: HTMLElement; since: number; distance: number };
  const visible = new Map<HTMLElement, Visible>();
  const observed = new Set<Element>();
  const seen = new Set<string>();
  const pendingHover = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  let tipTimer: ReturnType<typeof setTimeout> | undefined;
  const seenTip = (key: string) => seen.has(key) || storageRead("seen:" + key, true) === "1";
  const mark = (key: string) => {
    seen.add(key);
    storageWrite("seen:" + key, "1", true);
  };
  const tryTips = () => {
    tipTimer = undefined;
    if (document.hidden) return;
    const blocked = r.view.dragging || r.view.sleeping || r.view.picker || r.games.active;
    const candidates = [...visible.values()]
      .filter((v) => performance.now() - v.since >= C.site.tipDelay && v.el.isConnected)
      .sort((a, b) => a.distance - b.distance);
    if (!blocked)
      for (const entry of candidates) {
        const text = entry.el.dataset.ghostTip || "",
          id = entry.el.dataset.ghostTipId || hashText(text);
        if (seenTip("tip:" + id)) continue;
        const before = r.speech.last;
        const rect = entry.el.getBoundingClientRect();
        r.emit("sectionTip", {
          text,
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
        if (r.speech.last !== before) {
          mark("tip:" + id);
          r.view.pose = {
            yaw:
              entry.el.getBoundingClientRect().left < innerWidth / 2
                ? -C.visuals.glanceYaw
                : C.visuals.glanceYaw,
            pitch: 0,
            roll: 0,
          };
        }
        break;
      }
    if (visible.size) tipTimer = later(tryTips, C.idle.activityCheck);
  };
  const sections = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting && entry.intersectionRatio >= C.site.tipVisibility) {
          if (!visible.has(el))
            visible.set(el, {
              el,
              since: performance.now(),
              distance: Math.abs(
                entry.boundingClientRect.top +
                  entry.boundingClientRect.height / 2 -
                  innerHeight / 2,
              ),
            });
        } else visible.delete(el);
      }
      if (!tipTimer && visible.size) tipTimer = later(tryTips, C.site.tipDelay);
    },
    { threshold: [0, C.site.tipVisibility, 1] },
  );
  const rescan = () => {
    for (const el of document.querySelectorAll<HTMLElement>(
      "[data-ghost-tip],[data-ghost-hover]",
    )) {
      if (observed.has(el)) continue;
      observed.add(el);
      if (el.dataset.ghostTip) sections.observe(el);
      if (el.dataset.ghostHover) {
        el.addEventListener(
          "pointerenter",
          (e) => {
            if (e.pointerType !== "mouse") return;
            const key = "hover:" + (el.dataset.ghostTipId || hashText(el.dataset.ghostHover || ""));
            if (seenTip(key)) return;
            pendingHover.set(
              el,
              later(() => {
                pendingHover.delete(el);
                if (r.view.dragging || r.view.sleeping || r.view.picker || r.games.active) return;
                mark(key);
                r.emit("hoverTip", { text: el.dataset.ghostHover });
              }, C.pointer.hoverTipDelay),
            );
          },
          { signal },
        );
        el.addEventListener(
          "pointerleave",
          () => {
            const t = pendingHover.get(el);
            if (t) {
              clearTimeout(t);
              timers.delete(t);
            }
            pendingHover.delete(el);
          },
          { signal },
        );
      }
    }
    for (const el of observed)
      if (!el.isConnected) {
        sections.unobserve(el);
        observed.delete(el);
        visible.delete(el as HTMLElement);
      }
  };
  const page = new MutationObserver(rescan);
  page.observe(document.getElementById("root")!, { childList: true, subtree: true });
  let routeTimer: ReturnType<typeof setTimeout> | undefined;
  const routeLine = () => {
    if (routeTimer) {
      clearTimeout(routeTimer);
      timers.delete(routeTimer);
    }
    routeTimer = later(() => {
      const current = path(),
        prefix = Object.keys(L.routes)
          .sort((a, b) => b.length - a.length)
          .find((key) => current.startsWith(key));
      if (!prefix || !L.routes[prefix].length || seenTip("route:" + prefix)) return;
      mark("route:" + prefix);
      const line = r.speech.chooseLine("routes." + prefix);
      r.emit("routeEnter", typeof line === "string" ? { text: line } : line);
    }, C.site.routeDelay);
  };
  const route = () => {
    r.route();
    visible.clear();
    sections.disconnect();
    observed.clear();
    rescan();
    routeLine();
  };
  window.addEventListener("hashchange", route, { signal });
  rescan();
  routeLine();
  return () => {
    abort.abort();
    theme.disconnect();
    page.disconnect();
    sections.disconnect();
    for (const timer of timers) clearTimeout(timer);
  };
}

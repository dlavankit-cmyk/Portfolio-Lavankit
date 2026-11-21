import { useEffect, useRef, useState } from "react";
import { type BotAvatarHat } from "bot-avatars";
import { SafeBotAvatar as BotAvatar } from "./SafeBotAvatar";
import { botConfig } from "./config";
import "./bot.css";

export default function PortfolioBot() {
  const [ready, setReady] = useState(() => !window.__introActive);
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  const [hover, setHover] = useState(false);
  const [picker, setPicker] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [happy, setHappy] = useState(false);
  const [hat, setHat] = useState<BotAvatarHat>("none");
  const [headphones, setHeadphones] = useState(false);
  const [message, setMessage] = useState("");
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const firstHover = useRef(false);
  const perch = useRef<HTMLElement | null>(null);
  const [inCaseStudy, setInCaseStudy] = useState(location.hash.startsWith("#/work/"));
  const caseStudy = useRef(inCaseStudy);
  const say = (text: string) => {
    setMessage(text);
    clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(""), 4200);
  };
  const [gaze, setGaze] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const motion = useRef({
    x: 16,
    y: 0,
    direction: 1,
    held: false,
    paused: false,
    initialized: false,
  });
  const grab = useRef({ x: 0, y: 0, px: 0, py: 0, moved: false });
  const wake = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const joy = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  motion.current.paused = hover || sleeping;
  useEffect(() => {
    const reveal = () => {
      setReady(true);
      say("Hey! I’m here to have some fun.");
    };
    window.addEventListener("intro:done", reveal);
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark")),
    );
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    if (!window.__introActive) say("Hey! I’m here to have some fun.");
    const seen = new Set<Element>();
    const sections = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting && !seen.has(entry.target)) {
            seen.add(entry.target);
            const text = entry.target.textContent?.toLowerCase() || "";
            if (text.includes("working against them"))
              say("This is the old design. It’s not good, right?");
            else if (text.includes("every single value was typed by hand"))
              say("You can also check out the YouTube video. The source is there.");
            else if (entry.target.id === "testimonials-heading")
              say("Look at them. These are the good people!");
            else if (entry.target.id === "projects")
              say("Check out the first project. It’s really good!");
          }
      },
      { threshold: 0.8, rootMargin: "-25% 0px -40% 0px" },
    );
    const scan = () =>
      document
        .querySelectorAll("#projects, #testimonials-heading, h2, h3")
        .forEach((el) => sections.observe(el));
    const pageObserver = new MutationObserver(scan);
    pageObserver.observe(document.getElementById("root")!, { childList: true, subtree: true });
    scan();
    const route = () => {
      caseStudy.current = location.hash.startsWith("#/work/");
      setInCaseStudy(caseStudy.current);
      perch.current = null;
    };
    window.addEventListener("hashchange", route);
    return () => {
      sections.disconnect();
      pageObserver.disconnect();
      window.removeEventListener("hashchange", route);
      clearTimeout(messageTimer.current);
      window.removeEventListener("intro:done", reveal);
      observer.disconnect();
      clearTimeout(wake.current);
      clearTimeout(joy.current);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    let frame = 0,
      last = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (now: number) => {
      const m = motion.current,
        dt = Math.min(0.04, (now - (last || now)) / 1000);
      last = now;
      const width = innerWidth,
        height = innerHeight,
        size = Math.min(70, Math.max(50, width * 0.055));
      let floor = height - size - (width < 640 ? 96 : 24);
      let left = 4,
        right = width - size - 4;
      if (perch.current && !caseStudy.current) {
        const rect = perch.current.getBoundingClientRect();
        left = rect.left;
        right = Math.max(left, rect.right - size);
        floor = Math.max(0, rect.top - size + 8);
      }
      if (caseStudy.current && !m.held) {
        m.x = width - size - 16;
        m.y = floor;
      }

      if (!m.initialized) {
        m.x = width - size - 16;
        m.y = floor;
        m.initialized = true;
      }
      m.x = Math.max(left, Math.min(right, m.x));
      if (!m.held) {
        if (!caseStudy.current && !m.paused && !reduced.matches) {
          m.x += m.direction * 24 * dt;
          if (m.x <= left || m.x >= right) {
            m.direction *= -1;
            say("Ouch!");
            setGaze(m.direction * 0.4);
            setTimeout(() => setGaze(0), 600);
          }
        }
        m.y += (floor - m.y) * Math.min(1, dt * 7);
      }
      if (root.current) root.current.style.transform = `translate3d(${m.x}px,${m.y}px,0)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  const celebrate = () => {
    setHappy(true);
    clearTimeout(joy.current);
    joy.current = setTimeout(() => setHappy(false), 900);
  };
  return ready ? (
    <div
      ref={root}
      className={
        "portfolio-bot ghost-bot" +
        (dragging ? " is-shivering" : "") +
        (picker ? " picker-open" : "")
      }
      onPointerEnter={() => {
        setHover(true);
        if (!firstHover.current) {
          firstHover.current = true;
          say("I’m not AI, I’m just having fun.");
        }
      }}
      onPointerLeave={() => {
        if (!motion.current.held) {
          setHover(false);
          setPicker(false);
        }
      }}
    >
      {message && (
        <div
          className="ghost-speech"
          style={{
            left:
              Math.max(110, Math.min(innerWidth - 110, motion.current.x + 30)) - motion.current.x,
          }}
        >
          {message}
        </div>
      )}
      <div
        className="ghost-body"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          clearTimeout(wake.current);
          setSleeping(false);
          grab.current = {
            x: motion.current.x,
            y: motion.current.y,
            px: e.clientX,
            py: e.clientY,
            moved: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const g = grab.current,
            dx = e.clientX - g.px,
            dy = e.clientY - g.py;
          if (Math.hypot(dx, dy) > 5) {
            g.moved = true;
            if (!motion.current.held) say("Please, please, please, please, please!");
            motion.current.held = true;
            perch.current = null;
            setDragging(true);
            setPicker(false);
          }
          if (g.moved) {
            motion.current.x = g.x + dx;
            motion.current.y = Math.max(0, Math.min(innerHeight - 70, g.y + dy));
          }
        }}
        onPointerUp={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          e.currentTarget.releasePointerCapture(e.pointerId);
          motion.current.held = false;
          setDragging(false);
          if (grab.current.moved) {
            perch.current =
              Array.from(document.querySelectorAll<HTMLElement>("header, nav")).find((el) => {
                const r = el.getBoundingClientRect();
                return (
                  e.clientX >= r.left &&
                  e.clientX <= r.right &&
                  e.clientY >= r.top - 40 &&
                  e.clientY <= r.bottom
                );
              }) || null;
            setSleeping(true);
            wake.current = setTimeout(() => {
              setSleeping(false);
              setHover(false);
            }, 2000);
          } else celebrate();
        }}
        onLostPointerCapture={() => {
          if (motion.current.held) {
            motion.current.held = false;
            setDragging(false);
            setSleeping(true);
            wake.current = setTimeout(() => setSleeping(false), 2000);
          }
        }}
      >
        <BotAvatar
          {...botConfig}
          type="ghost"
          size="clamp(50px,5.5vw,70px)"
          color={dark ? "#ffffff" : "#000000"}
          ink={dark ? "#111111" : "#ffffff"}
          shading="smooth"
          hat={hat}
          accessoryColor="#9099b5"
          state={sleeping ? "sleeping" : happy ? "working" : "default"}
          face="eyes"
          headphones={headphones}
          turn={hover ? 0 : 1}
          jumpEvery={0}
          jumpStretch={1.8}
          jumpSquash={2}
          jumpSquashEase="bouncy"
          jumpRiseEase="bouncy"
          jumpSpin={0}
          speed={0.85}
          interactive={!inCaseStudy && !dragging && !sleeping && !hover}
          pose={
            inCaseStudy
              ? { yaw: -0.45, pitch: 0.08, roll: 0 }
              : hover
                ? { yaw: picker ? gaze : 0, pitch: picker ? 0.45 : 0, roll: 0 }
                : undefined
          }
        />
      </div>
      <button
        className="ghost-accessory-target"
        aria-label="Change ghost accessory"
        onPointerEnter={() => setPicker(true)}
        onFocus={() => {
          setHover(true);
          setPicker(true);
        }}
        onClick={() => setPicker(!picker)}
      />
      {picker && !dragging && !sleeping && (
        <div
          className="ghost-accessories"
          style={{
            left:
              Math.max(120, Math.min(innerWidth - 120, motion.current.x + 30)) - motion.current.x,
          }}
          onPointerMove={(e) =>
            setGaze(Math.max(-0.5, Math.min(0.5, (e.clientX - motion.current.x - 30) / 130)))
          }
          role="group"
          aria-label="Ghost hats"
        >
          {(["none", "beret", "beanie", "party", "crown", "headphones"] as const).map((item) => (
            <button
              key={item}
              aria-label={item === "none" ? "Remove accessories" : item}
              aria-pressed={item === "headphones" ? headphones : hat === item}
              onClick={() => {
                if (item === "headphones") setHeadphones(!headphones);
                else {
                  setHat(item);
                  if (item === "none") setHeadphones(false);
                }
                celebrate();
              }}
            >
              {item === "none" ? (
                <span aria-hidden="true" className="ghost-remove-accessory">
                  ×
                </span>
              ) : (
                <span
                  className={
                    "ghost-accessory-crop" + (item === "headphones" ? " ghost-headphones-crop" : "")
                  }
                  aria-hidden="true"
                >
                  <BotAvatar
                    type="ghost"
                    size={54}
                    color={dark ? "#ffffff" : "#000000"}
                    ink={dark ? "#111111" : "#ffffff"}
                    shading="smooth"
                    hat={item === "headphones" ? "none" : item}
                    headphones={item === "headphones"}
                    accessoryColor="#9099b5"
                    paused
                    interactive={false}
                    pose={{ yaw: 0, pitch: 0, roll: 0 }}
                  />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  ) : null;
}

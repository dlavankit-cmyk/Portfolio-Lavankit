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
  const [hat, setHat] = useState<BotAvatarHat>("beanie");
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
    const reveal = () => setReady(true);
    window.addEventListener("intro:done", reveal);
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark")),
    );
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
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
      const floor = height - size - (width < 640 ? 96 : 24);
      if (!m.initialized) {
        m.x = width - size - 16;
        m.y = floor;
        m.initialized = true;
      }
      m.x = Math.max(4, Math.min(width - size - 4, m.x));
      if (!m.held) {
        if (!m.paused && !reduced.matches) {
          m.x += m.direction * 24 * dt;
          if (m.x <= 4 || m.x >= width - size - 4) m.direction *= -1;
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
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => {
        if (!motion.current.held) {
          setHover(false);
          setPicker(false);
        }
      }}
    >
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
            motion.current.held = true;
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
          face="mouth"
          turn={hover ? 0 : 1}
          jumpEvery={0}
          jumpStretch={1.8}
          jumpSquash={2}
          jumpSquashEase="bouncy"
          jumpRiseEase="bouncy"
          jumpSpin={0}
          speed={0.85}
          interactive={!dragging && !sleeping && !hover}
          pose={hover ? { yaw: picker ? gaze : 0, pitch: picker ? 0.45 : 0, roll: 0 } : undefined}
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
          {(["none", "beret", "beanie", "party", "crown"] as const).map((item) => (
            <button
              key={item}
              aria-label={item === "none" ? "Remove hat" : item}
              aria-pressed={hat === item}
              onClick={() => {
                setHat(item);
                celebrate();
              }}
            >
              <BotAvatar
                type="ghost"
                size={44}
                color={dark ? "#ffffff" : "#000000"}
                ink={dark ? "#000000" : "#ffffff"}
                hat={item}
                accessoryColor="#9099b5"
                shading="smooth"
                paused
                interactive={false}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  ) : null;
}

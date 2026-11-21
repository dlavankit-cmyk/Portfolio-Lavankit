import { useEffect, useState } from "react";
import { BotAvatar } from "bot-avatars";
import { botConfig } from "./config";
import "./bot.css";

export default function PortfolioBot() {
  const [ready, setReady] = useState(() => !window.__introActive);
  useEffect(() => {
    const reveal = () => setReady(true);
    window.addEventListener("intro:done", reveal);
    if (!window.__introActive) reveal();
    return () => window.removeEventListener("intro:done", reveal);
  }, []);
  return ready ? (
    <div className="portfolio-bot">
      <BotAvatar {...botConfig} />
    </div>
  ) : null;
}

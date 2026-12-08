import { Component, lazy, Suspense, type ReactNode } from "react";
import type { BotAvatarProps } from "bot-avatars";

let avatars: Promise<typeof import("bot-avatars")> | undefined;
const loadAvatars = () => avatars ??= import("bot-avatars");
export function preloadBotAvatars() { void loadAvatars(); }
const BotAvatar = lazy(() => loadAvatars().then(module => ({ default: module.BotAvatar })));

class BotBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { console.error("Bot rendering failed", error); }
  render() {
    return this.state.failed ? <span aria-hidden="true" className="ghost-fallback" /> : this.props.children;
  }
}
export function SafeBotAvatar(props: BotAvatarProps) {
  return (
    <BotBoundary>
      <Suspense fallback={<span aria-hidden="true" style={{ display: "inline-block", width: props.size, height: props.size }} />}>
        <BotAvatar {...props} />
      </Suspense>
    </BotBoundary>
  );
}

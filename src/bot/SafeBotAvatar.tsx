import { Component, type ReactNode } from "react";
import { BotAvatar, type BotAvatarProps } from "bot-avatars";

class BotBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error("Bot rendering failed", error);
  }
  render() {
    return this.state.failed ? (
      <span aria-hidden="true" className="ghost-fallback" />
    ) : (
      this.props.children
    );
  }
}
export function SafeBotAvatar(props: BotAvatarProps) {
  return (
    <BotBoundary>
      <BotAvatar {...props} />
    </BotBoundary>
  );
}

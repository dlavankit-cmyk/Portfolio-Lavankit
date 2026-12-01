import { prepareInteractionAudio } from "./interactionSounds";
import { prepareMascotAudio } from "./bot/personality/mascotSounds";

/** Audio must be activated by a real touch, pointer, or keyboard gesture. */
export function installAudioUnlock() {
  const unlock = () => { prepareInteractionAudio(); prepareMascotAudio(); };
  const events = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
  events.forEach(event => document.addEventListener(event, unlock, { capture: true, passive: true }));
  return () => events.forEach(event => document.removeEventListener(event, unlock, true));
}

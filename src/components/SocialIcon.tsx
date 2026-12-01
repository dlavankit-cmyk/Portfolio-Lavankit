import { useId } from "react";
import "./social-icon.css";

type Network = "gmail" | "linkedin" | "x";
const icons = {
  gmail: { src: "/icons/google-gmail.svg", message: "send me an email" },
  linkedin: { src: "/icons/linkedin-icon.svg", message: "connect with me on linkedin." },
  x: { src: "/icons/x.svg", message: "i haven't published." },
};

/** Shared supplied artwork, keeping each existing icon's dimensions. */
export function SocialIcon({ network, size = 22 }: { network: Network; size?: number }) {
  const id = useId();
  const icon = icons[network];
  return (
    <span className="social-icon" style={{ width: size, height: size }} aria-describedby={id}>
      {network === "x" ? (
        <span className="social-icon-x" aria-hidden="true" />
      ) : (
        <img src={icon.src} width={size} height={size} alt="" aria-hidden="true" />
      )}
      <span id={id} role="tooltip" className="social-icon-tooltip">{icon.message}</span>
    </span>
  );
}

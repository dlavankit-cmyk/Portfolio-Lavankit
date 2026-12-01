import "./social-icon.css";

type Network = "gmail" | "linkedin" | "x";
const icons = {
  gmail: { src: "/icons/google-gmail.svg" },
  linkedin: { src: "/icons/linkedin-icon.svg" },
  x: { src: "/icons/x.svg" },
};

/** Shared supplied artwork, keeping each existing icon's dimensions. */
export function SocialIcon({ network, size = 22 }: { network: Network; size?: number }) {
  const icon = icons[network];
  return (
    <span className="social-icon" style={{ width: size, height: size }} aria-hidden="true">
      {network === "x" ? (
        <span className="social-icon-x" />
      ) : (
        <img src={icon.src} width={size} height={size} alt="" />
      )}
    </span>
  );
}

import { useEffect, useId, useRef } from "react";
import { NoiseTexture } from "./NoiseTexture";
import { footerFaqs, footerLinks } from "../content/footer";
import "./site-footer.css";

const steps = [300, 250, 190, 130, 70, 30, 70, 130, 190, 250, 300];
const bands = [
  { color: "#ff37e3", offset: 0 },
  { color: "#ff6642", offset: 48 },
  { color: "#ffdc35", offset: 95 },
  { color: "#d8ecdf", offset: 150 },
  { color: "#3d9beb", offset: 205 },
  { color: "#1255df", offset: 260 },
];
function bandPath(offset: number) {
  let path = `M-50 ${steps[0] + offset}`;
  steps.forEach((height, i) => {
    path += ` H${i * 120 - 50} V${height + offset} H${(i + 1) * 120 - 50}`;
  });
  return path + " V650 H-50Z";
}
export function SiteFooter() {
  const artwork = useRef<HTMLDivElement>(null);
  const filterId = useId().replace(/:/g, "");
  useEffect(() => {
    const el = artwork.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const progress = reduced.matches
        ? 1
        : Math.max(0, Math.min(1, (window.innerHeight - rect.top) / Math.max(1, rect.height)));
      el.style.setProperty("--footer-rise", String(0.22 + 0.78 * progress));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(el.parentElement!);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  return (
    <footer className="site-footer home-surround" aria-label="Frequently asked questions and links">
      <NoiseTexture className="footer-noise" />
      <div className="site-footer-inner">
        <section aria-labelledby="footer-faq-title">
          <h2 id="footer-faq-title">A few questions</h2>
          <div className="footer-faqs">
            {footerFaqs.map((faq) => (
              <details key={faq.question} name="footer-faq">
                <summary>
                  {faq.question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <nav aria-label="Social links">
          <h2>Find me elsewhere</h2>
          {footerLinks.map((link) =>
            link.href ? (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={link.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
              >
                {link.label}
              </a>
            ) : (
              <span key={link.label}>{link.label}</span>
            ),
          )}
        </nav>
      </div>
      <div className="footer-signoff">Lavankit Dariwal</div>
      <div ref={artwork} className="footer-artwork" aria-hidden="true">
        <svg className="footer-spectrum" viewBox="0 0 1200 520" preserveAspectRatio="none">
          <defs>
            <filter
              id={filterId}
              x="-15%"
              y="-20%"
              width="130%"
              height="150%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="19" />
            </filter>
          </defs>
          <g filter={`url(#${filterId})`}>
            {bands.map((band) => (
              <path key={band.color} d={bandPath(band.offset)} fill={band.color} />
            ))}
          </g>
        </svg>
      </div>
    </footer>
  );
}

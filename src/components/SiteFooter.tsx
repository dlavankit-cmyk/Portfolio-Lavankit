import { PageBackground } from "./PageBackground";
import { footerFaqs, footerLinks } from "../content/footer";
import "./site-footer.css";

export function SiteFooter() {
  return (
    <footer
      id="reveal-footer"
      className="site-footer home-surround"
      aria-label="Frequently asked questions and links"
    >
      <PageBackground className="footer-background" />
      <div id="reveal-footer-inner">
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
      </div>
    </footer>
  );
}

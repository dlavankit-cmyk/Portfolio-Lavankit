import { SocialIcon } from "./SocialIcon";
import { footerFaqs } from "../content/footer";
import { PageBackground } from "./PageBackground";
import "./site-footer.css";

export function SiteFooter() {
  return (
    <footer id="site-footer" className="site-footer home-surround" aria-label="Frequently asked questions and contact links">
      <PageBackground className="site-footer-background" opacity={0.85} />
      <div id="footer-inner">
        <div className="site-footer-inner">
          <section className="footer-faq-section" aria-labelledby="footer-faq-title">
            <h2 id="footer-faq-title">What you're probably wondering</h2>
            <div className="footer-faqs">
              {footerFaqs.map((faq) => (
                <details key={faq.question} name="footer-faq">
                  <summary>
                    {faq.question}
                    <span aria-hidden="true">+</span>
                  </summary>
                  <div className="footer-faq-answer">
                    {faq.answer.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </div>
                </details>
              ))}
            </div>
          </section>
          <section className="footer-connect" aria-labelledby="footer-connect-title">
            <h2 id="footer-connect-title">Have a specific question? Connect with me.</h2>
            <nav className="footer-social-links" aria-label="Contact links">
              <a data-hover-sound="on" href="mailto:lavankit777@gmail.com" aria-label="send me an email">
                <SocialIcon network="gmail" />
                <span>Gmail</span>
              </a>
              <a data-hover-sound="on" href="https://www.linkedin.com/in/lavankit-dariwal-3baa39242/" target="_blank" rel="noopener noreferrer" aria-label="connect with me on linkedin.">
                <SocialIcon network="linkedin" />
                <span>LinkedIn</span>
              </a>
              <a data-hover-sound="on" href="https://x.com/lavankit91110" target="_blank" rel="noopener noreferrer" aria-label="visit me on X.">
                <SocialIcon network="x" />
                <span>X</span>
              </a>
            </nav>
          </section>
        </div>
        <div className="footer-signoff">Lavankit Dariwal</div>
      </div>
    </footer>
  );
}

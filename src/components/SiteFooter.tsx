import { footerFaqs } from "../content/footer";
import { PageBackground } from "./PageBackground";
import "./site-footer.css";

export function SiteFooter() {
  return (
    <footer id="site-footer" className="site-footer home-surround" aria-label="Frequently asked questions and contact links">
      <PageBackground className="site-footer-background" opacity={0.16} />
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
              <a href="mailto:dlavankit@gmail.com" aria-label="Email Lavankit with Gmail">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M1.5 6.1v11.8c0 .7.6 1.3 1.3 1.3h3.3V8.1L3.1 5.9c-.7-.6-1.6-.1-1.6.2Z" />
                  <path fill="#34A853" d="M17.9 8.1v11.1h3.3c.7 0 1.3-.6 1.3-1.3V6.1c0-.3-.9-.8-1.6-.2l-3 2.2Z" />
                  <path fill="#EA4335" d="m1.5 6.1 2.9 2.2L12 13.8l7.6-5.5 2.9-2.2c0-1.1-1.3-1.7-2.2-1L12 10.7 3.7 5.1c-.9-.7-2.2-.1-2.2 1Z" />
                  <path fill="#C5221F" d="M6.1 8.1v11.1h11.8V8.1L12 12.4 6.1 8.1Z" />
                </svg>
                <span>Gmail</span>
              </a>
              <a href="https://www.linkedin.com/in/lavankit-dariwal-3baa39242/" target="_blank" rel="noopener noreferrer" aria-label="Connect with Lavankit on LinkedIn">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect width="24" height="24" rx="4" fill="#0A66C2" />
                  <path fill="#fff" d="M6.3 8.4a1.45 1.45 0 1 0 0-2.9 1.45 1.45 0 0 0 0 2.9ZM5.1 9.7h2.4v8.2H5.1zM9.1 9.7h2.3v1.1h.1c.3-.6 1.1-1.3 2.3-1.3 2.4 0 2.9 1.5 2.9 3.5v4.9h-2.4v-4.3c0-1 0-2.2-1.4-2.2s-1.6 1.1-1.6 2.1v4.4H9.1z" />
                </svg>
                <span>LinkedIn</span>
              </a>
              <a href="https://twitter.com/" target="_blank" rel="noopener noreferrer" aria-label="Open Twitter">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M23.953 4.57a10 10 0 0 1-2.825.775 4.932 4.932 0 0 0 2.163-2.723 9.99 9.99 0 0 1-3.127 1.195 4.916 4.916 0 0 0-8.384 4.482A13.95 13.95 0 0 1 1.64 3.162a4.916 4.916 0 0 0 1.523 6.557 4.9 4.9 0 0 1-2.229-.616v.062a4.918 4.918 0 0 0 3.946 4.817 4.936 4.936 0 0 1-2.224.084 4.921 4.921 0 0 0 4.592 3.417A9.87 9.87 0 0 1 0 19.54a13.93 13.93 0 0 0 7.548 2.213c9.057 0 14.01-7.503 14.01-14.01 0-.213-.005-.425-.014-.636A10.012 10.012 0 0 0 24 4.59z" />
                </svg>
                <span>Twitter</span>
              </a>
            </nav>
          </section>
        </div>
        <div className="footer-signoff">Lavankit Dariwal</div>
      </div>
    </footer>
  );
}

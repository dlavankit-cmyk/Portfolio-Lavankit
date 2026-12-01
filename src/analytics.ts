import type { Route } from "./router";

declare global {
  interface Window { dataLayer?: Record<string, unknown>[]; }
}
type AnalyticsPage = Route | "ghost-lab" | "mascot-lab" | "bot-lab";
let lastLocation = "";
/** Hash routes need explicit events because the document itself does not reload. */
export function trackPageView(route: AnalyticsPage) {
  const location = window.location.href;
  if (lastLocation === location) return;
  lastLocation = location;
  const titles: Record<AnalyticsPage, string> = {
    home: "Lavankit Dariwal — Home",
    "ghost-lab": "Lavankit Dariwal — Ghost Lab",
    "mascot-lab": "Lavankit Dariwal — Mascot Lab",
    "bot-lab": "Lavankit Dariwal — Bot Lab",
    "case-study": "Lavankit Dariwal — Clinical Data Capture",
    "ae-sae-case-study": "Lavankit Dariwal — AE/SAE Prediction",
  };
  window.dataLayer ??= [];
  window.dataLayer.push({
    event: "portfolio_page_view",
    page_title: titles[route],
    page_location: location,
    page_path: window.location.pathname + window.location.search + window.location.hash,
  });
}

// Start the WebGL intro first; it is tiny and needs nothing from React.
import "./intro/boot";
import "./index.css";
import { trackPageView } from "./analytics";

document.title = "Lavankit Dariwal";
const labPath = location.pathname.replace(/\/$/, "").slice(1);
if (labPath === "ghost-lab" || labPath === "mascot-lab" || labPath === "bot-lab") trackPageView(labPath);
else if (location.hash === "#/mascot-lab") trackPageView("mascot-lab");

// Let Saturn reach its first visible frame before parsing the rest of the app.
// This does not change the existing minimum loader duration or button flow.
const scenePainted = !window.__introActive || window.__introSceneReady
  ? Promise.resolve()
  : new Promise<void>(resolve => window.addEventListener("intro:scene-ready", () => resolve(), { once: true }));
// The rest of the app loads behind the already-moving intro.
Promise.all([
  import("react"),
  import("react-dom/client"),
  location.pathname.replace(/\/$/, "") === "/ghost-lab"
    ? import("./bot/face/GhostLab")
    : location.pathname.replace(/\/$/, "") === "/mascot-lab" ||
        location.hash === "#/mascot-lab" ||
        location.pathname.replace(/\/$/, "") === "/bot-lab"
      ? import("./bot/BotLab")
      : scenePainted.then(() => import("./App")),
]).then(([{ StrictMode, createElement }, ReactDOM, { default: App }]) => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    createElement(StrictMode, null, createElement(App)),
  );
});

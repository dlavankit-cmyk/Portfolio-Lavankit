// Start the WebGL intro first; it is tiny and needs nothing from React.
import "./intro/boot";
import "./index.css";
import { trackPageView } from "./analytics";

document.title = "Lavankit Dariwal";
const labPath = location.pathname.replace(/\/$/, "").slice(1);
if (labPath === "ghost-lab" || labPath === "mascot-lab" || labPath === "bot-lab") trackPageView(labPath);
else if (location.hash === "#/mascot-lab") trackPageView("mascot-lab");

// The app (React, pages, images) loads in a separate chunk while the intro plays.
Promise.all([
  import("react"),
  import("react-dom/client"),
  location.pathname.replace(/\/$/, "") === "/ghost-lab"
    ? import("./bot/face/GhostLab")
    : location.pathname.replace(/\/$/, "") === "/mascot-lab" ||
        location.hash === "#/mascot-lab" ||
        location.pathname.replace(/\/$/, "") === "/bot-lab"
      ? import("./bot/BotLab")
      : import("./App"),
]).then(([{ StrictMode, createElement }, ReactDOM, { default: App }]) => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    createElement(StrictMode, null, createElement(App)),
  );
});

// Start the WebGL intro first; it is tiny and needs nothing from React.
import "./intro/boot";
import "./index.css";

const path = location.pathname.replace(/\/$/, "");
const labTitle = path === "/ghost-lab" ? "Ghost Lab"
  : path === "/mascot-lab" || location.hash === "#/mascot-lab" ? "Mascot Lab"
  : path === "/bot-lab" ? "Bot Lab" : null;
if (labTitle) document.title = `${labTitle} | Lavankit Dariwal`;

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

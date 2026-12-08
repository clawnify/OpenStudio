import { createRoot } from "react-dom/client";
import { App } from "./app";
import "@fontsource-variable/inter/wght.css";
import "./styles.css";

// Dual mode: an agent driving a browser passes ?agent or mode=agent, which
// turns on the 40px targets and always-visible node actions in styles.css.
const params = new URLSearchParams(window.location.search);
if (params.has("agent") || params.get("mode") === "agent") {
  document.documentElement.setAttribute("data-agent", "true");
}

createRoot(document.getElementById("app")!).render(<App />);

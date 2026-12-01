import { useEffect } from "react";

const DEFAULT_WIDGET_URL =
  "https://agent.shortyharris.com/webhook/widget?key=48125fd55deb4cfd8bdd5313b01b26a0";
const SCRIPT_ID = "sales-agent-script";

/**
 * Loads the third-party sales agent chat widget once, on the client, after hydration.
 * The widget adds its own button to <body> and tracks route changes itself,
 * so it must be rendered once at the app root, not per route.
 */
export function SalesAgentWidget() {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    const envUrl: unknown = import.meta.env["VITE_SALES_AGENT_WIDGET_URL"];
    script.src = typeof envUrl === "string" && envUrl ? envUrl : DEFAULT_WIDGET_URL;
    document.body.appendChild(script);
  }, []);

  return null;
}

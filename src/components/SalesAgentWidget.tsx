import { useEffect } from "react";

// Instay Homes' install snippet from the Shorty Harris sales agent.
const WIDGET_URL =
  "https://agent.shortyharris.com/webhook/widget?key=a22e14a23b90467e9442d178feb9bd82";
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
    script.src = WIDGET_URL;
    document.body.appendChild(script);
  }, []);

  return null;
}

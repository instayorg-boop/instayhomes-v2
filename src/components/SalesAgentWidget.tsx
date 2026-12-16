import { useEffect, type RefObject } from "react";

// Instay Homes' install snippet from the Shorty Harris sales agent.
const WIDGET_URL =
  "https://agent.shortyharris.com/webhook/widget?key=a22e14a23b90467e9442d178feb9bd82";
const SCRIPT_ID = "sales-agent-script";
// The widget renders into an open shadow root on this host element.
const HOST_ID = "sales-agent-widget";
const LIFT_STYLE_ID = "instay-sales-agent-lift";
// Set on <html> by useSalesAgentLift. Custom properties inherit into the shadow root.
const LIFT_VAR = "--sales-agent-lift";

// The widget hardcodes its button 24px and its teaser and panel 92px from the bottom.
// These rules add the lift on top. Phones (520px or less) get a full-screen panel, left alone.
const LIFT_CSS = `
.launcher{bottom:calc(24px + var(${LIFT_VAR}, 0px)) !important}
.teaser{bottom:calc(92px + var(${LIFT_VAR}, 0px)) !important}
@media (min-width:521px){.panel{bottom:calc(92px + var(${LIFT_VAR}, 0px)) !important}}
`;

function addLiftStyle(): boolean {
  const root = document.getElementById(HOST_ID)?.shadowRoot;
  if (!root) return false;
  if (!root.getElementById(LIFT_STYLE_ID)) {
    const style = document.createElement("style");
    style.id = LIFT_STYLE_ID;
    style.textContent = LIFT_CSS;
    root.appendChild(style);
  }
  return true;
}

/**
 * Loads the third-party sales agent chat widget once, on the client, after hydration.
 * The widget adds its own button to <body> and tracks route changes itself,
 * so it must be rendered once at the app root, not per route.
 */
export function SalesAgentWidget() {
  useEffect(() => {
    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.src = WIDGET_URL;
      document.body.appendChild(script);
    }

    // Let pages lift the widget's button above their own fixed bottom bars.
    if (addLiftStyle()) return;
    const observer = new MutationObserver(() => {
      if (addLiftStyle()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true });
    return () => observer.disconnect();
  }, []);

  return null;
}

/**
 * Lifts the chat button above a fixed bottom bar by the bar's height while the bar is
 * shown. A bar hidden with display:none measures 0, so the button drops back down.
 */
export function useSalesAgentLift(barRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const html = document.documentElement;
    const update = () => html.style.setProperty(LIFT_VAR, `${bar.offsetHeight}px`);
    update();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(bar);
    return () => {
      observer?.disconnect();
      html.style.removeProperty(LIFT_VAR);
    };
  }, [barRef]);
}

const HIDE_ATTR = "data-hide-sales-agent";
let hiders = 0;

/**
 * Hides the chat button and panel while a full-screen layer (video, photo viewer) is open. The
 * widget sits on a z-index near the browser maximum, so it can't be layered under; it's hidden.
 * Counted, so two open layers don't show it again when only one closes.
 */
export function useHideSalesAgent(hidden: boolean) {
  useEffect(() => {
    if (!hidden) return;
    const html = document.documentElement;
    hiders += 1;
    html.setAttribute(HIDE_ATTR, "");
    return () => {
      hiders = Math.max(0, hiders - 1);
      if (hiders === 0) html.removeAttribute(HIDE_ATTR);
    };
  }, [hidden]);
}

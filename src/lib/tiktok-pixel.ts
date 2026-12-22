/**
 * TikTok Pixel for the public site, so TikTok ads can aim at students who sign up and pay
 * and show ads again to visitors who left. It sits beside PostHog and changes nothing there.
 *
 * Privacy: no advanced matching. No email, phone or name is ever sent to TikTok, only the
 * page, the home id and the plan. Admin pages never load the pixel.
 *
 * Events (TikTok standard names):
 * - Page view on every public route change
 * - ViewContent on a listing page (content_id = home id)
 * - CompleteRegistration when a student creates an account
 * - InitiateCheckout when the payment screen shows a plan
 * - AddPaymentInfo when they press pay
 * - CompletePayment only after the payment is confirmed as succeeded
 */

/** Public pixel code from TikTok Events Manager. Not a secret: it ships in the page anyway. */
const DEFAULT_PIXEL_ID = "DCL321BC77U17LHR1280";

const rawPixelId: unknown = import.meta.env["VITE_PUBLIC_TIKTOK_PIXEL_ID"];
export const tiktokPixelId: string =
  typeof rawPixelId === "string" && rawPixelId.trim() ? rawPixelId.trim() : DEFAULT_PIXEL_ID;

/**
 * TikTok does not accept ZMW as an event currency, so kwacha values are sent in USD.
 * Roughly the Bank of Zambia rate in Dec 2026; only used to rank conversions by value.
 */
export const ZMW_PER_USD = 21.7;

type TtqProps = Record<string, unknown>;
type Ttq = {
  page: () => void;
  track: (event: string, props?: TtqProps, options?: { event_id?: string }) => void;
  load: (id: string) => void;
};

declare global {
  interface Window {
    ttq?: Ttq;
    TiktokAnalyticsObject?: string;
  }
}

let loaded = false;

/** True once the pixel script has been set up on this page. */
export function tiktokPixelReady() {
  return loaded && typeof window !== "undefined" && Boolean(window.ttq);
}

/** Loads TikTok's standard pixel base code once (it records the first page view itself). */
export function loadTiktokPixel(pixelId: string = tiktokPixelId) {
  if (loaded || typeof window === "undefined" || !pixelId) return false;
  loaded = true;
  /* eslint-disable */
  // TikTok's official base code, unchanged apart from formatting.
  (function (w: any, d: Document, t: string) {
    w.TiktokAnalyticsObject = t;
    var ttq = (w[t] = w[t] || []);
    ttq.methods = [
      "page",
      "track",
      "identify",
      "instances",
      "debug",
      "on",
      "off",
      "once",
      "ready",
      "alias",
      "group",
      "enableCookie",
      "disableCookie",
      "holdConsent",
      "revokeConsent",
      "grantConsent",
    ];
    ttq.setAndDefer = function (t: any, e: string) {
      t[e] = function () {
        t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
      };
    };
    for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.instance = function (t: string) {
      for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++)
        ttq.setAndDefer(e, ttq.methods[n]);
      return e;
    };
    ttq.load = function (e: string, n?: any) {
      var r = "https://analytics.tiktok.com/i18n/pixel/events.js",
        o = n && n.partner;
      ttq._i = ttq._i || {};
      ttq._i[e] = [];
      ttq._i[e]._u = r;
      ttq._t = ttq._t || {};
      ttq._t[e] = +new Date();
      ttq._o = ttq._o || {};
      ttq._o[e] = n || {};
      ttq._partner = ttq._partner || o;
      var s = d.createElement("script");
      s.type = "text/javascript";
      s.async = !0;
      s.src = r + "?sdkid=" + e + "&lib=" + t;
      var a = d.getElementsByTagName("script")[0];
      if (a && a.parentNode) a.parentNode.insertBefore(s, a);
      else d.head.appendChild(s);
    };
    ttq.load(pixelId);
    ttq.page();
  })(window, document, "ttq");
  /* eslint-enable */
  return true;
}

/** Records a page view after a client-side route change. */
export function tiktokPageView() {
  if (!tiktokPixelReady()) return;
  try {
    window.ttq?.page();
  } catch {
    // Tracking must never break the page.
  }
}

/** Sends one standard event. Silently does nothing when the pixel is off. */
export function tiktokTrack(event: string, props: TtqProps = {}, eventId?: string) {
  if (!tiktokPixelReady()) return;
  try {
    window.ttq?.track(event, props, eventId ? { event_id: eventId } : undefined);
  } catch {
    // Tracking must never break the page.
  }
}

/** Turns a plan price ("K199", "K179", "$50") into a USD value for TikTok. */
export function planValueUsd(price: string, currency: string): number | null {
  const amount = Number(price.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (currency === "USD") return Math.round(amount * 100) / 100;
  if (currency === "ZMW") return Math.round((amount / ZMW_PER_USD) * 100) / 100;
  return null;
}

/** The event properties for a plan, with value in USD when it can be worked out. */
export function planEventProps(plan: {
  id: string;
  name: string;
  price: string;
  currency: string;
}): TtqProps {
  const value = planValueUsd(plan.price, plan.currency);
  return {
    contents: [{ content_id: plan.id, content_type: "product", content_name: plan.name }],
    content_type: "product",
    ...(value !== null ? { value, currency: "USD" } : {}),
  };
}

import { act } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LaunchCountdown,
  useLaunchClock,
  usePaymentsCountdown,
} from "@/components/launch-countdown";
import { LAUNCH_AT } from "@/lib/launch";

function Countdown() {
  return <LaunchCountdown now={useLaunchClock()} />;
}

describe("launch countdown", () => {
  let root: Root | undefined;
  afterEach(() => {
    act(() => root?.unmount());
    root = undefined;
    vi.useRealTimers();
  });

  it("hydrates without a mismatch when the browser's clock is later than the server's", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(LAUNCH_AT - 10_000);
    const html = renderToString(<Countdown />);
    expect(html).toContain("--");

    // The browser hydrates a second and a half after the server rendered.
    vi.setSystemTime(LAUNCH_AT - 8_500);
    const container = document.createElement("div");
    container.innerHTML = html;
    const errors: unknown[] = [];
    await act(async () => {
      root = hydrateRoot(container, <Countdown />, {
        onRecoverableError: (error) => errors.push(error),
      });
    });

    expect(errors).toEqual([]);
    // Once hydrated, it shows the real time left: 8 seconds.
    expect(container.textContent).toContain("08");
  });

  it("keeps payments paused with a countdown until 17:00, then opens them", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(LAUNCH_AT - 3_725_000);
    const html = renderToString(<PayButton />);
    // The server can't know the browser's clock, so it renders the open state.
    expect(html).toContain("Pay now");

    const container = document.createElement("div");
    container.innerHTML = html;
    const errors: unknown[] = [];
    await act(async () => {
      root = hydrateRoot(container, <PayButton />, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    expect(errors).toEqual([]);
    expect(container.textContent).toBe("Opens at 17:00 · 01:02:05");
    expect(container.querySelector("button")?.disabled).toBe(true);
  });

  it("shows no countdown once payments are open", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(LAUNCH_AT + 1_000);
    const container = document.createElement("div");
    container.innerHTML = renderToString(<PayButton />);
    await act(async () => {
      root = hydrateRoot(container, <PayButton />);
    });
    expect(container.textContent).toBe("Pay now");
    expect(container.querySelector("button")?.disabled).toBe(false);
  });
});

function PayButton() {
  const payments = usePaymentsCountdown();
  return (
    <button disabled={payments.paused}>
      {payments.paused ? `Opens at 17:00 · ${payments.label}` : "Pay now"}
    </button>
  );
}

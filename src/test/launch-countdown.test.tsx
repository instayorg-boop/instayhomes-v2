import { act } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LaunchCountdown, useLaunchClock } from "@/components/launch-countdown";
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
});

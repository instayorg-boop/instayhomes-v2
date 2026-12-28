import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useContactLandlord } from "@/components/contact-landlord";
import { MessagedLandlords } from "@/components/welcome-back";
import { isFullyBooked, seedCatalogForTests, type Home } from "@/lib/homes";
import { fixtureHome } from "./fixtures/homes";

const { navigate, plan } = vi.hoisted(() => ({
  navigate: vi.fn(),
  plan: { current: null as unknown },
}));
vi.mock("@posthog/react", () => ({ usePostHog: () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  Link: ({ children }: { children: ReactNode }) => <a href="/listing">{children}</a>,
}));
vi.mock("@/lib/plus", async (original) => ({
  ...(await original<typeof import("@/lib/plus")>()),
  usePlus: () => plan.current,
}));

const withSpaces = (spaces: number): Home => ({
  ...fixtureHome,
  rooms: fixtureHome.rooms.map((room) => ({ ...room, availableRooms: spaces })),
});

const openSheet = (home: Home, room: Home["rooms"][number] | null = null) => {
  const { result } = renderHook(() => useContactLandlord(home));
  act(() => result.current.contact(room));
  return (result.current.sheet.props.sheet as { kind: string } | null)?.kind;
};

beforeEach(() => {
  navigate.mockClear();
  plan.current = { id: "plus" };
});
afterEach(cleanup);

describe("contacting the landlord of a full home", () => {
  it("counts a home as full only when it has rooms and all are taken", () => {
    expect(isFullyBooked(withSpaces(0))).toBe(true);
    expect(isFullyBooked(withSpaces(1))).toBe(false);
    expect(isFullyBooked({ ...fixtureHome, rooms: [] })).toBe(false);
  });

  it("is blocked for someone with a plan, and works when there is space", () => {
    expect(openSheet(withSpaces(0))).toBe("full");
    expect(openSheet(withSpaces(2))).not.toBe("full");
  });

  it("is blocked for a full room in a home that still has space", () => {
    const home = withSpaces(2);
    expect(openSheet(home, { ...home.rooms[0]!, availableRooms: 0 })).toBe("full");
  });

  it("says why and offers other homes, with no way to reach the landlord", () => {
    const { result } = renderHook(() => useContactLandlord(withSpaces(0)));
    act(() => result.current.contact(null));
    render(result.current.sheet);
    expect(screen.getByText("This home is fully booked")).toBeInTheDocument();
    expect(screen.getByText("See other homes")).toBeInTheDocument();
    expect(document.querySelector('a[href^="tel:"], a[href*="wa.me"]')).toBeNull();
  });

  it("does not send someone without a plan to pay for a full home", () => {
    plan.current = null;
    openSheet(withSpaces(0));
    expect(navigate).not.toHaveBeenCalled();
    openSheet(withSpaces(2));
    expect(navigate).toHaveBeenCalledOnce();
  });

  it("removes the message-again button once the home is full", () => {
    const contacted = [{ homeId: fixtureHome.id, at: Date.now() }] as never;
    seedCatalogForTests([withSpaces(2)]);
    const { unmount } = render(<MessagedLandlords contacted={contacted} />);
    expect(screen.queryByLabelText(/again on WhatsApp|^Call /)).not.toBeNull();
    unmount();
    seedCatalogForTests([withSpaces(0)]);
    render(<MessagedLandlords contacted={contacted} />);
    expect(screen.queryByLabelText(/again on WhatsApp|^Call /)).toBeNull();
    expect(screen.getByText("Fully booked")).toBeInTheDocument();
  });
});

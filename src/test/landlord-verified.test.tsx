import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children?: unknown }) => <a href="#">{children as never}</a>,
}));
import { HomeCard } from "@/components/home-card";
import { homeCard } from "@/lib/homes";
import { cityAndCount, listingCount, matchUniversities, universityById } from "@/lib/universities";
import { fixtureHome as defaultHome } from "./fixtures/homes";

function renderWithQueryClient(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(children, { wrapper });
}

function renderHomeCard(card: ReturnType<typeof homeCard>) {
  return renderWithQueryClient(<HomeCard card={card} />);
}
describe("Verified landlord badge", () => {
  it("maps landlordVerified onto the card, missing meaning not verified", () => {
    expect(homeCard(defaultHome).landlordVerified).toBe(true);
    const { landlordVerified: _omit, ...unverified } = defaultHome;
    expect(homeCard(unverified).landlordVerified).toBeUndefined();
  });

  it("shows the badge only when the landlord is verified", () => {
    const base = homeCard(defaultHome);
    const { rerender } = renderHomeCard({ ...base, landlordVerified: true });
    expect(screen.queryByText(/Verified landlord/)).not.toBeNull();
    rerender(<HomeCard card={{ ...base, landlordVerified: false }} />);
    expect(screen.queryByText(/Verified landlord/)).toBeNull();
    const { landlordVerified: _omit, ...noFlag } = base;
    rerender(<HomeCard card={noFlag} />);
    expect(screen.queryByText(/Verified landlord/)).toBeNull();
  });
});

describe("Home listing card details", () => {
  it("shows location, property type and an explicit details action", () => {
    const card = homeCard(defaultHome);
    renderHomeCard(card);

    expect(screen.getByText(card.area)).toHaveClass("wrap-anywhere");
    expect(screen.getByText(card.type)).toHaveClass("wrap-anywhere");
    expect(screen.getByRole("link", { name: /view details/i })).toBeInTheDocument();
  });

  it("prioritizes the first visible result image and keeps later images lazy", () => {
    const card = homeCard(defaultHome);
    renderWithQueryClient(
      <>
        <HomeCard card={card} priority />
        <HomeCard card={{ ...card, id: "another-home" }} />
      </>,
    );

    const images = screen.getAllByRole("img", { name: card.title });
    expect(images[0]).toHaveAttribute("loading", "eager");
    expect(images[0]).toHaveAttribute("fetchpriority", "high");
    expect(images[1]).toHaveAttribute("loading", "lazy");
  });
});

describe("University listing counts", () => {
  it("formats counts, and shows nothing when they are unknown", () => {
    // No universities ship with the app: with none loaded, lookups are simply empty.
    expect(matchUniversities("")).toEqual([]);
    expect(universityById("unza")).toBeNull();
    expect(listingCount(undefined)).toBe("");
    expect(cityAndCount({ city: "Lusaka" })).toBe("Lusaka");
    expect(cityAndCount({ city: "Lusaka", listings: 0 })).toBe("Lusaka · No listings yet");
    expect(cityAndCount({ city: "Lusaka", listings: 3 })).toBe("Lusaka · 3 listings");
  });
});

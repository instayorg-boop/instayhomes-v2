import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render as renderPlain } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeaturedHomeCard } from "@/components/featured-home-card";
import { HomeCard } from "@/components/home-card";
import { homeCard, homeCardNear } from "@/lib/homes";
import { fixtureHome } from "./fixtures/homes";

vi.mock("@posthog/react", () => ({ usePostHog: () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/listing">{children}</a>,
}));
afterEach(cleanup);

const render = (ui: ReactElement) =>
  renderPlain(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

const home = {
  ...fixtureHome,
  featured: true,
  universities: [
    { id: "unza", distance: "1.1 km", campusName: "Great East Road" },
    { id: "unilus", distance: "1.5 km", campusName: "Mass Media (Alick Nkata Rd)" },
    { id: "zcas", distance: "4.9 km", campusName: "ZCAS SOCTAS ( Ibex Hill Campus )" },
  ],
  campuses: [
    { id: "mass", universityId: "unilus", name: "Mass Media (Alick Nkata Rd)", distance: "1.5 km" },
    { id: "leopards", universityId: "unilus", name: "Leopards Hill", distance: "6.8 km" },
  ],
};
const unilus = { id: "unilus", short: "UNILUS" };

describe("card distance in a university search", () => {
  it("is to the searched university, not the closest one", () => {
    expect(homeCardNear(home, unilus).near).toEqual({
      name: "UNILUS Mass Media",
      distance: "1.5 km",
    });
  });
  it("is to the picked campus", () => {
    expect(homeCardNear(home, unilus, "leopards").near).toEqual({
      name: "UNILUS Leopards Hill",
      distance: "6.8 km",
    });
  });
  it("does not repeat a university already in its campus name", () => {
    expect(homeCardNear(home, { id: "zcas", short: "ZCAS" }).near?.name).toBe("ZCAS SOCTAS");
  });
  it("is left out without a university search or a link to it", () => {
    expect(homeCard(home).near).toBeUndefined();
    expect(homeCardNear(home, { id: "cbu", short: "CBU" }).near).toBeUndefined();
  });
  it("shows on both kinds of card with the travel time", () => {
    const text = (ui: ReactElement) => render(ui).container.textContent;
    expect(text(<FeaturedHomeCard card={homeCardNear(home, unilus, "leopards")} />)).toContain(
      "6.8 km to UNILUS Leopards Hill · ~15 min by car",
    );
    expect(text(<HomeCard card={homeCardNear(home, unilus)} />)).toContain(
      "1.5 km to UNILUS Mass Media · ~18 min walk",
    );
    expect(text(<HomeCard card={homeCard(home)} />)).not.toContain(" km to ");
  });
});

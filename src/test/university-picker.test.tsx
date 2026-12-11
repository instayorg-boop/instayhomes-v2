import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UniversityPicker } from "@/components/university-picker";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock("@/lib/universities", () => {
  const universities = [
    {
      id: "cavendish",
      short: "CUZ",
      name: "Cavendish University Zambia",
      city: "Lusaka",
      logo: "",
      listings: 5,
    },
    {
      id: "dmi",
      short: "DMI",
      name: "DMI-St. Eugene University",
      city: "Lusaka",
      logo: "",
      listings: 0,
    },
    {
      id: "unilus",
      short: "UNILUS",
      name: "University of Lusaka",
      city: "Lusaka",
      logo: "",
      listings: 9,
    },
    {
      id: "unza",
      short: "UNZA",
      name: "University of Zambia",
      city: "Lusaka",
      logo: "",
      listings: 3,
    },
    { id: "zcas", short: "ZCAS", name: "ZCAS University", city: "Lusaka", logo: "", listings: 3 },
  ];

  return {
    cityAndCount: (university: (typeof universities)[number]) =>
      `${university.city} · ${
        university.listings ? `${university.listings} listings` : "No listings yet"
      }`,
    matchUniversities: (query: string, list: typeof universities) => {
      const term = query.trim().toLowerCase();
      return list.filter((university) =>
        [university.name, university.short, university.city].some((value) =>
          value.toLowerCase().includes(term),
        ),
      );
    },
    sortUniversitiesByListings: (list: typeof universities) =>
      [...list].sort((a, b) => (b.listings ?? 0) - (a.listings ?? 0)),
    useUniversitiesStatus: () => ({ universities, ready: true }),
  };
});

describe("UniversityPicker", () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("orders universities by listing count, highest first, preserving ties", () => {
    render(<UniversityPicker open onOpenChange={vi.fn()} initialQuery="" onPick={vi.fn()} />);

    const options = screen.getAllByRole("option");
    const names = [
      "University of Lusaka",
      "Cavendish University Zambia",
      "University of Zambia",
      "ZCAS University",
      "DMI-St. Eugene University",
    ];

    expect(
      names.map((name) => options.findIndex((option) => option.textContent?.includes(name))),
    ).toEqual([0, 1, 2, 3, 4]);
  });

  it("offers a homes search when the typed text has no university match", () => {
    const onSearchText = vi.fn();
    render(
      <UniversityPicker
        open
        onOpenChange={vi.fn()}
        initialQuery="Woodlands"
        onPick={vi.fn()}
        onSearchText={onSearchText}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Search homes for “Woodlands”/ }));
    expect(onSearchText).toHaveBeenCalledWith("Woodlands");
  });
});

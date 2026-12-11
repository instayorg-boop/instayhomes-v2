import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FilterSidebar } from "@/components/search-filters";

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

describe("FilterSidebar", () => {
  it("opens only Room type by default and switches to one section at a time", () => {
    render(<FilterSidebar filters={{}} onChange={vi.fn()} />);

    const gender = screen.getByRole("button", { name: "Gender" });
    const price = screen.getByRole("button", { name: "Price" });
    const roomType = screen.getByRole("button", { name: "Room type" });
    const homeType = screen.getByRole("button", { name: "Home type" });

    expect(roomType).toHaveAttribute("aria-expanded", "true");
    expect(gender).toHaveAttribute("aria-expanded", "false");
    expect(price).toHaveAttribute("aria-expanded", "false");
    expect(homeType).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(price);

    expect(price).toHaveAttribute("aria-expanded", "true");
    expect(roomType).toHaveAttribute("aria-expanded", "false");
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Availability } from "@/components/availability";

describe("Availability", () => {
  it("shows a singular bed count when one space remains", () => {
    render(<Availability available="Available now" left={1} />);
    expect(screen.getByText(/1 bed left/)).toBeInTheDocument();
  });

  it("shows plural bed counts when multiple spaces remain", () => {
    render(<Availability available="Available now" left={2} />);
    expect(screen.getByText(/2 beds left/)).toBeInTheDocument();
  });
});

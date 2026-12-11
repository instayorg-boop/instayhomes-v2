import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TenantProtectionLink } from "@/components/tenant-protection";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    to: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

describe("TenantProtectionLink", () => {
  it("opens the money-back promise card when clicked", async () => {
    render(<TenantProtectionLink>Money-back Promise</TenantProtectionLink>);
    fireEvent.click(screen.getByRole("button", { name: "Money-back Promise" }));

    expect(await screen.findByRole("dialog")).toBeVisible();
    expect(screen.getByText("Money back if it's fake, taken or not as shown")).toBeVisible();
  });
});

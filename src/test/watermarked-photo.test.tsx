import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WatermarkedPhoto } from "@/components/watermarked-photo";

describe("WatermarkedPhoto", () => {
  it("adds the logo mark and prevents context-menu and drag saving", () => {
    const { container } = render(
      <WatermarkedPhoto src="/listing.jpg" alt="Listing photo" className="size-full" />,
    );
    const photo = screen.getByAltText("Listing photo");
    const contextMenu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    const drag = new Event("dragstart", { bubbles: true, cancelable: true });

    photo.dispatchEvent(contextMenu);
    photo.dispatchEvent(drag);

    expect(container.querySelector("img[aria-hidden='true']")).toBeInTheDocument();
    expect(container.querySelector("span[aria-hidden='true']")?.textContent).toContain(
      "Instayhomes",
    );
    expect(photo).toHaveAttribute("draggable", "false");
    expect(contextMenu.defaultPrevented).toBe(true);
    expect(drag.defaultPrevented).toBe(true);
  });
});

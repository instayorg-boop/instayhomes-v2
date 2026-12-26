import { describe, expect, it } from "vitest";
import { NOT_FOUND_HEADER, applyNotFoundStatus } from "@/lib/not-found-header";
import { isFileNameAlt, photoAlt } from "@/lib/photo-alt";
import { oldSiteRedirect } from "@/lib/university-pages";

const to = (path: string) => oldSiteRedirect(`https://instayhomes.com${path}`);

describe("Addresses from the previous site", () => {
  it.each([
    ["/university/unza", "/student-accommodation/unza"],
    ["/university/UNILUS/?src=x", "/student-accommodation/unilus?src=x"],
    ["/university", "/universities"],
    ["/landlord", "/landlords"],
    ["/faq", "/help"],
    ["/listings/campus-haven?src=x", "/listing?src=x&home=campus-haven"],
  ])("%s goes to %s", (from, target) => expect(to(from)).toBe(target));

  it.each([
    "/",
    "/landlords",
    "/universities",
    "/help",
    "/listing?home=campus-haven",
    "/student-accommodation/unza",
    "/admin/listings/campus-haven",
    "/university/%E0%A4%A",
    // An old listing id with no home any more stays a 404.
    "/listings/fb48337e-1e20-4df2-98e2-b18f62f2787b",
  ])("leaves %s alone", (path) => expect(to(path)).toBeNull());
});

describe("Photo descriptions", () => {
  it.each([
    "",
    "  ",
    "WhatsApp Image 2026-12-16 at 10.35.48 (1)",
    "General - 01",
    "Room - 04",
    "photo (2)",
    "IMG_1002",
    "PXL_20261216_103548123",
    "dg_1605",
    "Gemini_Generated_Image_136fa14916e4e7b1 (1)",
    "fb48337e-1e20-4df2-98e2-b18f62f2787b",
    "20261216 (3)",
    "bedroom.jpg",
  ])("treats %j as a file name", (alt) => expect(isFileNameAlt(alt)).toBe(true));

  it.each([
    "single room",
    "Kitchen",
    "Room 101 with two desks",
    "Modern Bedroom with Two Patterned Beds",
    "4 sharing room with bunk beds",
  ])("keeps %j", (alt) => expect(isFileNameAlt(alt)).toBe(false));

  it("describes a photo from the listing only when it has no text of its own", () => {
    const fallback = "2 Sharing Room at Campus Haven, Silverest";
    expect(photoAlt("Room - 01", fallback, 0)).toBe(`${fallback}, photo 1`);
    expect(photoAlt(" Kitchen ", fallback, 2)).toBe("Kitchen");
  });
});

describe("Pages for something that doesn't exist", () => {
  const page = (status: number, marked: boolean) =>
    new Response("page", { status, headers: marked ? { [NOT_FOUND_HEADER]: "1" } : {} });

  it("sends a marked page as 404 with its content and without the marker", async () => {
    const response = applyNotFoundStatus(page(200, true));
    expect(response.status).toBe(404);
    expect(response.headers.has(NOT_FOUND_HEADER)).toBe(false);
    expect(await response.text()).toBe("page");
  });

  it("leaves other pages and errors alone", () => {
    expect(applyNotFoundStatus(page(200, false)).status).toBe(200);
    expect(applyNotFoundStatus(page(500, true)).status).toBe(500);
  });
});

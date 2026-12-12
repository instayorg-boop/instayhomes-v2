import { describe, expect, it } from "vitest";
import { Route } from "@/routes/__root";

type Meta = { name?: string; content?: string };

describe("root head", () => {
  it("stops iOS Safari from turning numbers into links before hydration", () => {
    const head = Route.options.head as unknown as () => { meta: Meta[] };
    const tag = head().meta.find((m) => m.name === "format-detection");
    expect(tag?.content).toContain("telephone=no");
    expect(tag?.content).toContain("date=no");
  });
});

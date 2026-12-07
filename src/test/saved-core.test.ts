import { describe, expect, it, vi } from "vitest";
import { applySaved, mergeSavedIds, optimistic, partitionMerge } from "@/lib/saved-core";

describe("applySaved", () => {
  it("adds newest first without duplicates and removes", () => {
    expect(applySaved(["a", "b"], "c", true)).toEqual(["c", "a", "b"]);
    expect(applySaved(["a", "b"], "b", true)).toEqual(["b", "a"]);
    expect(applySaved(["a", "b"], "a", false)).toEqual(["b"]);
    expect(applySaved(["a"], "z", false)).toEqual(["a"]);
  });
});

describe("mergeSavedIds", () => {
  it("dedupes, keeps account order first and drops junk", () => {
    expect(mergeSavedIds(["a", "b"], ["b", "c", "", 4, null, "c"])).toEqual(["a", "b", "c"]);
    expect(mergeSavedIds([], [])).toEqual([]);
  });
});

describe("partitionMerge", () => {
  it("separates saved, missing-listing and retryable ids", () => {
    expect(
      partitionMerge([
        { id: "a", error: null },
        { id: "b", error: { code: "23503" } },
        { id: "c", error: { code: "08006" } },
      ]),
    ).toEqual({ merged: ["a"], invalid: ["b"], retry: ["c"] });
  });
});

describe("optimistic", () => {
  it("applies and keeps the change on success", async () => {
    const apply = vi.fn();
    const rollback = vi.fn();
    expect(await optimistic(apply, async () => null, rollback)).toBeNull();
    expect(apply).toHaveBeenCalledOnce();
    expect(rollback).not.toHaveBeenCalled();
  });
  it("rolls back on an error result or a thrown error", async () => {
    const rollback = vi.fn();
    expect(await optimistic(vi.fn(), async () => ({ message: "nope" }), rollback)).toBe("nope");
    expect(
      await optimistic(
        vi.fn(),
        async () => {
          throw new Error("offline");
        },
        rollback,
      ),
    ).toBe("offline");
    expect(rollback).toHaveBeenCalledTimes(2);
  });
});

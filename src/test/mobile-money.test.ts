import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { textableNumber } from "@/lib/launch-sms";
import { isMobileNumber, networkOf } from "@/lib/mobile-money";

// The server's copy of the rules, read from its source (the file itself only runs in Deno).
const source = readFileSync("supabase/functions/_shared/core.ts", "utf8");
const body = source
  .slice(source.indexOf("export function parsePhone"))
  .split("\n}\n")[0]!
  .replace(/export function parsePhone\([^)]*\) \{/, "")
  .replace(": Record<string, string>", "");
const parsePhone = new Function("input", "chosen", body) as (
  input: string,
  chosen?: unknown,
) => { local: string; operator: string } | null;

describe("Zambian mobile money numbers", () => {
  it.each([
    ["570190173", "airtel"],
    ["0570190173", "airtel"],
    ["+260 57 019 0173", "airtel"],
    ["0561234567", "mtn"],
    ["0551234567", "zamtel"],
    ["0971234567", "airtel"],
    ["0771234567", "airtel"],
    ["0961234567", "mtn"],
    ["0761234567", "mtn"],
    ["0951234567", "zamtel"],
    ["0751234567", "zamtel"],
  ])("%s is %s in the browser and on the server", (phone, network) => {
    expect(isMobileNumber(phone)).toBe(true);
    expect(networkOf(phone)).toBe(network);
    expect(parsePhone(phone)?.operator).toBe(network);
    expect(textableNumber(phone)).toMatch(/^\+260[579]\d{8}$/);
  });

  it("asks for the network when the range is new, and the server uses the answer", () => {
    expect(isMobileNumber("0581234567")).toBe(true);
    expect(networkOf("0581234567")).toBeNull();
    expect(parsePhone("0581234567")).toBeNull();
    expect(parsePhone("0581234567", "bitcoin")).toBeNull();
    expect(parsePhone("0581234567", "mtn")).toEqual({ local: "0581234567", operator: "mtn" });
  });

  it("never lets a picked network override one we know", () => {
    expect(parsePhone("0570190173", "mtn")?.operator).toBe("airtel");
  });

  it.each(["0211234567", "57019017", "5701901733", ""])("refuses %s", (phone) => {
    expect(isMobileNumber(phone)).toBe(false);
    expect(parsePhone(phone, "mtn")).toBeNull();
  });

  it.each([
    ["570190173", "+260570190173"],
    ["+260570190173", "+260570190173"],
    ["+260 0570190173", "+260570190173"],
    ["260 097 123 4567", "+260971234567"],
    ["+243992624300", "+243992624300"],
    ["00243992624300", "+243992624300"],
    ["0211234567", null],
    ["+26057019017", null],
  ])("signing up with %s saves %s", (typed, saved) => {
    expect(textableNumber(typed)).toBe(saved);
  });
});

import { describe, it, expect } from "vitest";
import {
  MIN_ROUNDS,
  MAX_ROUNDS,
  getRoundsErrorMessage,
  parseCustomRounds,
} from "@/lib/rounds";

describe("parseCustomRounds", () => {
  it("accepts whole decimal counts within 1..20 including boundaries", () => {
    expect(parseCustomRounds("1")).toEqual({ ok: true, value: 1 });
    expect(parseCustomRounds("3")).toEqual({ ok: true, value: 3 });
    expect(parseCustomRounds("10")).toEqual({ ok: true, value: 10 });
    expect(parseCustomRounds("20")).toEqual({ ok: true, value: 20 });
    expect(parseCustomRounds(" 12 ")).toEqual({ ok: true, value: 12 });
  });

  it("rejects empty and whitespace-only drafts", () => {
    expect(parseCustomRounds("")).toEqual({ ok: false, error: "empty" });
    expect(parseCustomRounds("   ")).toEqual({ ok: false, error: "empty" });
  });

  it("rejects out-of-range boundary values", () => {
    expect(parseCustomRounds("0")).toEqual({ ok: false, error: "out_of_range" });
    expect(parseCustomRounds("21")).toEqual({
      ok: false,
      error: "out_of_range",
    });
    expect(parseCustomRounds("100")).toEqual({
      ok: false,
      error: "out_of_range",
    });
    expect(parseCustomRounds("9999999999999999999999")).toEqual({
      ok: false,
      error: "out_of_range",
    });
  });

  it("rejects fractional inputs instead of truncating them", () => {
    expect(parseCustomRounds("1.5")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("3.0")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("1.")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds(".5")).toEqual({
      ok: false,
      error: "not_integer",
    });
  });

  it("rejects exponent inputs instead of truncating them", () => {
    expect(parseCustomRounds("1e1")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("1E1")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("2e0")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("1e+1")).toEqual({
      ok: false,
      error: "not_integer",
    });
  });

  it("rejects negative, signed, and non-decimal inputs", () => {
    expect(parseCustomRounds("-1")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("+5")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("abc")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("5a")).toEqual({
      ok: false,
      error: "not_integer",
    });
    expect(parseCustomRounds("0x10")).toEqual({
      ok: false,
      error: "not_integer",
    });
  });
});

describe("getRoundsErrorMessage", () => {
  it("returns clear feedback mentioning the allowed range for every error type", () => {
    const rangeText = `${MIN_ROUNDS}-${MAX_ROUNDS}`;
    expect(getRoundsErrorMessage("empty")).toContain(rangeText);
    expect(getRoundsErrorMessage("not_integer")).toContain(rangeText);
    expect(getRoundsErrorMessage("out_of_range")).toContain(rangeText);
  });
});

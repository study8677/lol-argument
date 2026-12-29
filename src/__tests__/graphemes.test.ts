import { describe, it, expect, vi } from "vitest";
import { countGraphemes } from "@/lib/text";

describe("countGraphemes", () => {
  it("counts empty input as zero", () => {
    expect(countGraphemes("")).toBe(0);
  });

  it("counts ordinary Chinese characters", () => {
    expect(countGraphemes("你好")).toBe(2);
    expect(countGraphemes("这是一个观点")).toBe(6);
    expect(countGraphemes("你好，世界！")).toBe(6);
  });

  it("counts supplementary characters as one each", () => {
    expect("𠮷".length).toBe(2);
    expect(countGraphemes("𠮷")).toBe(1);
    expect(countGraphemes("𠮷𠮷")).toBe(2);
    expect(countGraphemes("A𠮷B")).toBe(3);
  });

  it("counts combining marks with their base character", () => {
    expect(countGraphemes("e\u0301")).toBe(1);
    expect(countGraphemes("cafe\u0301")).toBe(4);
    expect(countGraphemes("\u0301")).toBe(1);
  });

  it("counts emoji with skin tone modifiers as one each", () => {
    expect("👍🏽".length).toBe(4);
    expect(countGraphemes("👍🏽")).toBe(1);
    expect(countGraphemes("👍🏽👍")).toBe(2);
  });

  it("counts emoji joined by zero-width joiners as one each", () => {
    expect("👩‍💻".length).toBe(5);
    expect(countGraphemes("👩‍💻")).toBe(1);
    expect(countGraphemes("👨‍👩‍👧‍👦")).toBe(1);
    expect(countGraphemes("flag 🇨🇳")).toBe(6);
  });

  it("counts mixed text by grapheme cluster", () => {
    const text = "你好𠮷👍🏽👩‍💻e\u0301";
    expect(text.length).toBe(15);
    expect(countGraphemes(text)).toBe(6);
  });

  it("falls back to code points when Intl.Segmenter is unavailable", async () => {
    const original = Intl.Segmenter;
    Object.defineProperty(Intl, "Segmenter", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    try {
      vi.resetModules();
      const { countGraphemes: fallback } = await import("@/lib/text");
      expect(fallback("")).toBe(0);
      expect(fallback("你好")).toBe(2);
      expect(fallback("𠮷")).toBe(1);
      expect(fallback("👍🏽")).toBe(2);
    } finally {
      Object.defineProperty(Intl, "Segmenter", {
        configurable: true,
        writable: true,
        value: original,
      });
      vi.resetModules();
    }
  });
});

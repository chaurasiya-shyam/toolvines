import { describe, it, expect } from "vitest";
import { recognizeRecipe, convertLand } from "./recipes";
import { dictionary } from "./dictionary";
describe("local work recipes", () => {
  it("recognizes Hindi with Devanagari digits, Roman Hindi and English", () => {
    expect(recognizeRecipe("फोटो ५० केबी ३००×४००")).toEqual({
      kind: "image",
      maxKb: 50,
      width: 300,
      height: 400,
    });
    expect(recognizeRecipe("photo 50 KB 300x400")).toEqual({
      kind: "image",
      maxKb: 50,
      width: 300,
      height: 400,
    });
    expect(recognizeRecipe("aavedan")).toEqual({ kind: "application" });
    expect(recognizeRecipe("बीघा से वर्ग मीटर")).toEqual({ kind: "land" });
  });
  it("rejects ambiguous or out-of-bounds commands and unknown actions", () => {
    for (const text of [
      "photo 20 kb 40 kb",
      "photo 0 kb",
      "photo 1.5 kb",
      "photo 2 MB",
      "photo minimum 50 KB",
      "photo 8192x8192",
      "submit https://example.com",
      "photo 20KB; rm",
      "weather",
      "a".repeat(161),
    ])
      expect(recognizeRecipe(text)).toBeNull();
  });
  it("does not guess bigha/biswa conversion", () => {
    expect(() => convertLand(1, "bigha", "m2", NaN, NaN)).toThrow();
    expect(convertLand(2, "bigha", "m2", 2500, NaN)).toBe(5000);
    expect(convertLand(1, "biswa", "m2", 2500, 20)).toBe(125);
    expect(convertLand(1, "acre", "m2", NaN, NaN)).toBeCloseTo(4046.8564224);
    expect(() => convertLand(-1, "acre", "m2", 0, 0)).toThrow();
  });
  it("has matching dictionary coverage", () => {
    expect(Object.keys(dictionary.hi).sort()).toEqual(
      Object.keys(dictionary.en).sort(),
    );
    expect(Object.keys(dictionary.hi.units).sort()).toEqual(
      Object.keys(dictionary.en.units).sort(),
    );
  });
});

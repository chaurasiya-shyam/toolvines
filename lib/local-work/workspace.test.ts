import { describe, it, expect } from "vitest";
import { routeWorkspace } from "./workspace";
import { age, calculate } from "./calculators";
import { normalizeRange, validatePdfSelection } from "./pdf";
describe("expanded local workspace", () => {
  it("routes PDF and calculator commands locally", () => {
    expect(routeWorkspace("फोटो से पीडीएफ")).toEqual({
      kind: "pdf",
      task: "photos",
    });
    expect(routeWorkspace("पीडीएफ पन्ने निकालो")).toEqual({
      kind: "pdf",
      task: "extract",
    });
    expect(routeWorkspace("PDF जोड़ें")).toEqual({
      kind: "pdf",
      task: "merge",
    });
    expect(routeWorkspace("उम्र")).toEqual({ kind: "calculator", task: "age" });
    expect(routeWorkspace("GST")).toEqual({ kind: "calculator", task: "gst" });
    expect(routeWorkspace("EMI")).toEqual({ kind: "calculator", task: "emi" });
    expect(routeWorkspace("https://example.com/pdf")).toBeNull();
  });
  it("checks common calculator edge cases without a network", () => {
    expect(calculate("gst", 1000, 18)).toBe(1180);
    expect(calculate("emi", 12000, 0, 12)).toBe(1000);
    expect(calculate("emi", 100000, 10, 12)).toBeCloseTo(8791.59, 1);
    expect(() => calculate("gst", 100, 101)).toThrow();
    expect(() => calculate("emi", 100, 10, 0)).toThrow();
    expect(age("2000-12-29", new Date(2026, 11, 28))).toBe(25);
    expect(age("2000-12-28", new Date(2026, 11, 28))).toBe(26);
    expect(() => age("2001-02-29")).toThrow();
  });
  it("normalizes Devanagari ranges; limits and invalid patterns rejected", () => {
    expect(normalizeRange("१-३, ५")).toBe("1-3,5");
    expect(() =>
      validatePdfSelection("merge", [new Blob(["a"])], ""),
    ).toThrow();
    expect(() =>
      validatePdfSelection("extract", [new Blob(["a"])], "1--2"),
    ).toThrow();
    expect(() => validatePdfSelection("photos", [new Blob([])], "")).toThrow();
    expect(() =>
      validatePdfSelection("extract", [new Blob(["a"])], "1,2"),
    ).not.toThrow();
    // Phone photos are re-encoded first, so originals above the 12 MiB PDF cap are accepted.
    const photo = { size: 15 * 1024 * 1024 } as Blob;
    expect(() => validatePdfSelection("photos", [photo, photo], "")).not.toThrow();
    expect(() => validatePdfSelection("merge", [photo, photo], "")).toThrow();
    expect(() =>
      validatePdfSelection("photos", [{ size: 21 * 1024 * 1024 } as Blob], ""),
    ).toThrow();
  });
});

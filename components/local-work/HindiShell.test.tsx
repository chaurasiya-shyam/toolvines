import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { englishReturnHref } from "./LanguageMenu";
import { setUnsavedWork } from "@/lib/local-work/unsaved";
import { HindiNavbar, HindiFooter, HindiDocumentLanguage } from "./HindiShell";
afterEach(() => {
  vi.restoreAllMocks();
  setUnsavedWork(false);
});
describe("Hindi shell", () => {
  it("uses localized navigation with help, language and explicit English fallback", () => {
    render(<HindiNavbar />);
    expect(
      screen.getByRole("navigation", { name: "मुख्य मेनू" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "काम खोजें" })).toHaveAttribute(
      "href",
      "#work-command",
    );
    expect(screen.getByRole("link", { name: "मदद" })).toHaveAttribute(
      "href",
      "#work-help",
    );
    expect(
      screen.getByRole("link", { name: "सभी टूल (अंग्रेजी)" }),
    ).toHaveAttribute("href", "/tools");
    fireEvent.click(screen.getByRole("button", { name: "भाषा: हिंदी" }));
    const exit = screen.getByRole("link", { name: "English" });
    expect(exit).toHaveAttribute("href", "/local-work");
  });
  it("only warns before leaving when something was entered", () => {
    render(<HindiNavbar />);
    fireEvent.click(screen.getByRole("button", { name: "भाषा: हिंदी" }));
    const exit = screen.getByRole("link", { name: "English" });
    exit.addEventListener("click", (event) => event.preventDefault());
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(exit);
    expect(confirm).not.toHaveBeenCalled();
    setUnsavedWork(true);
    expect(fireEvent.click(exit)).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("link", { name: "सभी टूल (अंग्रेजी)" }));
    expect(confirm).toHaveBeenCalledTimes(2);
  });
  it("returns to the English page the visitor came from, only on this site", () => {
    const host = "toolvines.com";
    const back = (referrer: string) => englishReturnHref(referrer, host);
    expect(back("https://toolvines.com/tools/json-formatter")).toBe(
      "https://toolvines.com/tools/json-formatter",
    );
    expect(back("https://pdf.toolvines.com/")).toBe("https://pdf.toolvines.com/");
    for (const other of [
      "",
      "https://www.google.com/",
      "https://eviltoolvines.com/",
      "https://toolvines.com/hi",
    ])
      expect(back(other)).toBe("/local-work");
  });
  it("labels untranslated policy destinations rather than claiming Hindi policies", () => {
    render(<HindiFooter />);
    const privacy = screen.getByRole("link", {
      name: "गोपनीयता नीति (अंग्रेजी)",
    });
    expect(privacy).toHaveAttribute("href", "/privacy");
    expect(privacy).toHaveAttribute("hreflang", "en");
    expect(
      screen.getByRole("link", { name: "हिंदी में काम करने का तरीका" }),
    ).toHaveAttribute("href", "#work-help");
  });
  it("sets document language and restores previous on route unmount", () => {
    document.documentElement.lang = "en";
    const { unmount } = render(<HindiDocumentLanguage />);
    expect(document.documentElement.lang).toBe("hi");
    unmount();
    expect(document.documentElement.lang).toBe("en");
  });
});

import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HindiNavbar, HindiFooter, HindiDocumentLanguage } from "./HindiShell";
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem("tv_locale");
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
    const exit = screen.getByRole("link", { name: /अंग्रेजी.*English/ });
    expect(exit).toHaveAttribute("href", "/local-work");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(exit);
    expect(confirm).toHaveBeenCalledOnce();
    expect(localStorage.getItem("tv_locale")).toBeNull();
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

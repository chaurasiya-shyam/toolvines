import { hasUnsavedWork } from "@/lib/local-work/unsaved";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LocalWork } from "./LocalWork";
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));
describe("localized workspace", () => {
  it("prefills Hindi recipe settings and switches to explicit local units", () => {
    render(<LocalWork locale="hi" />);
    const query = screen.getByPlaceholderText("फोटो ५० केबी ३००×४००");
    fireEvent.change(query, { target: { value: "फोटो ५० केबी ३००×४००" } });
    fireEvent.click(screen.getByRole("button", { name: "टूल खोजें" }));
    expect(
      screen.getByLabelText("अधिकतम आकार KB में (1 KB = 1000 बाइट)"),
    ).toHaveValue("50");
    expect(screen.getByLabelText("चौड़ाई पिक्सेल में")).toHaveValue("300");
    expect(screen.getByLabelText("ऊंचाई पिक्सेल में")).toHaveValue("400");
    fireEvent.click(screen.getByRole("button", { name: "जमीन की इकाई" }));
    fireEvent.click(screen.getByRole("button", { name: "इकाई बदलें" }));
    expect(screen.getByRole("alert")).toHaveTextContent("स्थानीय गुणांक");
    fireEvent.change(screen.getByLabelText("स्थानीय एक बीघा में वर्ग मीटर"), {
      target: { value: "२५००" },
    });
    fireEvent.click(screen.getByRole("button", { name: "इकाई बदलें" }));
    expect(screen.getByText(/गणना का नतीजा: 2,500/)).toBeInTheDocument();
  });
  it("separates photo and signature, never submits", () => {
    render(<LocalWork locale="en" />);
    fireEvent.click(screen.getByRole("button", { name: "Application pack" }));
    expect(
      screen.getByRole("heading", { name: /^Photo$/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Signature image" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(4);
    expect(screen.queryByRole("button", { name: /submit/i })).toBeNull();
  });
});

it("treats the workspace as unsaved only after something is entered", () => {
  const { container, unmount } = render(<LocalWork locale="hi" />);
  expect(hasUnsavedWork()).toBe(false);
  fireEvent.change(container.querySelector("#work-command input")!, {
    target: { value: "photo" },
  });
  expect(hasUnsavedWork()).toBe(true);
  unmount();
  expect(hasUnsavedWork()).toBe(false);
});

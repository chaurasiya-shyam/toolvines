import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
const base = "http://127.0.0.1:4177";
const click = async (l) => {
  await expect(l).toBeEnabled({ timeout: 30_000 });
  return process.env.CHROMIUM_PATH ? l.dispatchEvent("click") : l.click();
};
async function image(page) {
  return page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 400;
    const x = c.getContext("2d");
    x.fillStyle = "white";
    x.fillRect(0, 0, 640, 400);
    x.fillStyle = "black";
    x.font = "48px Arial";
    x.fillText("TOOLVINES 2027", 18, 160);
    return c.toDataURL("image/png").split(",")[1];
  });
}
async function pdf(n = 2) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < n; i++)
    doc
      .addPage([300, 420])
      .drawText("Page " + (i + 1), { x: 20, y: 300, font, size: 20 });
  return Buffer.from(await doc.save());
}
function file(name, mime, buffer) {
  return { name, mimeType: mime, buffer };
}
async function output(page) {
  return page.locator(".result").getByText(/Verified output|जाँचा गया आउटपुट/);
}
test.beforeEach(async ({ page }) => {
  await page.goto(base);
});
test("Hindi command recognizes Devanagari size and dimensions and produces a verified photo", async ({
  page,
}) => {
  const b = Buffer.from(await image(page), "base64");
  await click(page.getByRole("button", { name: /हिंदी/ }));
  await page.getByLabel("बताएं क्या करना है").fill("फोटो ५० केबी ३००x४००");
  await click(page.getByRole("button", { name: "टूल खोजें" }));
  await expect(
    page.getByRole("heading", { name: "फ़ोटो का आकार और फ़ॉर्मेट" }),
  ).toBeVisible();
  await expect(page.getByLabel("चौड़ाई")).toHaveValue("300");
  await expect(page.getByLabel("ऊंचाई")).toHaveValue("400");
  await expect(page.getByLabel("अधिकतम आकार")).toHaveValue("50");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles(file("synthetic.png", "image/png", b));
  await click(page.getByRole("button", { name: "तैयार करें" }));
  await expect(await output(page)).toContainText("300 × 400");
  const download = page.waitForEvent("download");
  await click(page.getByRole("button", { name: "कॉपी सेव करें" }));
  expect((await download).suggestedFilename()).toBe("toolvines-photo.jpg");
  await page.getByLabel("अधिकतम आकार").fill("1");
  await expect(page.locator(".result")).toHaveCount(0);
});
test("merge, reorder and reader with local synthetic PDFs", async ({
  page,
}) => {
  const b = await pdf(2);
  await click(page.getByRole("button", { name: "Join PDFs" }));
  await page
    .locator("input[type=file]")
    .setInputFiles([
      file("a.pdf", "application/pdf", b),
      file("b.pdf", "application/pdf", b),
    ]);
  await click(page.getByRole("button", { name: "Process" }));
  await expect(await output(page)).toBeVisible();
  await expect(page.locator(".result canvas")).toBeVisible();
  await expect(page.locator(".result .canvas span")).toHaveText("4 PDF");
  await page.goto(base);
  await click(
    page.getByRole("button", { name: "Extract / reorder / rotate PDF" }),
  );
  await page
    .locator("input[type=file]")
    .setInputFiles(file("a.pdf", "application/pdf", b));
  await page.getByLabel("Pages in desired order").fill("2,1");
  await page.getByLabel("Rotate clockwise").selectOption("90");
  await click(page.getByRole("button", { name: "Process" }));
  await expect(await output(page)).toBeVisible();
  await page.goto(base);
  await click(page.getByRole("button", { name: "Read PDF" }));
  await page
    .locator("input[type=file]")
    .setInputFiles(file("a.pdf", "application/pdf", b));
  await expect(page.getByText("Page 1/2")).toBeVisible();
  await click(page.getByRole("button", { name: "Next" }));
  await expect(page.getByText("Page 2/2")).toBeVisible();
});
test("application file constraints reject wrong actual format", async ({
  page,
}) => {
  const b = Buffer.from(await image(page), "base64");
  await click(page.getByRole("button", { name: "Application preparation" }));
  await page
    .locator("input[type=file]")
    .setInputFiles(file("photo.png", "image/png", b));
  await page.getByLabel("Max size KB").fill("1000");
  await page.getByLabel("Requirements checked").check();
  await click(page.getByRole("button", { name: "Process" }));
  await expect(page.getByRole("status").last()).toContainText(
    "Output cannot satisfy",
  );
  await page.getByLabel("Required format").selectOption("png");
  await page.getByLabel("Width (px").fill("640");
  await page.getByLabel("Height (px").fill("400");
  await click(page.getByRole("button", { name: "Process" }));
  await expect(page.getByRole("status").last()).toContainText(
    "Fits selected requirements",
  );
});
test("OCR has local-only model files and recognizes synthetic English", async ({
  page,
}) => {
  const external = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith(base) &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      external.push(r.url());
  });
  const b = Buffer.from(await image(page), "base64");
  await click(page.getByRole("button", { name: "Text from photo (OCR)" }));
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles(file("test.png", "image/png", b));
  await click(page.getByRole("button", { name: "Process" }));
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
    /TOOLVINES\s+2027/i,
    { timeout: 75_000 },
  );
  expect(external).toEqual([]);
});
test("land and EMI calculators with verified factors", async ({ page }) => {
  await click(page.getByRole("button", { name: "Land area conversion" }));
  await page.getByLabel("Amount / area").fill("2");
  await page.getByLabel("Rate (%) / m² per local unit").fill("1000");
  await click(page.getByRole("button", { name: "Calculate" }));
  await expect(page.locator(".result")).toContainText("2,000");
  await page.goto(base);
  await click(page.getByRole("button", { name: "Loan EMI" }));
  await page.getByLabel("Amount / area").fill("12000");
  await page.getByLabel("Rate (%) / m² per local unit").fill("0");
  await page.getByLabel("Months").fill("12");
  await click(page.getByRole("button", { name: "Calculate" }));
  await expect(page.locator(".result")).toContainText("1,000");
});
test("bundled Hindi OCR reads a synthetic Devanagari phrase without network", async ({
  page,
}) => {
  const { hindiPng } = await import("./hindi-fixture.js");
  const external = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith(base) &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      external.push(r.url());
  });
  await click(page.getByRole("button", { name: "Text from photo (OCR)" }));
  await page.getByLabel("Text language").selectOption("hin");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles(
      file("synthetic-hindi.png", "image/png", Buffer.from(hindiPng, "base64")),
    );
  await click(page.getByRole("button", { name: "Process" }));
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
    /भारत/,
    { timeout: 75_000 },
  );
  expect(external).toEqual([]);
});
test("invalid and impossible input never exposes an export", async ({
  page,
}) => {
  await click(page.getByRole("button", { name: "Photo size & format" }));
  const b = Buffer.from(await image(page), "base64");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles(file("photo.png", "image/png", b));
  await page.getByLabel("Maximum size").fill("1");
  await page.getByLabel("Format").selectOption("png");
  await click(page.getByRole("button", { name: "Process" }));
  await expect(page.getByRole("status").last()).toContainText(
    "Output cannot satisfy",
  );
  await expect(page.getByRole("button", { name: "Save copy" })).toHaveCount(0);
  await click(page.getByRole("button", { name: "All tools" }));
  await expect(
    page.getByRole("heading", { name: "Tools for everyday work" }),
  ).toBeVisible();
  await click(page.getByRole("button", { name: "Join PDFs" }));
  await page
    .locator("input[type=file]")
    .setInputFiles([
      file("a.pdf", "application/pdf", Buffer.from("not a PDF")),
      file("b.pdf", "application/pdf", await pdf()),
    ]);
  await click(page.getByRole("button", { name: "Process" }));
  await expect(page.getByRole("status").last()).toContainText(
    "Unsupported or too large",
  );
  await expect(page.getByRole("button", { name: "Save copy" })).toHaveCount(0);
});

import { test, expect } from "@playwright/test";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument, StandardFonts } from "pdf-lib";
const base = "http://127.0.0.1:4177";
const WORD =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const click = async (l) => {
  await expect(l).toBeEnabled({ timeout: 30_000 });
  return process.env.CHROMIUM_PATH ? l.dispatchEvent("click") : l.click();
};
const tool = (page, name) =>
  click(page.getByRole("main").getByRole("button", { name, exact: true }));
const pick = (page, ...files) =>
  page.locator("main input[type=file]").first().setInputFiles(files);
const home = (page) => page.goto(base);
async function image(page, width = 640, height = 400) {
  const data = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d");
      x.fillStyle = "white";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "black";
      x.font = "48px Arial";
      x.fillText("TOOLVINES 2027", 18, 160);
      return c.toDataURL("image/png").split(",")[1];
    },
    [width, height],
  );
  return Buffer.from(data, "base64");
}
async function pdf(n = 2) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < n; i++)
    doc
      .addPage([300, 420])
      .drawText("Chapter " + (i + 1), { x: 20, y: 300, font, size: 20 });
  return Buffer.from(await doc.save());
}
function word() {
  return Packer.toBuffer(
    new Document({
      sections: [
        {
          children: [
            new Paragraph({
              text: "Rent agreement",
              heading: HeadingLevel.HEADING_1,
            }),
            new Paragraph({
              children: [
                new TextRun("The rent is "),
                new TextRun({ text: "Rs 12,000", bold: true }),
                new TextRun(" each month. किराया हर महीने।"),
              ],
            }),
          ],
        },
      ],
    }),
  );
}
const file = (name, mimeType, buffer) => ({ name, mimeType, buffer });
const pdfFile = (name, buffer) => file(name, "application/pdf", buffer);
const ready = (page) =>
  page.getByRole("region", { name: /^(Ready|तैयार है)$/ });
async function saved(page) {
  const download = page.waitForEvent("download");
  await click(page.getByRole("button", { name: /^(Save|सेव करें)$/ }));
  const d = await download;
  const { readFile } = await import("node:fs/promises");
  return { name: d.suggestedFilename(), bytes: await readFile(await d.path()) };
}
let external;
test.beforeEach(async ({ page }) => {
  external = [];
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.stack));
  page.on("console", (m) => {
    if (m.type() === "error") console.log("CONSOLE", m.text());
  });
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && !/^(blob|data):/.test(r.url()))
      external.push(r.url());
  });
  await home(page);
});
test.afterEach(() => expect(external).toEqual([]));

test("a Hindi request opens the photo tool ready to use", async ({ page }) => {
  const b = await image(page);
  await click(page.getByRole("button", { name: /हिंदी/ }));
  await page.getByRole("searchbox").fill("फोटो ५० केबी ३००x४००");
  await click(page.getByRole("button", { name: "खोजें" }));
  await expect(
    page.getByRole("heading", { name: "फ़ोटो का साइज़ बदलें" }),
  ).toBeVisible();
  await pick(page, file("synthetic.png", "image/png", b));
  await expect(page.getByLabel("चौड़ाई (पिक्सेल)")).toHaveValue("300");
  await expect(page.getByLabel("ऊंचाई (पिक्सेल)")).toHaveValue("400");
  await click(page.getByRole("button", { name: "फ़ोटो बनाएं" }));
  await expect(ready(page)).toContainText("300 × 400");
  const out = await saved(page);
  expect(out.name).toBe("synthetic-small.jpg");
  expect(out.bytes.length).toBeLessThanOrEqual(50_000);
  await page.getByLabel("फ़ाइल साइज़ की सीमा (KB)").fill("1");
  await expect(ready(page)).toHaveCount(0);
});
test("cut a photo to passport shape with a finger", async ({ page }) => {
  await tool(page, "Resize photo");
  await pick(page, file("me.png", "image/png", await image(page)));
  await expect(
    page.getByRole("button", { name: "Make the photo" }),
  ).toBeEnabled();
  await click(page.getByRole("button", { name: "Passport" }));
  const box = page.getByRole("group", { name: "Drag the box" });
  const before = await box.boundingBox();
  expect(before.width / before.height).toBeCloseTo(35 / 45, 1);
  await page.mouse.move(before.x + 40, before.y + 60);
  await page.mouse.down();
  await page.mouse.move(before.x + 10, before.y + 60);
  await page.mouse.up();
  expect((await box.boundingBox()).x).toBeLessThan(before.x - 20);
  await click(page.getByRole("button", { name: "Make the photo" }));
  await expect(ready(page)).toContainText("311 × 400");
});
test("join, arrange and read PDFs", async ({ page }) => {
  const b = await pdf(2);
  await tool(page, "Join PDFs");
  await pick(page, pdfFile("a.pdf", b), pdfFile("b.pdf", b));
  await click(page.getByRole("button", { name: "Join", exact: true }));
  await expect(ready(page)).toContainText("1 / 4");
  const joined = await saved(page);
  expect(joined.name).toBe("a-joined.pdf");
  expect((await PDFDocument.load(joined.bytes)).getPageCount()).toBe(4);
  // The phone's back button returns to the tools.
  await page.goBack();
  await tool(page, "Arrange PDF pages");
  await pick(page, pdfFile("a.pdf", await pdf(3)));
  await click(page.getByRole("button", { name: "Page 1", exact: true }));
  await click(page.getByRole("button", { name: "Move right" }));
  await click(page.getByRole("button", { name: "Turn", exact: true }));
  await click(page.getByRole("button", { name: "Page 3", exact: true }));
  await click(page.getByRole("button", { name: "Remove" }));
  await click(page.getByRole("button", { name: "Make the PDF" }));
  await expect(ready(page)).toContainText("2 pages");
  const arranged = await PDFDocument.load((await saved(page)).bytes);
  expect(arranged.getPages().map((p) => p.getRotation().angle)).toEqual([
    0, 90,
  ]);
  await home(page);
  await tool(page, "Read PDF or Word");
  await pick(page, pdfFile("a.pdf", b));
  await expect(page.getByText("1 / 2")).toBeVisible();
  await click(page.getByRole("button", { name: "Find" }));
  await page.getByRole("searchbox").fill("chapter 2");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Found on pages: 2")).toBeVisible();
});
test("a locked PDF asks for its password", async ({ page }) => {
  const { jsPDF } = await import("jspdf");
  const locked = new jsPDF({
    encryption: { userPassword: "open", ownerPassword: "owner" },
  });
  locked.text("Bank statement", 20, 20);
  await page
    .getByLabel("Open a file")
    .setInputFiles(
      pdfFile("locked.pdf", Buffer.from(locked.output("arraybuffer"))),
    );
  await page.getByLabel("Password").fill("wrong");
  await click(page.getByRole("button", { name: "Unlock" }));
  await expect(page.getByRole("alert")).toContainText("Wrong password");
  await page.getByLabel("Password").fill("open");
  await click(page.getByRole("button", { name: "Unlock" }));
  await expect(page.getByText("1 / 1")).toBeVisible();
});
test("Word to PDF and back", async ({ page }) => {
  await page
    .getByLabel("Open a file")
    .setInputFiles(file("Rent agreement.docx", WORD, await word()));
  await expect(page.getByText("1 page")).toBeVisible();
  await expect(page.locator(".pages")).toContainText("The rent is");
  await click(page.getByRole("button", { name: "Word to PDF" }));
  await expect(ready(page)).toContainText("1 / 1");
  const made = await saved(page);
  expect(made.name).toBe("Rent agreement.pdf");
  await home(page);
  await tool(page, "PDF to Word");
  await pick(page, pdfFile("Rent agreement.pdf", made.bytes));
  await expect(ready(page)).toContainText("The rent is Rs 12,000 each month");
  expect((await saved(page)).name).toBe("Rent agreement.docx");
});
test("a scanned PDF becomes smaller, and its text can be read", async ({
  page,
}) => {
  const doc = await PDFDocument.create();
  const photo = await doc.embedPng(
    Buffer.from(
      await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 2400;
        c.height = 3200;
        const x = c.getContext("2d");
        x.fillStyle = "#f4f1ea";
        x.fillRect(0, 0, 2400, 3200);
        for (let i = 0; i < 60_000; i++) {
          x.fillStyle = `rgb(${200 + Math.random() * 55} 220 215)`;
          x.fillRect(Math.random() * 2400, Math.random() * 3200, 3, 3);
        }
        x.fillStyle = "#111";
        x.font = "110px Arial";
        x.fillText("Electricity bill 2027", 200, 500);
        return c.toDataURL("image/png").split(",")[1];
      }),
      "base64",
    ),
  );
  doc.addPage([595, 842]).drawImage(photo, { width: 595, height: 842 });
  const scan = Buffer.from(await doc.save());
  await tool(page, "Make PDF smaller");
  await pick(page, pdfFile("scan.pdf", scan));
  await click(page.getByRole("button", { name: "Make it smaller" }));
  await expect(ready(page)).toContainText("1 / 1", { timeout: 40_000 });
  expect((await saved(page)).bytes.length).toBeLessThan(scan.length / 2);
  await click(page.getByRole("button", { name: "Under a size limit" }));
  await page.getByLabel("Largest allowed (KB)").fill("150");
  await click(page.getByRole("button", { name: "Make it smaller" }));
  await expect(ready(page)).toContainText("1 / 1", { timeout: 40_000 });
  expect((await saved(page)).bytes.length).toBeLessThanOrEqual(150_000);
  await home(page);
  await tool(page, "PDF to Word");
  await pick(page, pdfFile("scan.pdf", scan));
  await click(page.getByRole("button", { name: "English" }).last());
  await click(page.getByRole("button", { name: "Read the text" }));
  await expect(ready(page)).toContainText("Electricity bill 2027", {
    timeout: 75_000,
  });
});
test("photos of any shape become PDF pages", async ({ page }) => {
  await tool(page, "Photos to PDF");
  await pick(
    page,
    file("wide.png", "image/png", await image(page, 640, 400)),
    file("tall.png", "image/png", await image(page, 400, 640)),
  );
  await click(page.getByRole("button", { name: "Move down" }).first());
  await click(page.getByRole("button", { name: "Make the PDF" }));
  await expect(ready(page)).toContainText("1 / 2");
  const doc = await PDFDocument.load((await saved(page)).bytes);
  expect(doc.getPages().map((p) => p.getWidth())).toEqual([595, 842]);
});
test("a form check explains what is wrong and offers the fix", async ({
  page,
}) => {
  await tool(page, "Check a file for a form");
  await pick(page, file("photo.png", "image/png", await image(page)));
  await page.getByLabel("Largest allowed (KB)").fill("1000");
  await page.getByLabel("Width (pixels)").fill("300");
  await page.getByLabel("Height (pixels)").fill("400");
  await click(page.getByRole("button", { name: "Check the file" }));
  await expect(page.getByRole("status").last()).toContainText(
    "Wrong file type",
  );
  await expect(page.getByRole("status").last()).toContainText(
    "Wrong width or height",
  );
  await click(page.getByRole("button", { name: "Fix this photo" }));
  await click(page.getByRole("button", { name: "Make the photo" }));
  await expect(ready(page)).toContainText("300 × 400");
});
test("English text is read from a photo", async ({ page }) => {
  await tool(page, "Copy text from photo");
  await pick(page, file("test.png", "image/png", await image(page)));
  await click(page.getByRole("button", { name: "English" }).last());
  await click(page.getByRole("button", { name: "Read the text" }));
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
    /TOOLVINES\s+2027/i,
    { timeout: 75_000 },
  );
});
test("Hindi text is read from a photo", async ({ page }) => {
  const { hindiPng } = await import("./hindi-fixture.js");
  await tool(page, "Copy text from photo");
  await pick(
    page,
    file("synthetic-hindi.png", "image/png", Buffer.from(hindiPng, "base64")),
  );
  await click(page.getByRole("button", { name: "Read the text" }));
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
    /भारत/,
    { timeout: 75_000 },
  );
});
test("calculators answer while typing", async ({ page }) => {
  await tool(page, "Land area");
  await click(page.getByRole("button", { name: /Local unit/ }));
  await page.getByLabel("Size").fill("2");
  await page.getByLabel("1 local unit in square metres").fill("1000");
  await expect(page.locator(".answer")).toContainText("2,000");
  await home(page);
  await tool(page, "Loan EMI");
  await page.getByLabel("Loan amount").fill("12000");
  await page.getByLabel("Interest").fill("0");
  await page.getByLabel("Months").fill("12");
  await expect(page.locator(".answer")).toContainText("₹1,000");
  await home(page);
  await tool(page, "GST");
  await click(page.getByRole("button", { name: "GST is included" }));
  await page.getByLabel("Amount").fill("1180");
  await expect(page.locator(".answer")).toContainText("₹1,000");
  await home(page);
  await tool(page, "Age");
  await page.getByLabel("Date of birth").fill("2000-01-01");
  await expect(page.locator(".answer")).toContainText(/2\d years/);
});
test("a bad file or an impossible size gives a clear message and no file", async ({
  page,
}) => {
  await tool(page, "Resize photo");
  await pick(page, file("photo.png", "image/png", await image(page)));
  await click(page.getByRole("checkbox"));
  await page.getByLabel("Width (pixels)").fill("2000");
  await page.getByLabel("Height (pixels)").fill("2000");
  await page.getByLabel("File size limit (KB)").fill("1");
  await click(page.getByRole("button", { name: "Make the photo" }));
  await expect(page.getByRole("alert")).toContainText("cannot be that small", {
    timeout: 40_000,
  });
  await expect(ready(page)).toHaveCount(0);
  await home(page);
  await tool(page, "Join PDFs");
  await pick(
    page,
    pdfFile("a.pdf", Buffer.from("not a PDF")),
    pdfFile("b.pdf", await pdf()),
  );
  await click(page.getByRole("button", { name: "Join", exact: true }));
  await expect(page.getByRole("alert")).toContainText("cannot be used");
  await home(page);
  await tool(page, "Word to PDF");
  await pick(page, file("old.docx", WORD, Buffer.alloc(400, "x")));
  await expect(page.getByRole("alert")).toContainText("not a .docx file");
});

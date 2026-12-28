import { test, expect } from "@playwright/test";

test("Hindi work routes a local photo recipe and returns verified output", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/hi");
  await expect(page.getByRole("heading", { name: "काम बताइए" })).toBeVisible();
  const reject = page.getByRole("button", { name: /^(Reject|अस्वीकार करें)$/ });
  if (await reject.isVisible()) await reject.click();
  await page
    .getByPlaceholder("फोटो ५० केबी ३००×४००")
    .fill("फोटो ५० केबी ३००×४००");
  await page.getByRole("button", { name: "टूल खोजें" }).click();
  const image = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 500;
    c.height = 500;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#a3e635";
    ctx.fillRect(0, 0, 500, 500);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic.png",
    mimeType: "image/png",
    buffer: Buffer.from(image, "base64"),
  });
  await page.getByRole("button", { name: "फाइल तैयार करें" }).click();
  await expect(page.getByText(/जाँची हुई फाइल: 300 × 400/)).toBeVisible({
    timeout: 15000,
  });
  await expect(
    page.getByRole("link", { name: "तैयार कॉपी सेव करें" }),
  ).toBeVisible();
  await page
    .getByLabel("अधिकतम आकार KB में (1 KB = 1000 बाइट)", { exact: true })
    .fill("1");
  await expect(
    page.getByRole("link", { name: "तैयार कॉपी सेव करें" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "जमीन की इकाई" }).click();
  await page.getByLabel("स्थानीय एक बीघा में वर्ग मीटर").fill("2500");
  await page.getByRole("button", { name: "इकाई बदलें" }).click();
  await expect(page.getByText(/गणना का नतीजा: 2,500/)).toBeVisible();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Tell us what you need" }),
  ).toBeVisible();
});

test("Hindi PDF worker merges trusted synthetic PDFs and calculators use shared arithmetic", async ({
  page,
}) => {
  await page.goto("/hi");
  const reject = page.getByRole("button", { name: /^(Reject|अस्वीकार करें)$/ });
  if (await reject.isVisible()) await reject.click();
  await page
    .getByRole("button", { name: "PDF तैयार करें", exact: true })
    .click();
  const pdfs = await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/libs/pdf/pdf-lib.min.js";
      s.onload = () => resolve();
      s.onerror = () => reject(Error("library"));
      document.head.appendChild(s);
    });
    const files: number[][] = [];
    for (const pages of [2, 3]) {
      const doc = await window.PDFLib!.PDFDocument.create();
      for (let i = 0; i < pages; i++) doc.addPage([100, 100]);
      files.push(Array.from(await doc.save()));
    }
    return files;
  });
  await page.locator("input[type=file]").setInputFiles(
    pdfs.map((bytes, i) => ({
      name: "test-" + i + ".pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(bytes),
    })),
  );
  await page
    .getByRole("button", { name: "PDF तैयार करें", exact: true })
    .last()
    .click();
  await expect(
    page.getByText(/जाँची हुई PDF के पन्ने और आकार: 5 पन्ने/),
  ).toBeVisible({ timeout: 35000 });
  await expect(
    page.getByRole("link", { name: "PDF की कॉपी सेव करें" }),
  ).toBeVisible();
  await page
    .getByLabel("PDF तैयार करें", { exact: true })
    .selectOption("extract");
  await page.locator("input[type=file]").setInputFiles({
    name: "extract.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdfs[1]),
  });
  await page.getByLabel("निकालने वाले पन्ने (जैसे १-३,५)").fill("२-३");
  await page
    .getByRole("button", { name: "PDF तैयार करें", exact: true })
    .last()
    .click();
  await expect(
    page.getByText(/जाँची हुई PDF के पन्ने और आकार: 2 पन्ने/),
  ).toBeVisible({ timeout: 35000 });
  await page
    .getByLabel("PDF तैयार करें", { exact: true })
    .selectOption("photos");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 100;
    c.height = 100;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#a3e635";
    ctx.fillRect(0, 0, 100, 100);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles(
    [1, 2].map((i) => ({
      name: "photo-" + i + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    })),
  );
  await page
    .getByRole("button", { name: "PDF तैयार करें", exact: true })
    .last()
    .click();
  await expect(
    page.getByText(/जाँची हुई PDF के पन्ने और आकार: 2 पन्ने/),
  ).toBeVisible({ timeout: 35000 });

  await page.getByRole("button", { name: "उम्र, GST, EMI" }).click();
  await page.getByLabel("रोजमर्रा की गणना").selectOption("gst");
  await page.getByLabel("GST से पहले की राशि (₹)").fill("1000");
  await page.getByLabel("GST दर (%)").fill("18");
  await page.getByRole("button", { name: "गणना करें" }).click();
  await expect(page.getByText(/नतीजा: ₹1,180.00/)).toBeVisible();
});

test("Hindi route displays localized shell with honest English fallback links", async ({
  page,
}) => {
  await page.goto("/hi");
  await expect(
    page.getByRole("navigation", { name: "मुख्य मेनू" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "काम खोजें" })).toHaveAttribute(
    "href",
    "#work-command",
  );
  await expect(
    page.getByRole("heading", { name: "काम कैसे करें" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "गोपनीयता नीति (अंग्रेजी)" }),
  ).toHaveAttribute("href", "/privacy");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(
    page.locator("link[rel=alternate][hreflang=hi-IN]"),
  ).toHaveAttribute("href", /\/hi$/);
  await expect(
    page.locator("link[rel=alternate][hreflang=en-IN]"),
  ).toHaveAttribute("href", /\/local-work$/);
});

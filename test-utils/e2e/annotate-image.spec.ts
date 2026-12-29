import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('annotate image: hidden details are gone from the saved picture', async ({ page }) => {
  await page.goto('/tools/annotate-image');
  await page.getByRole('button', { name: 'Try it with a sample picture' }).click();
  const canvas = page.getByRole('img', { name: /Picture with 0 marks/ });
  const box = (await canvas.boundingBox())!;
  // The card number sits at 480–760 × 370–400 in the 1200 × 720 sample.
  const at = (x: number, y: number) => [box.x + (x / 1200) * box.width, box.y + (y / 720) * box.height] as const;

  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  await page.mouse.move(...at(470, 365));
  await page.mouse.down();
  await page.mouse.move(...at(820, 410), { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('img', { name: /Picture with 1 mark\./ })).toBeVisible();

  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toBe('sample-annotated.png');

  const result = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const out = document.createElement('canvas');
    out.width = image.width;
    out.height = image.height;
    const ctx = out.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(480, 372, 320, 30);
    const colours = new Set<string>();
    for (let i = 0; i < data.length; i += 4) colours.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
    return { width: image.width, height: image.height, colours: [...colours] };
  }, readFileSync(await download.path()).toString('base64'));
  expect(result).toEqual({ width: 1200, height: 720, colours: ['17,24,39'] });
});

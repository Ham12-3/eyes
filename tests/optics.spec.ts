import { test, expect } from "@playwright/test";
import sharp from "sharp";

test("colour, dilation and contact tint change the rendered iris", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", "0.000", {
    timeout: 45000,
  });
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Colour" })
    .click();
  const canvas = page.locator("canvas");
  async function sample(includeOuterIris = false) {
    await page
      .locator("#colour")
      .evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
    await expect(page.locator(".study")).toHaveAttribute(
      "data-reading",
      "colour",
    );
    await page.waitForTimeout(180);
    const { data, info } = await sharp(await canvas.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const rgb = [0, 0, 0];
    let dark = 0,
      count = 0;
    const bounds = includeOuterIris
      ? [0.18, 0.8, 0.18, 0.82]
      : [0.36, 0.65, 0.38, 0.59];
    for (
      let y = Math.floor(info.height * bounds[0]);
      y < info.height * bounds[1];
      y++
    ) {
      for (
        let x = Math.floor(info.width * bounds[2]);
        x < info.width * bounds[3];
        x++
      ) {
        const offset = (y * info.width + x) * info.channels;
        for (let c = 0; c < 3; c++) rgb[c] += data[offset + c];
        if (Math.max(data[offset], data[offset + 1], data[offset + 2]) < 32)
          dark++;
        count++;
      }
    }
    return { rgb: rgb.map((channel) => channel / count), dark };
  }
  const blue = await sample();
  await page.getByRole("button", { name: "Amber", exact: true }).click();
  const amber = await sample();
  expect(amber.rgb[0] - blue.rgb[0]).toBeGreaterThan(8);
  expect(blue.rgb[2] - amber.rgb[2]).toBeGreaterThan(8);
  await page.getByRole("button", { name: "Optical settings" }).click();
  await page.getByLabel("Pupil radius (mm)").focus();
  await page.keyboard.press("End");
  const dilated = await sample();
  expect(dilated.dark).toBeGreaterThan(amber.dark * 1.5);
  const bareIris = await sample(true);
  await page.getByLabel("Cosmetic contact lens").check();
  await page.getByLabel("Tint intensity").focus();
  await page.keyboard.press("End");
  const contact = await sample(true);
  expect(
    contact.rgb.reduce(
      (sum, value, i) => sum + Math.abs(value - bareIris.rgb[i]),
      0,
    ),
  ).toBeGreaterThan(3);
});

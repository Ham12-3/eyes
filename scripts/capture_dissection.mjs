import { chromium } from "@playwright/test";
import sharp from "sharp";
const base = process.env.IRIS_URL || "http://127.0.0.1:3184";
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader"],
});
async function captureWiderFold(page) {
  const slider = page.getByLabel("Layer peel", { exact: true });
  const labels = page.getByRole("button", { name: "Labels", exact: true });
  await labels.click();
  const frames = [];
  const cornerFrames = [];
  // Hold the camera steady so the progress of the crease is easy to compare.
  for (let tick = 160; tick <= 400; tick += tick < 320 ? 4 : 2) {
    const value = (tick / 1000).toFixed(3);
    const actual = await slider.evaluate((el, target) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(el, target);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return Number(el.value).toFixed(3);
    }, value);
    await page.locator('canvas[data-pose="' + actual + '"]').waitFor();
    const frame = await page.locator("canvas").screenshot();
    if (tick % 4 === 0)
      frames.push(await sharp(frame).resize({ width: 530 }).png().toBuffer());
    if (tick >= 320) {
      // Keep the posterior rim and optic nerve in view throughout the final lift.
      cornerFrames.push(
        await sharp(frame)
          .extract({ left: 383, top: 225, width: 300, height: 260 })
          .png()
          .toBuffer(),
      );
    }
  }
  await sharp(frames, { join: { animated: true } })
    .webp({
      quality: 84,
      loop: 0,
      delay: frames.map((_, i) =>
        i === 0 || i === frames.length - 1 ? 650 : 85,
      ),
    })
    .toFile("output/playwright/wider-fold.webp");
  await sharp(cornerFrames, { join: { animated: true } })
    .webp({
      quality: 92,
      loop: 0,
      delay: cornerFrames.map((_, i) =>
        i === 0 || i === cornerFrames.length - 1 ? 650 : 100,
      ),
    })
    .toFile("output/playwright/final-corner.webp");
  await labels.click();
}
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 768 },
      reducedMotion: "reduce",
    });
    page.on("console", (message) => {
      if (message.type() === "error") console.error(message.text());
    });
    const tissue = page.waitForResponse(
      (response) => response.url().endsWith("/choroid.ktx2"),
      { timeout: 60000 },
    );
    await page.goto(base + "/#anatomy");
    await (await tissue).finished();
    await page.locator('canvas[data-pose="1.000"]').waitFor({ timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    const sequence = [];
    for (const mode of ["cornea", "layers", "anatomy", "explorer", "colour"]) {
      if (["cornea", "layers", "anatomy"].includes(mode)) {
        await page
          .locator("#" + mode)
          .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
        await page.locator('.study[data-reading="' + mode + '"]').waitFor();
      }
      if (mode === "explorer")
        await page.getByRole("button", { name: "Enter experience" }).click();
      if (mode === "colour") {
        await page.getByRole("button", { name: "Return to chapters" }).click();
        await page
          .locator("#colour")
          .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      }
      await page.waitForTimeout(700);
      if (width === 1366 && ["cornea", "layers", "anatomy"].includes(mode)) {
        sequence.push(
          await sharp(await page.locator(".specimen").screenshot())
            .resize({ width: 400 })
            .png()
            .toBuffer(),
        );
      }
      await sharp(await page.screenshot())
        .resize({ width: Math.min(1100, width) })
        .jpeg({ quality: 91 })
        .toFile("output/playwright/" + mode + "-" + width + ".jpg");
      if (width === 1366 && mode === "explorer") await captureWiderFold(page);
    }
    if (sequence.length) {
      const { height } = await sharp(sequence[0]).metadata();
      await sharp({
        create: { width: 1224, height, channels: 3, background: "#0b0d0e" },
      })
        .composite(
          sequence.map((input, i) => ({ input, left: i * 412, top: 0 })),
        )
        .jpeg({ quality: 91 })
        .toFile("output/playwright/opening-sequence.jpg");
    }
    if (width === 1366) {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const [start, end] = await page.evaluate(() =>
        ["surface", "anatomy"].map((id) => {
          const el = document.getElementById(id);
          return (
            el.getBoundingClientRect().top +
            scrollY -
            parseFloat(getComputedStyle(el).scrollMarginTop)
          );
        }),
      );
      const frames = [];
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        await page.evaluate(
          (y) => scrollTo({ top: y, behavior: "instant" }),
          start + ((end - start) * i) / steps,
        );
        await page.waitForTimeout(i === 0 ? 1100 : 430);
        frames.push(
          await sharp(await page.locator(".model-field").screenshot())
            .resize({ width: 480 })
            .png()
            .toBuffer(),
        );
      }
      const reverse = frames.slice(1, -1).reverse();
      await sharp([...frames, ...reverse], { join: { animated: true } })
        .webp({
          quality: 78,
          loop: 0,
          delay: [...frames, ...reverse].map((_, i) =>
            i === 0 || i === frames.length - 1 ? 800 : 110,
          ),
        })
        .toFile("output/playwright/layer-peel.webp");
    }
    await page.close();
  }
} finally {
  await browser.close();
}

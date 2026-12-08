import { chromium } from "@playwright/test";
import sharp from "sharp";
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto(process.env.IRIS_URL || "http://127.0.0.1:3184");
await page.waitForSelector("canvas[data-pose]");
await page.waitForTimeout(750);
await page.addStyleTag({
  content:
    "html,body,main,#journey,.study,.model-field,.renderer,.scene-surface{background:transparent!important}.annotations,.loading{visibility:hidden!important}",
});
const image = await page.locator("canvas").screenshot({ omitBackground: true });
await sharp(image)
  .trim({ threshold: 6 })
  .webp({ quality: 94 })
  .toFile("public/reference-eye.webp");
await browser.close();

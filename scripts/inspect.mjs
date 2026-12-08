import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
page.on("console", (e) => {
  if (["warning", "error"].includes(e.type()))
    console.log(e.type(), e.text().slice(0, 1800));
});
page.on("response", (r) => {
  if (r.status() >= 400) console.log("HTTP", r.status(), r.url());
});
await page.goto("http://127.0.0.1:3184", { timeout: 120000 });
await fs.mkdir("output/playwright", { recursive: true });
await page
  .waitForFunction(
    () =>
      document.querySelector("canvas")?.dataset.pose ||
      document.querySelector(".fallback"),
    {},
    { timeout: 100000 },
  )
  .catch((e) => console.log(e.message));
await page.waitForTimeout(1600);
await page.screenshot({ path: "output/playwright/hero-review.png" });
console.log(await page.locator(".model-field").innerText());
console.log(await page.locator("canvas").count());
await browser.close();

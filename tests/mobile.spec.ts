import { test, expect, webkit, devices } from "@playwright/test";

test("Android touch drag rotates the eye and vertical swipes scroll", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ ...devices["Pixel 7"], baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveAttribute("data-pose", /\d/);
    const rect = await canvas.boundingBox();
    const x = rect!.x + rect!.width * 0.5,
      y = rect!.y + rect!.height * 0.55;
    const client = await context.newCDPSession(page);
    async function swipe(dx: number, dy: number) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let i = 1; i <= 8; i++) {
        await client.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
        });
        await page.waitForTimeout(25);
      }
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
    const angle = await canvas.getAttribute("data-angle");
    await swipe(85, 0);
    await expect(canvas).not.toHaveAttribute("data-angle", angle!);
    await swipe(0, -180);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(60);
  } finally {
    await context.close();
  }
});

test("WebKit renders the low-quality eye at an iPhone viewport", async ({
  baseURL,
}) => {
  const browser = await webkit.launch({ channel: "", args: [] });
  try {
    const context = await browser.newContext({
      ...devices["iPhone 13"],
      baseURL,
    });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-quality",
      "low",
      {
        timeout: 45000,
      },
    );
    await page.getByRole("button", { name: "Toggle navigation" }).click();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Colour" })
      .click();
    await page.getByRole("button", { name: "Hazel", exact: true }).click();
    await expect(page.locator(".colour-current")).toContainText("Hazel");
  } finally {
    await browser.close();
  }
});

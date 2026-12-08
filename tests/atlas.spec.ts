import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs/promises";
import { presets } from "../lib/anatomy";
const output = "output/playwright";
async function open(page: Page) {
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", /\d/);
}
async function progress(page: Page, p: number) {
  await page.evaluate(
    (p) =>
      window.scrollTo({
        top:
          p * (document.getElementById("journey")!.offsetHeight - innerHeight),
        behavior: "instant",
      }),
    p,
  );
  await page.waitForTimeout(450);
}
async function visit(page: Page, id: string) {
  await page
    .locator("#" + id)
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await page.waitForFunction((id) => {
    const el = document.getElementById(id)!;
    return (
      Math.abs(
        el.getBoundingClientRect().top -
          parseFloat(getComputedStyle(el).scrollMarginTop),
      ) < 3
    );
  }, id);
}
async function input(page: Page, label: string, value: string) {
  await page.getByLabel(label, { exact: true }).evaluate((el, value) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}
test.beforeAll(() => fs.mkdir(output, { recursive: true }).then(() => {}));
test("live model, pointer tracking, reverse scroll and rapid seeking", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const canvas = page.locator("canvas"),
    initial = await canvas.getAttribute("data-angle");
  await page.mouse.move(1100, 340);
  await expect(canvas).not.toHaveAttribute("data-angle", initial!);
  await visit(page, "anatomy");
  await expect(canvas).toHaveAttribute("data-pose", "1.000");
  await progress(page, 0);
  await expect(canvas).toHaveAttribute("data-pose", "0.000");
  for (const n of [0.96, 0.23, 0.67, 0.01, 0.61]) await progress(page, n);
  await visit(page, "anatomy");
  await expect(canvas).toHaveAttribute("data-pose", "1.000");
  expect(await canvas.count()).toBe(1);
  expect(errors).toEqual([]);
});
test("all iris presets, custom hex, pupil, contact layer and optical settings", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Colour", exact: true })
    .click();
  await expect(page.locator(".study")).toHaveAttribute(
    "data-reading",
    "colour",
  );
  for (const [name, hex] of presets) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".colour-current")).toContainText(
      hex.toUpperCase(),
    );
  }
  await input(page, "Custom iris colour", "#c48090");
  await expect(page.locator(".colour-current")).toContainText("#C48090");
  await page.getByRole("button", { name: "Optical settings" }).click();
  await input(page, "Pupil radius (mm)", "3");
  await expect(page.locator("canvas")).toHaveAttribute("data-pupil", "3.00");
  await page.getByLabel("Cosmetic contact lens").check();
  for (const [label, value] of [
    ["Contact colour", "#8c7f66"],
    ["Tint intensity", ".8"],
    ["Pattern visibility", ".8"],
    ["Outer ring", ".75"],
    ["Pigmentation", ".6"],
    ["Limbal ring", ".6"],
    ["Colour variation", ".7"],
  ])
    await input(page, label, value);
  await page.getByRole("button", { name: "Reset to Ocean Blue" }).click();
  await expect(page.locator(".colour-current")).toContainText("Ocean Blue");
  await expect(page.getByLabel("Cosmetic contact lens")).not.toBeChecked();
});
test("explore, raycast, labels, camera, isolation, cutaway and chapter navigation", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Enter experience" }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", "1.000");
  await page.waitForTimeout(1200);
  const anchor = page.locator('.part-note[data-anchor="Sclera"] circle');
  const dot = await anchor.boundingBox();
  expect(dot).toBeTruthy();
  await page.mouse.click(dot!.x + dot!.width / 2, dot!.y + dot!.height / 2);
  await expect(page.getByRole("dialog").locator(".part-info")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByLabel("Structure", { exact: true })
    .selectOption("Retina");
  await expect(page.getByRole("dialog").locator(".part-info")).toContainText(
    "Rods and cones",
  );
  await page.getByRole("button", { name: "Isolate", exact: true }).click();
  await expect(page.getByRole("slider", { name: "Layer peel" })).toBeDisabled();
  await expect(page.locator(".part-note:visible")).toHaveCount(1);
  await page.getByRole("button", { name: "Labels", exact: true }).click();
  await expect(page.locator(".part-note:visible")).toHaveCount(0);
  await page.getByRole("button", { name: "Reset camera" }).click();
  const canvas = page.locator("canvas"),
    angle = await canvas.getAttribute("data-angle");
  await page.getByRole("button", { name: "Rotate right" }).click();
  await expect(canvas).not.toHaveAttribute("data-angle", angle!);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Zoom out" }).click();
  const openingSamples = await page.evaluateHandle(() => {
    const samples: number[] = [];
    const observer = new MutationObserver(() =>
      samples.push(Number(document.querySelector("canvas")?.dataset.pose)),
    );
    observer.observe(document.querySelector("canvas")!, {
      attributes: true,
      attributeFilter: ["data-pose"],
    });
    return { samples, observer };
  });
  await page.getByRole("button", { name: "Close layers", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-pose", "0.000");
  expect(
    await openingSamples.evaluate(({ samples, observer }) => {
      observer.disconnect();
      return samples.some((value) => value > 0.1 && value < 0.9);
    }),
  ).toBe(true);
  await openingSamples.dispose();
  await page.getByRole("button", { name: "View choroid peel" }).click();
  await expect(
    page.getByRole("slider", { name: "Layer peel" }),
  ).toHaveAttribute("aria-valuetext", "Choroid, 50% peeled");
  await expect(canvas).toHaveAttribute("data-pose", "0.564");
  await page.getByRole("button", { name: "Close layers", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-pose", "0.000");
  await page
    .getByRole("button", { name: "Section optics", exact: true })
    .click();
  await page.getByRole("button", { name: "Peel layers", exact: true }).click();
  await input(page, "Layer peel", ".64");
  await expect(canvas).toHaveAttribute("data-pose", "0.640");
  await page.getByRole("button", { name: "Return to chapters" }).click();
  await progress(page, 1);
  await page.getByRole("link", { name: "Discover the anatomy" }).click();
  await expect(page.getByLabel("Structure", { exact: true })).toBeVisible();
  await progress(page, 1);
  await page.getByRole("link", { name: "Explore again" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
for (const [w, h] of [
  [1920, 1080],
  [1366, 768],
  [390, 844],
  [360, 800],
]) {
  test(
    "chapter captures and label layout at " + w + "x" + h,
    async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page);
      for (const p of [0, 0.25, 0.5, 0.75, 1]) {
        await progress(page, p);
        await page.waitForTimeout(950);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path:
            output +
            "/" +
            w +
            "x" +
            h +
            "-" +
            String(p * 100).padStart(3, "0") +
            ".png",
        });
      }
      await visit(page, "anatomy");
      const boxes = await page
        .locator(".part-note:visible")
        .evaluateAll((els) =>
          els.map((el) => {
            const { left, right, top, bottom } = el.getBoundingClientRect();
            return { left, right, top, bottom };
          }),
        );
      expect(boxes.length).toBe(4);
      const key = page.getByRole("group", { name: "Structure", exact: true });
      await expect(key.getByRole("button")).toHaveCount(11);
      await key.getByRole("button", { name: "Choroid", exact: true }).click();
      await expect(page.locator(".part-note:visible")).toHaveText("Choroid");
      for (let i = 0; i < boxes.length; i++)
        for (const b of boxes.slice(i + 1)) {
          const a = boxes[i];
          expect(
            a.left >= b.right ||
              b.left >= a.right ||
              a.top >= b.bottom ||
              b.top >= a.bottom,
          ).toBeTruthy();
        }
      await page.setViewportSize({ width: w - 12, height: h - 16 });
      await expect(page.locator("canvas")).toBeVisible();
    },
  );
}
test("reduced motion, quality switch, mobile links, accessible notes and credits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Colour" })
    .click();
  await expect(page.getByRole("button", { name: "Ocean Blue" })).toBeVisible();
  await page.getByRole("button", { name: "Scientific references" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Model & texture credits" }).click();
  await expect(page.getByRole("dialog")).toContainText("CC0");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: /How does the retina/ }).click();
  await expect(page.locator("#fact-3")).toBeVisible();
  await page.getByLabel("Quality").selectOption("low");
  await page.getByRole("button", { name: "Back to top" }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-quality", "low");
});
test("a failed model request leaves a usable reference view and working retry", async ({
  page,
}) => {
  await page.route("**/models/*.glb", (r) => r.abort());
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Retry interactive model" }),
  ).toBeVisible();
  await page.unroute("**/models/*.glb");
  await page.getByRole("button", { name: "Retry interactive model" }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", /\d/);
});
test("WebGL-disabled browsers can use the reference image and scientific index", async ({
  page,
}) => {
  await page.addInitScript(
    "const original=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'||kind==='webgl'?null:original.call(this,kind,...args)}",
  );
  await page.goto("/");
  await expect(page.locator(".fallback img")).toBeVisible();
  expect(
    await page
      .locator(".fallback img")
      .evaluate((el) => (el as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(100);
  await page.getByText("Anatomical index · 11 structures").click();
  await expect(page.locator(".atlas-index dt")).toHaveCount(11);
});

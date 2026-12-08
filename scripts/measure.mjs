import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.addInitScript(() => {
  window.drawCount = 0;
  const proto = WebGL2RenderingContext.prototype,
    draw = proto.drawElements;
  proto.drawElements = function (...args) {
    window.drawCount++;
    return draw.apply(this, args);
  };
});
await page.goto(process.env.IRIS_URL || "http://127.0.0.1:3184");
await page.waitForSelector("canvas[data-quality]");
const results = [];
for (const quality of ["high", "balanced", "low"]) {
  await page.getByLabel("Quality").selectOption(quality);
  await page.getByRole("button", { name: "Back to top" }).click();
  await page.waitForSelector('canvas[data-quality="' + quality + '"]');
  for (const view of ["assembled", "peeled", "scrolling"]) {
    await page.evaluate(
      (view) =>
        document
          .getElementById(view === "peeled" ? "anatomy" : "overview")
          .scrollIntoView({ behavior: "instant" }),
      view,
    );
    await page.waitForFunction(
      (pose) => document.querySelector("canvas")?.dataset.pose === pose,
      view === "peeled" ? "1.000" : "0.000",
    );
    await page.waitForTimeout(800);
    results.push(
      await page.evaluate(
        async ({ quality, view }) => {
          const canvas = document.querySelector("canvas"),
            gl = canvas.getContext("webgl2"),
            extension = gl.getExtension("WEBGL_debug_renderer_info");
          const renderer = extension
            ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
            : gl.getParameter(gl.RENDERER);
          const root = document.querySelector(".model-field");
          const rect = root.getBoundingClientRect();
          const chapterY = (id) => {
            const el = document.getElementById(id);
            return (
              el.getBoundingClientRect().top +
              scrollY -
              parseFloat(getComputedStyle(el).scrollMarginTop)
            );
          };
          const startY = chapterY("surface"),
            endY = chapterY("anatomy");
          let count = 0,
            last = window.drawCount,
            start = performance.now();
          await new Promise((resolve) => {
            function sample(t) {
              if (last !== window.drawCount) {
                count++;
                last = window.drawCount;
              }
              if (view === "scrolling") {
                scrollTo({
                  top:
                    startY + (endY - startY) * Math.min(1, (t - start) / 5000),
                  behavior: "instant",
                });
              } else
                root.dispatchEvent(
                  new PointerEvent("pointermove", {
                    pointerType: "mouse",
                    clientX:
                      rect.left +
                      rect.width * (0.5 + 0.4 * Math.sin(t * 0.003)),
                    clientY: rect.top + rect.height * 0.45,
                    bubbles: true,
                  }),
                );
              if (t - start < 5000) requestAnimationFrame(sample);
              else resolve();
            }
            requestAnimationFrame(sample);
          });
          const elapsed = performance.now() - start;
          return {
            quality,
            view,
            renderer,
            viewport: [innerWidth, innerHeight],
            canvas: [canvas.width, canvas.height],
            intervalMs: Math.round(elapsed),
            renderedFrames: count,
            observedFps: +((1000 * count) / elapsed).toFixed(1),
          };
        },
        { quality, view },
      ),
    );
  }
}
await fs.writeFile(
  "output/playwright/performance.json",
  JSON.stringify({ browser: browser.version(), samples: results }, null, 2),
);
console.log(results);
await browser.close();

import { test, expect } from "@playwright/test";
import * as T from "three";
import sharp from "sharp";
import { poseAt } from "../lib/poses";
import { readings } from "../lib/reading";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { buildPeel, peelProgress } from "../components/three/peel";
import { type Coat } from "../components/three/section";

test("each coat keeps its surface, its hinge and its place when rewound", async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression])
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  for (const quality of ["high", "balanced", "low"]) {
    const doc = await io.read("public/models/eye-" + quality + ".glb");
    for (const name of ["Sclera", "Choroid", "Retina"] as Coat[]) {
      const part = doc
        .getRoot()
        .listNodes()
        .find((n) => n.getName() === name)!
        .getMesh()!
        .listPrimitives()[0];
      const source = new T.BufferGeometry();
      source.setIndex(Array.from(part.getIndices()!.getArray()!));
      source.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          part.getAttribute("POSITION")!.getArray()!,
          3,
        ),
      );
      source.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          part.getAttribute("TEXCOORD_0")!.getArray()!,
          2,
        ),
      );
      const material = new T.MeshStandardMaterial(),
        body = new T.Mesh(source, material);
      const peel = buildPeel(name, body, material);
      const rest = peel.anchor.clone();
      peel.update(0.001, false);
      const pos = peel.mesh.geometry.getAttribute("position");
      const home = Array.from({ length: pos.count / 2 }, (_, i) =>
        new T.Vector3().fromBufferAttribute(pos, i),
      );
      // Refinement adds samples inside the authored triangles without changing
      // the seated surface or discarding any coat area.
      function area(g: T.BufferGeometry, limit = g.getIndex()!.count) {
        const index = g.getIndex()!,
          positions = g.getAttribute("position");
        const a = new T.Vector3(),
          b = new T.Vector3(),
          c = new T.Vector3();
        let sum = 0;
        for (let i = 0; i < limit; i += 3) {
          a.fromBufferAttribute(positions, index.getX(i));
          b.fromBufferAttribute(positions, index.getX(i + 1)).sub(a);
          c.fromBufferAttribute(positions, index.getX(i + 2)).sub(a);
          sum += b.cross(c).length() * 0.5;
        }
        return sum;
      }
      const patch = peel.mesh.geometry;
      expect(
        (area(body.geometry) + area(patch, patch.groups[0].count)) /
          area(source),
      ).toBeCloseTo(1, 5);
      const rim = home
        .map((point, i) => ({
          point,
          i,
          lat: Math.acos(point.z / point.length()),
        }))
        .filter(
          ({ point }) =>
            Math.abs(Math.atan2(point.y, point.x) + Math.PI / 4) < 0.0004,
        )
        .sort((a, b) => a.lat - b.lat);
      expect(rim.length).toBeGreaterThan(10);
      let previousFront = -1;
      // Watch a short corner first, then the same edge advancing by itself.
      for (const [opening, minFront, maxFront] of [
        [0.09, 0, 0.04],
        [0.32, 0.22, 0.46],
        [0.6, 0.55, 0.74],
      ]) {
        peel.update(opening, false);
        let front = -1;
        for (let j = 0; j < rim.length; j++) {
          const { point, i } = rim[j];
          const fraction =
            (rim[j].lat - rim[0].lat) / (rim[rim.length - 1].lat - rim[0].lat);
          const changed = point.distanceTo(
            new T.Vector3().fromBufferAttribute(pos, i),
          );
          if (changed > 0.000002) front = fraction;
          if (fraction > maxFront + 0.01)
            expect(changed).toBeLessThan(0.000001);
        }
        expect(front).toBeGreaterThan(previousFront);
        expect(front).toBeGreaterThanOrEqual(minFront);
        expect(front).toBeLessThanOrEqual(maxFront + 0.01);
        previousFront = front;
      }
      // Follow points inside the rim, where only the wider fold can lift them.
      const rimWidth = {
        Sclera: 0.001272,
        Choroid: 0.000901,
        Retina: 0.0006625,
      }[name];
      const interior = home.flatMap((point, i) => {
        const depth =
          (Math.atan2(point.y, point.x) + Math.PI / 4) *
          Math.hypot(point.x, point.y);
        if (depth < rimWidth + 0.00012 || depth > rimWidth + 0.00064) return [];
        const latitude = Math.acos(point.z / point.length());
        return [
          {
            point,
            i,
            along:
              (latitude - rim[0].lat) / (rim[rim.length - 1].lat - rim[0].lat),
          },
        ];
      });
      const sample = new T.Vector3();
      function liftInBand(start: number, end: number) {
        const band = interior.filter((p) => p.along >= start && p.along <= end);
        expect(band.length).toBeGreaterThan(0);
        return Math.max(
          ...band.map(({ point, i }) =>
            sample.fromBufferAttribute(pos, i).distanceTo(point),
          ),
        );
      }
      peel.update(0.5, false);
      expect(liftInBand(0, 1)).toBeLessThan(1e-6);
      // The corner, middle and trailing sections begin at different scroll
      // positions. The next section should still match its seated geometry.
      for (const [progress, start, end, ahead] of [
        [0.67, 0, 0.1, 0.67],
        [0.79, 0.33, 0.42, 0.76],
        [0.89, 0.53, 0.62, 1],
      ]) {
        peel.update(progress, false);
        expect(
          liftInBand(start, end),
          quality + " " + name + " at " + progress,
        ).toBeGreaterThan(0.00005);
        if (ahead < 1) expect(liftInBand(ahead, 1)).toBeLessThan(1e-6);
      }
      // The far rim itself should stay flat while the wider crease is working
      // through the middle. Compare actual positions across this scroll span.
      peel.update(0.75, false);
      const firstMidLift = liftInBand(0.46, 0.54);
      peel.update(0.83, false);
      expect(liftInBand(0.46, 0.54)).toBeGreaterThan(firstMidLift + 0.0002);
      const far = rim.filter(
        ({ lat }) =>
          (lat - rim[0].lat) / (rim[rim.length - 1].lat - rim[0].lat) >= 0.84,
      );
      expect(far.length).toBeGreaterThan(0);
      const farLift = () =>
        Math.max(
          ...far.map(({ point, i }) =>
            sample.fromBufferAttribute(pos, i).distanceTo(point),
          ),
        );
      expect(farLift()).toBeLessThan(1e-6);
      peel.update(0.96, false);
      expect(farLift()).toBeGreaterThan(0.00005);
      // The wave passes two posterior rim landmarks while the terminal vertex
      // is still seated. At the finish, only the small free corner still moves.
      const farBand = (lo: number, hi: number) =>
        far.filter(({ lat }) => {
          const along =
            (lat - rim[0].lat) / (rim[rim.length - 1].lat - rim[0].lat);
          return along >= lo && along <= hi;
        });
      const displacement = (band: typeof far) =>
        Math.max(
          ...band.map(({ point, i }) =>
            sample.fromBufferAttribute(pos, i).distanceTo(point),
          ),
        );
      const tip = rim[rim.length - 1];
      for (const [progress, lo, hi] of [
        [0.889, 0.84, 0.87],
        [0.94, 0.9, 0.93],
      ]) {
        peel.update(progress, false);
        expect(displacement(farBand(lo, hi))).toBeGreaterThan(0.000035);
        expect(displacement([tip])).toBeLessThan(1e-6);
      }
      peel.update(0.974, false);
      const settling = home.map((_, i) =>
        new T.Vector3().fromBufferAttribute(pos, i),
      );
      peel.update(1, false);
      let outsideCorner = 0;
      for (const [i, point] of home.entries()) {
        const along =
          (Math.acos(point.z / point.length()) - rim[0].lat) /
          (rim[rim.length - 1].lat - rim[0].lat);
        const depth =
          (Math.atan2(point.y, point.x) + Math.PI / 4) *
          Math.hypot(point.x, point.y);
        if (along <= 0.93 || depth >= rimWidth + 0.00002)
          outsideCorner = Math.max(
            outsideCorner,
            sample.fromBufferAttribute(pos, i).distanceTo(settling[i]),
          );
      }
      expect(outsideCorner).toBeLessThan(1e-6);
      expect(
        sample.fromBufferAttribute(pos, tip.i).distanceTo(settling[tip.i]),
      ).toBeGreaterThan(0.00005);
      peel.update(0.974, false);
      expect(
        sample.fromBufferAttribute(pos, tip.i).distanceTo(settling[tip.i]),
      ).toBeLessThan(1e-9);
      peel.update(0.79, false);
      const reverse = peel.anchor.clone();
      peel.update(0.67, false);
      peel.update(0.79, false);
      expect(peel.anchor.distanceTo(reverse)).toBeLessThan(1e-9);
      for (const { i } of rim) {
        const edge = new T.Vector3().fromBufferAttribute(pos, i);
        const underside = new T.Vector3().fromBufferAttribute(
          pos,
          i + home.length,
        );
        expect(edge.distanceTo(underside)).toBeLessThan(0.00011);
      }
      peel.update(0.25, false);
      let seated = 0;
      let tilted = 0;
      let visiblyLifted = 0;
      for (const [i, original] of home.entries()) {
        const skin = new T.Vector3().fromBufferAttribute(pos, i);
        const lift = skin.distanceTo(original);
        if (lift < 0.000002) seated++;
        if (lift > 0.00005) visiblyLifted++;
        const lining = new T.Vector3().fromBufferAttribute(
          pos,
          i + home.length,
        );
        // The loose lip already tilts visibly while the body stays seated.
        if (skin.sub(lining).angleTo(original) > Math.PI / 6) tilted++;
      }
      expect(seated / home.length).toBeGreaterThan(0.8);
      expect(tilted).toBeGreaterThan(0);
      peel.update(0.5, false);
      const middle = peel.anchor.clone();
      const moved = home.filter(
        (pt, i) =>
          pt.distanceTo(new T.Vector3().fromBufferAttribute(pos, i)) > 0.00005,
      ).length;
      const turnedBack = home.some((original, i) => {
        const normal = new T.Vector3().fromBufferAttribute(
          peel.mesh.geometry.getAttribute("normal"),
          i,
        );
        return normal.dot(original) < 0;
      });
      expect(turnedBack).toBe(true);
      expect(moved).toBeGreaterThan(visiblyLifted);
      expect(moved / home.length).toBeLessThan(0.5);
      peel.update(1, false);
      expect(peel.anchor.distanceTo(rest)).toBeGreaterThan(0.003);
      // Even fully open, a band of the original sheet conforms to the globe.
      const stationary = home.filter(
        (pt, i) =>
          pt.distanceTo(new T.Vector3().fromBufferAttribute(pos, i)) < 0.000002,
      );
      expect(stationary.length / home.length).toBeGreaterThan(0.2);
      peel.update(0.5, false);
      expect(peel.anchor.distanceTo(middle)).toBeLessThan(1e-9);
      peel.update(0, false);
      expect(body.geometry).toBe(source);
      expect(peel.mesh.visible).toBe(false);
      expect(peel.anchor.distanceTo(rest)).toBeLessThan(1e-9);
      peel.dispose();
      source.dispose();
      material.dispose();
    }
  }
  for (let i = 0; i <= 100; i++) {
    const opening = i / 100;
    const stages = (["Sclera", "Choroid", "Retina"] as const).map((coat) =>
      peelProgress(coat, opening),
    );
    expect(
      stages.filter((stage) => stage > 0 && stage < 1).length,
    ).toBeLessThanOrEqual(1);
    expect(stages[0]).toBeGreaterThanOrEqual(stages[1]);
    expect(stages[1]).toBeGreaterThanOrEqual(stages[2]);
  }
});

test("scrolling into the wall and back restores each section", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const eye = page.locator("canvas");
  await expect(eye).toHaveAttribute("data-pose", "0.000");
  const figures = page.getByRole("navigation", { name: "Figure navigation" });
  await expect(
    figures.getByRole("link", { name: /^Previous view/ }),
  ).toHaveCount(0);
  await figures.getByRole("link", { name: /^Next view/ }).click();
  await expect(page.locator(".study")).toHaveAttribute(
    "data-reading",
    "surface",
  );
  await figures.getByRole("link", { name: /^Previous view/ }).click();
  await expect(page.locator(".study")).toHaveAttribute(
    "data-reading",
    "overview",
  );
  async function visit(id: string) {
    await page
      .locator("#" + id)
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await expect(page.locator(".study")).toHaveAttribute("data-reading", id);
  }
  await visit("cornea");
  await expect(eye).toHaveAttribute("data-pose", "0.320");
  await visit("layers");
  await expect
    .poll(async () => Number(await eye.getAttribute("data-pose")))
    .toBeGreaterThan(0.55);
  const middle = await eye.getAttribute("data-pose");
  expect(Number(middle)).toBeLessThan(0.95);
  await visit("anatomy");
  await expect(eye).toHaveAttribute("data-pose", "1.000");
  await visit("layers");
  await expect(eye).toHaveAttribute("data-pose", middle!);
  await visit("overview");
  await expect(eye).toHaveAttribute("data-pose", "0.000");
});

test("tissue emerges at the projected rim and spreads across both reading surfaces", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", "0.000");
  // Isolate the mask pixels from the eye and text without changing their layout.
  await page.addStyleTag({
    content: `
    .pages, .specimen { visibility: hidden }
    .tissue-backdrop[data-ground="print"] { background: #000 }
    .incoming-print { background: #fff }
  `,
  });
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const tops = await page
      .locator(".spread")
      .evaluateAll((els) =>
        els.map(
          (el) =>
            el.getBoundingClientRect().top +
            scrollY -
            parseFloat(getComputedStyle(el).scrollMarginTop),
        ),
      );
    const backdrop = page.locator(".reading-backdrop");
    async function sample(opening: number) {
      let lo = 0.15,
        hi = 0.63;
      for (let i = 0; i < 22; i++) {
        const mid = (lo + hi) / 2;
        if (poseAt(mid).explode < opening) lo = mid;
        else hi = mid;
      }
      const index = readings.findIndex((r) => r.pose >= hi) - 1;
      const travel =
        (hi - readings[index].pose) /
        (readings[index + 1].pose - readings[index].pose);
      const y =
        tops[index] + (tops[index + 1] - tops[index]) * (0.14 + 0.86 * travel);
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await expect
        .poll(async () =>
          Math.abs(
            Number(await page.locator("canvas").getAttribute("data-pose")) -
              opening,
          ),
        )
        .toBeLessThan(0.002);
      const [transform, mobileTransform] = await page
        .locator(".tissue-backdrop ellipse")
        .evaluateAll((nodes) =>
          nodes.map((node) => node.getAttribute("transform")),
        );
      const [x, yLocal] = transform!.match(/[-\d.]+/g)!.map(Number);
      const box = (await backdrop.boundingBox())!;
      if (width === 390) expect(mobileTransform).toBe(transform);
      const { data, info } = await sharp(await page.screenshot())
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const pixel = (px: number, py: number) =>
        data[(Math.round(py) * info.width + Math.round(px)) * info.channels];
      expect(pixel(x + box.x, yLocal + box.y)).toBeGreaterThan(245);
      expect(pixel(box.x + 2, box.y + box.height - 4)).toBeLessThan(12);
      let exposed = 0;
      for (let row = Math.ceil(box.y + 2); row < info.height; row += 4)
        for (let col = 1; col < box.width; col += 4)
          if (pixel(col, row) > 160) exposed++;
      return exposed;
    }
    for (const [start, duration, print] of [
      [0, 0.4, "choroid-plate"],
      [0.4, 0.33, "fundus-plate"],
    ] as const) {
      const early = await sample(start + duration * 0.24);
      expect(
        await backdrop
          .locator(".incoming-print")
          .evaluate((el) =>
            getComputedStyle(el).getPropertyValue("--to-print"),
          ),
      ).toContain(print);
      const later = await sample(start + duration * 0.66);
      expect(later).toBeGreaterThan(early * 3);
      const rewound = await sample(start + duration * 0.24);
      expect(Math.abs(rewound - early)).toBeLessThan(early * 0.1);
    }
  }
});

test("the cover loads exterior textures before internal tissue maps", async ({
  page,
}) => {
  const requested = new Set<string>();
  page.on("request", (request) =>
    requested.add(new URL(request.url()).pathname),
  );
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", "0.000");
  expect([...requested].some((path) => path.endsWith("/sclera.ktx2"))).toBe(
    true,
  );
  expect([...requested].some((path) => path.endsWith("/retina.ktx2"))).toBe(
    false,
  );
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Anatomy" })
    .click();
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", "1.000");
  await expect
    .poll(() => [...requested].some((path) => path.endsWith("/retina.ktx2")))
    .toBe(true);
});

test("opening and closing the explorer preserves the reading place, pigment and canvas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#colour");
  await expect(page.locator(".study")).toHaveAttribute(
    "data-reading",
    "colour",
  );
  await page.getByRole("button", { name: "Hazel", exact: true }).click();
  const before = await page.evaluate(() => scrollY);
  const canvas = await page.locator("canvas").elementHandle();
  const opener = page.getByRole("button", { name: "Enter experience" });
  await opener.click();
  await expect(
    page.getByRole("dialog", { name: "Anatomy explorer" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#explore$/);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/#colour$/);
  await expect(opener).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Hazel", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(
    3,
  );
  expect(
    await page
      .locator("canvas")
      .evaluate((node, original) => node === original, canvas),
  ).toBe(true);
  await page.goForward();
  await expect(
    page.getByRole("dialog", { name: "Anatomy explorer" }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

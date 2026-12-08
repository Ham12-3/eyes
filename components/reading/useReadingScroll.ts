"use client";
import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { readings, sampleReading } from "@/lib/reading";
import { poseAt } from "@/lib/poses";
import { peelProgress, peelStages } from "@/lib/peel-stages";
import type { Coat } from "../three/section";
import { useEye, set } from "@/lib/state";
import { useReading } from "./ReadingContext";

export function useReadingScroll(container: RefObject<HTMLElement | null>) {
  const { motion } = useReading();
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);
    const sections = readings.map(({ id }) => document.getElementById(id)!);
    const field = root.querySelector<HTMLElement>(".model-field")!;
    const study = root.querySelector<HTMLElement>(".study")!;
    const backdrops = [
      ...root.querySelectorAll<HTMLElement>(".tissue-backdrop"),
    ].map((el) => ({
      el,
      ellipse: el.querySelector("ellipse")!,
      left: 0,
      width: 0,
    }));
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let tops: number[] = [];
    let reading: ReturnType<typeof sampleReading>;
    let fieldTop = 0,
      fieldLeft = 0,
      fieldWidth = 0,
      fieldHeight = 0,
      pageHeight = 0;
    const measure = () => {
      tops = sections.map(
        (section) =>
          section.getBoundingClientRect().top +
          scrollY -
          parseFloat(getComputedStyle(section).scrollMarginTop || "0"),
      );
      const rect = field.getBoundingClientRect();
      fieldTop = rect.top - study.getBoundingClientRect().top;
      fieldLeft = rect.left;
      fieldWidth = rect.width;
      fieldHeight = rect.height;
      for (const target of backdrops) {
        const box = target.el.getBoundingClientRect();
        target.left = box.left;
        target.width = box.width;
      }
      pageHeight = backdrops[0].el.clientHeight;
    };
    // Both sticky surfaces share one reveal in viewport pixels. The short
    // mobile figure therefore shows the same part of the crease as the page.
    const paint: NonNullable<typeof motion.paintPrint> = (opening, project) => {
      if (!reading || useEye.getState().explore) return;
      const { index, travel } = reading;
      let from = readings[index].print;
      let to = readings[Math.min(index + 1, readings.length - 1)].print;
      let coat: Coat = index === 4 ? "Retina" : "Sclera";
      let progress = travel;
      if (index >= 1 && index <= 3) {
        if (preference.matches) opening = poseAt(reading.progress).explode;
        const outer = opening < peelStages[0].end;
        coat = outer ? "Sclera" : "Choroid";
        from = outer ? readings[2].print : readings[3].print;
        to = outer ? readings[3].print : readings[4].print;
        progress = peelProgress(coat, opening);
      }
      const [cx, cy, fx, fy] = project(coat, progress);
      const dx = (fx - cx) * fieldWidth,
        dy = (fy - cy) * fieldHeight;
      const x = fieldLeft + cx * fieldWidth + dx / 2;
      const y = fieldTop + cy * fieldHeight + dy / 2;
      const span = Math.hypot(dx, dy);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      // First trace the narrow rim. Broaden the exposed field once the sheet
      // starts to lift, reaching every corner before the base print changes.
      const spread = Math.max(0, (progress - 0.34) / 0.66);
      const reach =
        Math.hypot(
          Math.max(x, backdrops[0].width - x),
          Math.max(y, pageHeight - y),
        ) / 0.78;
      // The globe occludes the first few pixels of the reveal. Let a small
      // patch reach its silhouette while the rest of the rim is still seated.
      const lip = Math.min(1, progress / 0.18);
      const width =
        Math.min(fieldWidth, fieldHeight) *
          (0.21 * lip * lip * (3 - 2 * lip) + 0.24 * progress) *
          (1 - spread) +
        reach * spread * spread * (3 - 2 * spread);
      for (const { el, ellipse, left, width: visibleWidth } of backdrops) {
        if (!visibleWidth) continue;
        el.dataset.ground = from ? "print" : "cover";
        if (from)
          el.style.setProperty("--from-print", `url("/textures/${from}.webp")`);
        if (to)
          el.style.setProperty("--to-print", `url("/textures/${to}.webp")`);
        ellipse.setAttribute(
          "transform",
          `translate(${(x - left).toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`,
        );
        ellipse.setAttribute(
          "rx",
          (from === to ? 0 : width + span / 2).toFixed(2),
        );
        ellipse.setAttribute("ry", width.toFixed(2));
      }
    };
    motion.paintPrint = paint;
    const update = () => {
      if (!tops.length) return;
      reading = sampleReading(scrollY, tops);
      const state = useEye.getState();
      if (!state.ready || state.failed)
        paint(poseAt(reading.progress).explode, (_, p) => [
          0.48,
          0.61,
          0.48 + 0.32 * p,
          0.61 - 0.18 * p,
        ]);
      motion.reduced = preference.matches;
      motion.progress = preference.matches
        ? readings[reading.chapter + 1].pose
        : reading.progress;
      if (state.chapter !== reading.chapter)
        set({
          chapter: reading.chapter,
          ...(!state.explore ? { selected: null, isolate: false } : {}),
        });
      motion.request();
    };
    measure();
    update();
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom top",
      onUpdate: update,
      onRefresh: () => {
        measure();
        update();
      },
    });
    let frame = 0;
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => trigger.refresh());
    };
    const observer = new ResizeObserver(refresh);
    sections.forEach((el) => observer.observe(el));
    observer.observe(field);
    preference.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      trigger.kill();
      delete motion.paintPrint;
      preference.removeEventListener("change", update);
    };
  }, [container, motion]);
}

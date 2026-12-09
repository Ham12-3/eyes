"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { readings } from "@/lib/reading";
import { parts, names } from "@/lib/anatomy";
import { useEye, set } from "@/lib/state";
import { useReading } from "./ReadingContext";
import { AnatomyControls, CameraTools } from "../Controls";
import { Icon } from "../Icons";
import TissueBackdrop from "./TissueBackdrop";
const EyeScene = dynamic(() => import("../three/EyeScene"), { ssr: false });

export default function Study() {
  const stage = useRef<HTMLDivElement>(null);
  const { motion, openExplorer, closeExplorer } = useReading();
  const explore = useEye((s) => s.explore),
    chapter = useEye((s) => s.chapter),
    ready = useEye((s) => s.ready),
    failed = useEye((s) => s.failed),
    loading = useEye((s) => s.loading);
  const index = Math.max(0, chapter + 1);
  const previous = readings[index - 1],
    next = readings[index + 1];
  const drag = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  useEffect(() => {
    if (!explore || !stage.current) return;
    const root = stage.current,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    root
      .querySelector<HTMLButtonElement>(".leave")
      ?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeExplorer();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          "a[href],button:not(:disabled),select,input",
        ),
      ).filter((el) => !el.matches(":disabled") && el.getClientRects().length);
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    root.addEventListener("keydown", key);
    return () => {
      root.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
    };
  }, [explore, closeExplorer]);
  const release = () => {
    drag.current = null;
    motion.pointerX = motion.pointerY = 0;
    motion.request();
  };
  return (
    <div
      className="study"
      ref={stage}
      data-explorer={explore}
      data-reading={readings[index].id}
      role={explore ? "dialog" : undefined}
      aria-modal={explore || undefined}
      aria-label={explore ? "Anatomy explorer" : undefined}
    >
      <TissueBackdrop surface="figure" />
      {explore && (
        <div className="explorer-title">
          <span>Anatomy explorer</span>
          <button className="leave" onClick={closeExplorer}>
            Return to chapters <Icon name="close" size={16} />
          </button>
        </div>
      )}
      <figure className="specimen">
        <div
          className="model-field"
          role="group"
          aria-label="Interactive human eye model"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              yaw: useEye.getState().yaw,
              pitch: useEye.getState().pitch,
            };
            if (e.target instanceof HTMLCanvasElement)
              e.target.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d && (e.buttons || e.pointerType === "touch")) {
              const dx = e.clientX - d.x,
                dy = e.clientY - d.y;
              if (explore)
                set({
                  yaw: d.yaw + dx * 0.009,
                  pitch: Math.max(-1.45, Math.min(1.45, d.pitch + dy * 0.007)),
                });
              else {
                motion.pointerX = Math.max(-2, Math.min(2, dx * 0.023));
                motion.pointerY = Math.max(-1, Math.min(1, dy * 0.018));
              }
            } else if (e.pointerType === "mouse") {
              const rect = e.currentTarget.getBoundingClientRect();
              motion.pointerX = (2 * (e.clientX - rect.left)) / rect.width - 1;
              motion.pointerY = (2 * (e.clientY - rect.top)) / rect.height - 1;
            }
            motion.request();
          }}
          onPointerLeave={() => {
            if (!drag.current) release();
          }}
          onPointerUp={release}
          onPointerCancel={release}
        >
          {!failed ? (
            <div className="renderer">
              <EyeScene />
            </div>
          ) : (
            <div className="fallback">
              <img
                src="/reference-eye.webp"
                alt="Anterior view of the assembled eye"
              />
              <button
                onClick={async () => {
                  const { clearEyeRequests } = await import(
                    "../three/eyeAssets"
                  );
                  clearEyeRequests();
                  set({ failed: false, ready: false, loading: 0 });
                }}
              >
                Retry interactive model
              </button>
            </div>
          )}
          {ready && !failed && (
            <span className="sr-only">Interactive eye ready</span>
          )}
          <div className="annotations">
            {names.map((n) => (
              <button
                hidden
                data-anchor={n}
                className="annotation part-note"
                key={n}
                onClick={() =>
                  explore
                    ? set({ selected: n, isolate: false })
                    : openExplorer(n)
                }
              >
                <svg overflow="visible" aria-hidden="true">
                  <line />
                  <circle r="1.8" />
                </svg>
                <span>{parts[n][0]}</span>
              </button>
            ))}
          </div>
          {!ready && !failed && (
            <div className="loading" role="status">
              <span>Loading the specimen</span>
              <strong>{loading}%</strong>
              <progress max="100" value={loading} />
            </div>
          )}
        </div>
        <figcaption>
          <span className="figure-caption">
            {!explore && <span className="figure-index">Fig. {index + 1}</span>}
            <span>
              {failed
                ? "Reference view"
                : explore
                  ? "Drag to orbit"
                  : readings[index].caption}
            </span>
          </span>
          <div className="figure-tools">
            {explore ? (
              <CameraTools />
            ) : (
              <span className="figure-hint">Drag to rotate</span>
            )}
            {!explore && (
              <nav aria-label="Figure navigation">
                {previous && (
                  <a
                    className="previous-view"
                    href={"#" + previous.id}
                    aria-label={"Previous view: " + previous.caption}
                  >
                    <Icon name="arrow" />
                  </a>
                )}
                {next && (
                  <a
                    href={"#" + next.id}
                    aria-label={"Next view: " + next.caption}
                  >
                    <Icon name="arrow" />
                  </a>
                )}
              </nav>
            )}
          </div>
        </figcaption>
      </figure>
      {explore && (
        <aside className="inspector">
          <AnatomyControls mode="explorer" />
        </aside>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useReading } from "./reading/ReadingContext";
import { defaults, set, useEye, type Quality } from "@/lib/state";
import { names, parts, presets, type Part } from "@/lib/anatomy";
import { Icon } from "./Icons";
import { peelProgress, peelStages, peelStep } from "@/lib/peel-stages";

export function VisualPathway() {
  const { openExplorer } = useReading();
  return (
    <ol
      className="visual-path"
      aria-label="Follow the path of light and the visual signal"
    >
      {(["Cornea", "Lens", "Retina", "OpticNerve"] as const).map((part, i) => (
        <li key={part}>
          {i > 0 && <Icon name="arrow" size={14} />}
          <button onClick={() => openExplorer(part)}>{parts[part][0]}</button>
        </li>
      ))}
    </ol>
  );
}

export function TissueSamples({
  tissues,
}: {
  tissues: ("Iris" | "Sclera" | "Choroid" | "Retina")[];
}) {
  const { openExplorer } = useReading();
  return (
    <div
      className="tissue-pair"
      role="group"
      aria-label="Inspect these tissues"
    >
      {tissues.map((tissue) => (
        <button
          key={tissue}
          onClick={() => openExplorer(tissue)}
          aria-label={"Inspect " + tissue.toLowerCase() + " in explorer"}
        >
          <img
            src={
              tissue === "Iris"
                ? "/textures/iris-quarter.webp"
                : "/textures/" + tissue.toLowerCase() + "-detail.webp"
            }
            alt=""
            loading="lazy"
            width="420"
            height="140"
          />
          <span>
            {tissue}
            <Icon name="up" size={14} />
          </span>
        </button>
      ))}
    </div>
  );
}
function Slider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  change,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  change: (n: number) => void;
}) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
}
export function ColourControls() {
  const s = useEye(
      useShallow(
        ({
          colour,
          pupil,
          pigment,
          ring,
          variation,
          contact,
          tint,
          intensity,
          pattern,
          outer,
        }) => ({
          colour,
          pupil,
          pigment,
          ring,
          variation,
          contact,
          tint,
          intensity,
          pattern,
          outer,
        }),
      ),
    ),
    [advanced, show] = useState(false);
  const name =
    presets.find((p) => p[1].toLowerCase() === s.colour.toLowerCase())?.[0] ??
    "Custom colour";
  return (
    <div className="colours">
      <div className="colour-current">
        <span>{name}</span>
        <span className="mono">{s.colour.toUpperCase()}</span>
      </div>
      <div className="swatches">
        {presets.map(([label, hex]) => (
          <button
            key={hex}
            aria-label={label}
            title={label}
            aria-pressed={s.colour.toLowerCase() === hex.toLowerCase()}
            onClick={() => set({ colour: hex })}
            style={{ "--swatch": hex } as React.CSSProperties}
          >
            <span className="pigment-sample" />
            <span>{label}</span>
          </button>
        ))}
        <label className="custom-swatch" title="Custom colour">
          <span aria-hidden="true">+</span> Custom colour
          <input
            type="color"
            aria-label="Custom iris colour"
            value={s.colour}
            onChange={(e) => set({ colour: e.target.value })}
          />
        </label>
      </div>
      {name === "Violet" && <small>Creative cosmetic colour</small>}
      <button
        className="text-button"
        aria-expanded={advanced}
        onClick={() => show(!advanced)}
      >
        Optical settings <Icon name="chevron" size={14} />
      </button>
      {advanced && (
        <div className="settings">
          <Slider
            label="Pupil radius (mm)"
            value={s.pupil}
            min={1}
            max={3.8}
            change={(pupil) => set({ pupil })}
          />
          <Slider
            label="Pigmentation"
            value={s.pigment}
            change={(pigment) => set({ pigment })}
          />
          <Slider
            label="Limbal ring"
            value={s.ring}
            change={(ring) => set({ ring })}
          />
          <Slider
            label="Colour variation"
            value={s.variation}
            change={(variation) => set({ variation })}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={s.contact}
              onChange={(e) => set({ contact: e.target.checked })}
            />{" "}
            Cosmetic contact lens
          </label>
          {s.contact && (
            <>
              <label className="slider">
                Contact colour
                <input
                  type="color"
                  value={s.tint}
                  onChange={(e) => set({ tint: e.target.value })}
                />
              </label>
              <Slider
                label="Tint intensity"
                value={s.intensity}
                change={(intensity) => set({ intensity })}
              />
              <Slider
                label="Pattern visibility"
                value={s.pattern}
                change={(pattern) => set({ pattern })}
              />
              <Slider
                label="Outer ring"
                value={s.outer}
                change={(outer) => set({ outer })}
              />
            </>
          )}
          <button className="text-button" onClick={() => set(defaults)}>
            Reset to Ocean Blue
          </button>
        </div>
      )}
    </div>
  );
}
function PeelControl({
  opening,
  isolated,
}: {
  opening: number;
  isolated: boolean;
}) {
  const active =
    peelStages.find((stage) => opening < stage.end) ?? peelStages[2];
  const phase =
    opening === 0
      ? "Assembled eye"
      : opening === 1
        ? "All layers open"
        : active.name;
  const percent = Math.round(peelProgress(active.name, opening) * 100);
  const description = isolated
    ? "Isolated structure"
    : opening > 0 && opening < 1
      ? phase + ", " + percent + "% peeled"
      : phase;
  return (
    <fieldset className="peel-control" disabled={isolated}>
      <legend>Layer peel</legend>
      <div className="peel-state">
        <strong>{isolated ? "Isolated structure" : phase}</strong>
        {!isolated && opening > 0 && opening < 1 && <span>{percent}%</span>}
      </div>
      <input
        type="range"
        aria-label="Layer peel"
        aria-valuetext={description}
        min={0}
        max={1}
        step={peelStep}
        value={opening}
        onChange={(e) => set({ explosion: Number(e.target.value) })}
      />
      <div className="peel-stages">
        {peelStages.map(({ name, start, end }) => (
          <button
            key={name}
            type="button"
            style={{ flexGrow: end - start }}
            aria-label={"View " + name.toLowerCase() + " peel"}
            onClick={() =>
              set({
                explosion: Math.round((start + end) / 2 / peelStep) * peelStep,
              })
            }
          >
            <span className={"tissue-track track-" + name.toLowerCase()} />
            {name}
          </button>
        ))}
      </div>
      <button
        className="text-button"
        onClick={() => set({ explosion: opening > 0.5 ? 0 : 1 })}
      >
        {opening > 0.5 ? "Close layers" : "Peel layers"}
      </button>
    </fieldset>
  );
}

export function AnatomyControls({ mode }: { mode: "reading" | "explorer" }) {
  const { openExplorer } = useReading();
  const s = useEye(
    useShallow(({ selected, isolate, explosion, labels, cut }) => ({
      selected,
      isolate,
      explosion,
      labels,
      cut,
    })),
  );
  return (
    <div className="anatomy-controls">
      {mode === "explorer" && (
        <PeelControl opening={s.explosion} isolated={s.isolate} />
      )}
      {mode === "reading" ? (
        <div className="structure-key" role="group" aria-label="Structure">
          {(
            [
              [
                "Front of the eye",
                [
                  "Cornea",
                  "AqueousHumour",
                  "Iris",
                  "Lens",
                  "ZonularFibres",
                  "CiliaryBody",
                ],
              ],
              [
                "Globe and nerve",
                ["VitreousHumour", "Retina", "Choroid", "Sclera", "OpticNerve"],
              ],
            ] as const
          ).map(([group, items]) => (
            <section key={group}>
              <h3>{group}</h3>
              {items.map((part) => (
                <button
                  key={part}
                  aria-pressed={s.selected === part}
                  onClick={() =>
                    set({
                      selected: s.selected === part ? null : part,
                      isolate: false,
                    })
                  }
                >
                  {parts[part][0]}
                </button>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <label className="picker">
          Structure
          <select
            aria-label="Structure"
            value={s.selected ?? ""}
            onChange={(e) =>
              set({
                selected: (e.target.value as Part) || null,
                isolate: false,
              })
            }
          >
            <option value="">Complete eye</option>
            {names.map((n) => (
              <option value={n} key={n}>
                {parts[n][0]}
              </option>
            ))}
          </select>
        </label>
      )}
      {s.selected && (
        <p className="part-info">
          <b>{parts[s.selected][2]}</b>
          {parts[s.selected][1]}
        </p>
      )}
      {mode === "explorer" ? (
        <>
          <div className="toolrow" role="group" aria-label="Display options">
            <button
              aria-pressed={s.labels}
              onClick={() => set({ labels: !s.labels })}
            >
              Labels
            </button>
            <button aria-pressed={s.cut} onClick={() => set({ cut: !s.cut })}>
              Section optics
            </button>
            <button
              disabled={!s.selected}
              aria-pressed={s.isolate}
              onClick={() => set({ isolate: !s.isolate })}
            >
              Isolate
            </button>
          </div>
        </>
      ) : (
        <button
          className="cta"
          onClick={() => openExplorer(s.selected ?? undefined)}
        >
          Open explorer <Icon name="up" />
        </button>
      )}
    </div>
  );
}
export function CameraTools() {
  const yaw = useEye((state) => state.yaw);
  const zoom = useEye((state) => state.zoom);
  return (
    <div className="camera-tools" role="group" aria-label="Camera controls">
      <button
        aria-label="Rotate left"
        title="Rotate left"
        onClick={() => set({ yaw: yaw - 0.22 })}
      >
        ↶
      </button>
      <button
        aria-label="Rotate right"
        title="Rotate right"
        onClick={() => set({ yaw: yaw + 0.22 })}
      >
        ↷
      </button>
      <button
        aria-label="Zoom out"
        title="Zoom out"
        onClick={() => set({ zoom: Math.max(0.65, zoom - 0.15) })}
      >
        −
      </button>
      <button
        aria-label="Zoom in"
        title="Zoom in"
        onClick={() => set({ zoom: Math.min(2.4, zoom + 0.15) })}
      >
        +
      </button>
      <button
        onClick={() =>
          set({
            yaw: 0,
            pitch: 0,
            zoom: 1,
            isolate: false,
            selected: null,
          })
        }
      >
        Reset camera
      </button>
    </div>
  );
}

export function QualitySelect() {
  const q = useEye((s) => s.quality);
  return (
    <label className="quality">
      Quality{" "}
      <select
        aria-label="Quality"
        value={q}
        onChange={(e) => set({ quality: e.target.value as Quality })}
      >
        {["auto", "high", "balanced", "low"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

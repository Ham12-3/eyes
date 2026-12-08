import { create } from "zustand";
import type { Part } from "./anatomy";
export type Quality = "auto" | "high" | "balanced" | "low";
export const defaults = {
  colour: "#3979B7",
  pigment: 0.5,
  ring: 0.65,
  variation: 0.55,
  pupil: 1.67,
  contact: false,
  tint: "#76afa0",
  intensity: 0.45,
  pattern: 0.5,
  outer: 0.45,
};
const initial = {
  ...defaults,
  chapter: -1,
  explore: false,
  selected: null as Part | null,
  isolate: false,
  cut: false,
  labels: true,
  explosion: 1,
  zoom: 1,
  yaw: 0,
  pitch: 0,
  quality: "auto" as Quality,
  ready: false,
  failed: false,
  loading: 0,
};
export const useEye = create<typeof initial>(() => initial);
export const set = useEye.setState;

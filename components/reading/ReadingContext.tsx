"use client";
import { createContext, useContext, useRef, type ReactNode } from "react";
import type { Part } from "@/lib/anatomy";
import type { Coat } from "../three/section";
// Coordinates are fractions of the live model field, independent of pixel ratio.
type RimProjection = (
  coat: Coat,
  progress: number,
) => readonly [number, number, number, number];
type Motion = {
  progress: number;
  pointerX: number;
  pointerY: number;
  reduced: boolean;
  request: () => void;
  paintPrint?: (opening: number, project: RimProjection) => void;
};
type Reading = {
  motion: Motion;
  openExplorer: (part?: Part) => void;
  closeExplorer: () => void;
};
const Context = createContext<Reading | null>(null);
export function useReading() {
  const reader = useContext(Context);
  if (!reader) throw new Error("The eye requires a reading context");
  return reader;
}
export function ReadingProvider({
  children,
  openExplorer,
  closeExplorer,
}: {
  children: ReactNode;
  openExplorer: Reading["openExplorer"];
  closeExplorer: () => void;
}) {
  const motion = useRef<Motion>({
    progress: 0,
    pointerX: 0,
    pointerY: 0,
    reduced: false,
    request: () => {},
  });
  return (
    <Context.Provider
      value={{ motion: motion.current, openExplorer, closeExplorer }}
    >
      {children}
    </Context.Provider>
  );
}

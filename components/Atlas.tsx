"use client";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { set, useEye } from "@/lib/state";
import type { Part } from "@/lib/anatomy";
import { ReadingProvider } from "./reading/ReadingContext";
import { useReadingScroll } from "./reading/useReadingScroll";
import Header from "./reading/Header";
import Study from "./reading/Study";
import TissueBackdrop from "./reading/TissueBackdrop";
import Colophon from "./reading/Colophon";

function Journey({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null),
    explore = useEye((s) => s.explore);
  useReadingScroll(ref);
  return (
    <section id="journey" ref={ref} aria-label="Eye study">
      <TissueBackdrop surface="reading" />
      <Study />
      <div className="pages" inert={explore}>
        {children}
      </div>
    </section>
  );
}
const neutral = {
  selected: null,
  isolate: false,
  cut: false,
  zoom: 1,
  pitch: 0,
  yaw: 0,
  explosion: 1,
};
export default function Atlas({
  children,
  notes,
}: {
  children: ReactNode;
  notes: ReactNode;
}) {
  const explore = useEye((s) => s.explore);
  const opener = useRef<HTMLElement | null>(null);
  const openExplorer = useCallback((part?: Part) => {
    if (!useEye.getState().explore) {
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      history.pushState(
        { ...history.state, irisExplorer: true },
        "",
        "#explore",
      );
    }
    set({ ...neutral, explore: true, labels: true, selected: part ?? null });
  }, []);
  const leave = useCallback(() => {
    set({ ...neutral, explore: false });
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }, []);
  const closeExplorer = useCallback(() => {
    if (history.state?.irisExplorer) {
      history.back();
      return;
    }
    history.replaceState(history.state, "", "#anatomy");
    leave();
    requestAnimationFrame(() =>
      document
        .getElementById("anatomy")
        ?.scrollIntoView({ behavior: "instant" }),
    );
  }, [leave]);
  useEffect(() => {
    const sync = () => {
      if (location.hash === "#explore") {
        if (!useEye.getState().explore)
          set({ ...neutral, explore: true, labels: true });
      } else if (useEye.getState().explore) leave();
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [leave]);
  return (
    <ReadingProvider openExplorer={openExplorer} closeExplorer={closeExplorer}>
      <a className="skip" href="#field-notes" inert={explore}>
        Skip cinematic experience
      </a>
      <Header />
      <main>
        <Journey>{children}</Journey>
        <div inert={explore}>{notes}</div>
      </main>
      <div inert={explore}>
        <Colophon />
      </div>
    </ReadingProvider>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icons";
import { Wordmark } from "./Header";
import { QualitySelect } from "../Controls";
export default function Colophon() {
  const [credits, show] = useState<"references" | "credits" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (credits) dialog.current?.showModal();
    else dialog.current?.close();
  }, [credits]);
  return (
    <>
      {" "}
      <footer>
        <div className="footer-top">
          <a href="#overview" aria-label="IRIS home">
            <Wordmark />
          </a>
          <div className="footer-col">
            <span>Atlas</span>
            <a href="#surface">The surface</a>
            <a href="#anatomy">Anatomy</a>
            <a href="#colour">Colour experience</a>
            <a href="#field-notes">Field notes</a>
          </div>
          <div className="footer-col">
            <span>Sources</span>
            <button onClick={() => show("references")}>
              Scientific references
            </button>
            <button onClick={() => show("credits")}>
              Model &amp; texture credits
            </button>
          </div>
          <div className="footer-col">
            <span>Display</span>
            <QualitySelect />
          </div>
        </div>
        <p className="footer-mark" aria-hidden="true">
          Anatomy of the eye
        </p>
        <div className="footer-base">
          <span>2026 · IRIS interactive anatomy atlas</span>
          <button
            onClick={() =>
              document.getElementById("overview")?.scrollIntoView()
            }
          >
            Back to top ↑
          </button>
        </div>
      </footer>
      <dialog ref={dialog} onClose={() => show(null)}>
        <button
          className="dialog-close"
          aria-label="Close dialog"
          onClick={() => show(null)}
        >
          <Icon name="close" />
        </button>
        {credits === "references" ? (
          <>
            <h2>Scientific references</h2>
            <p>
              <a href="https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work">
                National Eye Institute · How the Eyes Work ↗
              </a>
            </p>
            <p>
              <a href="https://www.ncbi.nlm.nih.gov/books/NBK11534/">
                Webvision · Gross Anatomy of the Eye ↗
              </a>
            </p>
          </>
        ) : (
          <>
            <h2>Model &amp; texture credits</h2>
            <p>
              Original parametric anatomy built in Blender. The model represents
              a 24 mm adult globe. Tissue geometry and optical materials are
              educational approximations.
            </p>
            <p>
              Iris relief adapted from the MakeHuman system lightblue eye
              texture, released under CC0.
            </p>
            <a href="https://www.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html">
              MakeHuman Community ↗
            </a>
          </>
        )}
      </dialog>
    </>
  );
}

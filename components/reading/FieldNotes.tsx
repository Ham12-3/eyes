"use client";
import { useState } from "react";
import { facts, names, parts } from "@/lib/anatomy";
import { useReading } from "./ReadingContext";
import { Icon } from "../Icons";
export default function FieldNotes() {
  const [fact, open] = useState<number | null>(0);
  const { openExplorer } = useReading();
  return (
    <section id="field-notes" tabIndex={-1}>
      <div className="statement">
        <p>About 24 millimetres across</p>
        <strong>
          Eleven structures. One path for light, from the cornea to the optic
          nerve.
        </strong>
      </div>
      <div className="notes-heading">
        <div className="notes-label">Field notes</div>
        <h2>How the eye works</h2>
        <p className="notes-help">
          Want a closer look?
          <br />
          Open any structure in the explorer.
        </p>
        <button className="block-link dark" onClick={() => openExplorer()}>
          <span>Open the explorer</span>
          <Icon name="return" size={16} />
        </button>
      </div>
      <div className="facts">
        {facts.map(([title, body], i) => (
          <div className="fact" key={title}>
            <button
              aria-expanded={fact === i}
              aria-controls={"fact-" + i}
              onClick={() => open(fact === i ? null : i)}
            >
              {title}
              <span aria-hidden="true">{fact === i ? "−" : "+"}</span>
            </button>
            <p id={"fact-" + i} hidden={fact !== i}>
              {body}
            </p>
          </div>
        ))}
      </div>
      <details className="atlas-index">
        <summary>Anatomical index · 11 structures</summary>
        <dl>
          {names.map((n) => (
            <div key={n}>
              <dt>
                <button
                  onClick={() => openExplorer(n)}
                  aria-label={"Inspect " + parts[n][0]}
                >
                  {parts[n][0]} <span aria-hidden="true">↗</span>
                </button>
              </dt>
              <dd>
                {parts[n][1]} {parts[n][2]}.
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

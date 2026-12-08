"use client";
import { useState } from "react";
import { facts, names, parts } from "@/lib/anatomy";
import { useReading } from "./ReadingContext";
export default function FieldNotes() {
  const [fact, open] = useState<number | null>(0);
  const { openExplorer } = useReading();
  return (
    <section id="field-notes" tabIndex={-1}>
      <div className="notes-heading">
        <div className="eyebrow">Field notes</div>
        <h2>
          Built to see.
          <br />
          <em>Designed to adapt.</em>
        </h2>
        <p>
          From the first bend of light to the signals that reach the brain, each
          structure has a distinct role.
        </p>
      </div>
      <div className="facts">
        {facts.map(([title, body], i) => (
          <div className="fact" key={title}>
            <button
              aria-expanded={fact === i}
              aria-controls={"fact-" + i}
              onClick={() => open(fact === i ? null : i)}
            >
              <small>0{i + 1}</small>
              {title}
              <span>{fact === i ? "−" : "+"}</span>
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

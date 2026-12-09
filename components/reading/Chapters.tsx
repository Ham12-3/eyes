import { coverStats, readings } from "@/lib/reading";
import {
  AnatomyControls,
  ColourControls,
  TissueSamples,
  VisualPathway,
} from "../Controls";
import { Icon } from "../Icons";

function Specs({ rows }: { rows: readonly (readonly [string, string])[] }) {
  if (!rows.length) return null;
  return (
    <dl className="spec-list" aria-label="Reference measurements">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Chapters() {
  return (
    <article className="reading-column" aria-label="Anatomy of human vision">
      <section
        className="spread cover"
        id="overview"
        aria-labelledby="cover-title"
      >
        <dl className="cover-stats">
          {coverStats.map(([label, value, unit]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value}
                {unit && <small>{unit}</small>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="cover-copy">
          <h1 id="cover-title">{readings[0].title}</h1>
          <p className="standfirst">{readings[0].body}</p>
          <a className="discover block-link" href="#surface">
            <span>Start at the surface</span>
            <Icon name="return" size={16} />
          </a>
        </div>
      </section>
      {readings.slice(1).map((plate, i) => (
        <section
          key={plate.id}
          className={"spread essay essay-" + i}
          id={plate.id}
          aria-labelledby={"title-" + plate.id}
        >
          <div className="essay-body">
            <p className="chapter-label">
              <span>{String(i + 1).padStart(2, "0")}</span>
              {plate.name}
            </p>
            <h2 id={"title-" + plate.id}>{plate.title}</h2>
            <p className="body-copy">{plate.body}</p>
            <Specs rows={plate.specs} />
            {plate.id === "surface" && (
              <TissueSamples tissues={["Iris", "Sclera"]} />
            )}
            {plate.id === "cornea" && (
              <TissueSamples tissues={["Sclera", "Choroid"]} />
            )}
            {plate.id === "layers" && (
              <TissueSamples tissues={["Choroid", "Retina"]} />
            )}
            {plate.id === "anatomy" && <AnatomyControls mode="reading" />}
            {plate.id === "colour" && <ColourControls />}
            {plate.id === "perspective" && <VisualPathway />}
            {plate.id === "perspective" && (
              <div className="final-links">
                <a className="block-link" href="#overview">
                  <span>Explore again</span>
                  <Icon name="return" size={16} />
                </a>
                <a className="block-link ghost" href="#anatomy">
                  <span>Discover the anatomy</span>
                  <Icon name="return" size={16} />
                </a>
              </div>
            )}
          </div>
        </section>
      ))}
    </article>
  );
}

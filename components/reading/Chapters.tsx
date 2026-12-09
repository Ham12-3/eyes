import { readings } from "@/lib/reading";
import { names } from "@/lib/anatomy";
import {
  AnatomyControls,
  ColourControls,
  TissueSamples,
  VisualPathway,
} from "../Controls";
import { Icon } from "../Icons";

export default function Chapters() {
  return (
    <article className="reading-column" aria-label="Anatomy of human vision">
      <section
        className="spread cover"
        id="overview"
        aria-labelledby="cover-title"
      >
        <div className="cover-copy">
          <p className="eyebrow">
            <span className="eyebrow-mark" aria-hidden="true" />
            Interactive anatomy atlas · {names.length} structures
          </p>
          <h1 id="cover-title">{readings[0].title}</h1>
          <p className="standfirst">{readings[0].body}</p>
          <a className="discover" href="#surface">
            <Icon name="down" size={19} />
            <span>Start at the surface</span>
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
            <h2 id={"title-" + plate.id}>{plate.title}</h2>
            <p className="body-copy">{plate.body}</p>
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
                <a className="ink-link" href="#overview">
                  Explore again <Icon name="arrow" />
                </a>
                <a className="ink-link" href="#anatomy">
                  Discover the anatomy <Icon name="up" />
                </a>
              </div>
            )}
          </div>
        </section>
      ))}
    </article>
  );
}

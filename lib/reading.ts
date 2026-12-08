// The position of each section in the document is measured after layout.
// Its pose marks the corresponding point on the anatomical animation.
export const readings = [
  {
    id: "overview",
    print: null,
    pose: 0,
    caption: "Human eye, anterior view",
    name: "Overview",
    title: "More than meets the eye.",
    body: "Explore the extraordinary architecture behind human vision.",
  },
  {
    id: "surface",
    print: "sclera-plate",
    pose: 0.13,
    caption: "The corneal surface",
    name: "The surface",
    title: "The architecture of sight.",
    body: "Trace the iris fibres outwards. Where the iris meets the white of the eye, the clear dome of the cornea joins the sclera. Together they form the outer coat of the globe.",
  },
  {
    id: "cornea",
    print: "sclera-plate",
    pose: 0.3,
    caption: "The sclera folds back",
    name: "Beneath the surface",
    title: "Precision begins at the surface.",
    body: "Watch the corner of the white sclera beside the cornea. As you scroll, a thin crease travels toward the back of the eye, uncovering the darker choroid beneath it.",
  },
  {
    id: "layers",
    print: "choroid-plate",
    pose: 0.48,
    caption: "The choroid lifts from the retina",
    name: "Anatomy in motion",
    title: "Every layer has a purpose.",
    body: "The dark choroid curls along the opening left by the sclera. Follow its loose edge to the thinner, warmer-coloured retina underneath.",
  },
  {
    id: "anatomy",
    print: "fundus-plate",
    pose: 0.63,
    caption: "The three coats of the eye",
    name: "The anatomy revealed",
    title: "An extraordinary system, working as one.",
    body: "The thin retinal edge rolls back last. Beyond the opening, all three coats still follow the curve of the globe around the clear vitreous.",
  },
  {
    id: "colour",
    print: "iris-quarter",
    pose: 0.86,
    caption: "Pigmentation of the iris",
    name: "Colour experience",
    title: "See yourself differently.",
    body: "Change the iris pigment and follow the same fibres through each shade.",
  },
  {
    id: "perspective",
    print: "fundus-plate",
    pose: 1,
    caption: "The assembled globe",
    name: "The final perspective",
    title: "A different way to see.",
    body: "Light enters through a clear surface. By the time it leaves the eye, it travels as a signal along the optic nerve.",
  },
] as const;

export function sampleReading(scroll: number, tops: number[]) {
  let index = 0;
  while (index + 1 < tops.length && scroll >= tops[index + 1]) index++;
  const next = Math.min(index + 1, readings.length - 1),
    plate = readings[index];
  const t = Math.max(
    0,
    Math.min(1, (scroll - tops[index]) / Math.max(1, tops[next] - tops[index])),
  );
  // The interactive plates hold their pose while the controls are in reach.
  const hold = plate.id === "anatomy" || plate.id === "colour" ? 0.72 : 0.14;
  const travel = Math.min(1, Math.max(0, (t - hold) / (1 - hold)));
  return {
    index,
    travel,
    chapter: (travel > 0.5 ? next : index) - 1,
    progress: plate.pose + (readings[next].pose - plate.pose) * travel,
  };
}

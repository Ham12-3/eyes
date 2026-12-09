// The position of each section in the document is measured after layout.
// Specs are published reference measurements for an adult eye.
// Its pose marks the corresponding point on the anatomical animation.
export const readings = [
  {
    id: "overview",
    specs: [],
    print: null,
    pose: 0,
    caption: "The eye from the front",
    name: "Overview",
    title: "Inside the human eye",
    body: "Start at the iris. As you scroll, the eye turns and three layers peel back from its side.",
  },
  {
    id: "surface",
    specs: [["Central corneal thickness", "0.55 mm"], ["Iris diameter", "12 mm"], ["Pupil range", "2–8 mm"]],
    print: "sclera-plate",
    pose: 0.13,
    caption: "The iris behind the cornea",
    name: "The surface",
    title: "Where the cornea meets the sclera",
    body: "Follow a fibre from the pupil to the rim of the iris. Just above that rim, the clear cornea meets the white outer coat of the eye, the sclera.",
  },
  {
    id: "cornea",
    specs: [["Scleral thickness", "0.3–1.0 mm"], ["Globe covered by sclera", "About 5/6"], ["Choroid thickness", "About 0.25 mm"]],
    print: "sclera-plate",
    pose: 0.3,
    caption: "Dark choroid beneath the sclera",
    name: "Beneath the surface",
    title: "The first fold",
    body: "Watch the white corner beside the cornea. A narrow strip of dark choroid appears as the crease moves towards the back of the eye.",
  },
  {
    id: "layers",
    specs: [["Retinal thickness", "0.1–0.5 mm"], ["Rod photoreceptors", "About 120 million"], ["Cone photoreceptors", "About 6 million"]],
    print: "choroid-plate",
    pose: 0.48,
    caption: "The choroid lifts off the retina",
    name: "Anatomy in motion",
    title: "Beneath the choroid",
    body: "Follow the loose edge of the dark layer. The thinner lining you can see beneath it is the retina.",
  },
  {
    id: "anatomy",
    specs: [],
    print: "fundus-plate",
    pose: 0.63,
    caption: "The retina is the innermost fold",
    name: "The anatomy revealed",
    title: "Reading the folds",
    body: "Start at the white sclera and work inwards. The dark choroid sits between the sclera and the thin retina. Inside the retina is the clear vitreous gel.",
  },
  {
    id: "colour",
    specs: [],
    print: "iris-quarter",
    pose: 0.86,
    caption: "Iris fibres around the pupil",
    name: "Colour experience",
    title: "Iris colour",
    body: "Pick a fibre near the pupil, then change the colour. You can follow the same fibre in each shade.",
  },
  {
    id: "perspective",
    specs: [["Lens diameter", "About 10 mm"], ["Vitreous volume", "About 4 mL"], ["Optic nerve fibres", "About 1.2 million"]],
    print: "fundus-plate",
    pose: 1,
    caption: "The eye with its layers closed",
    name: "The final perspective",
    title: "From cornea to optic nerve",
    body: "Light passes through the cornea and pupil. The lens focuses it on the retina, where light-sensitive cells respond. The optic nerve carries the resulting signals to the brain.",
  },
] as const;

export const coverStats = [
  ["Globe diameter", "24", "mm"],
  ["Structures modelled", "11", ""],
  ["Tissue layers to peel", "3", ""],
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

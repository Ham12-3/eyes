export const parts = {
  Cornea: [
    "Cornea",
    "A clear, curved window bends incoming light toward the lens.",
    "Front surface of the eye",
  ],
  Iris: [
    "Iris",
    "Pigmented muscle adjusts the pupil opening to regulate incoming light.",
    "Behind the cornea",
  ],
  Lens: [
    "Crystalline lens",
    "Changes curvature to fine-tune focus at different distances.",
    "Directly behind the iris",
  ],
  CiliaryBody: [
    "Ciliary body",
    "Its muscle adjusts tension on the lens. Its processes produce aqueous humour.",
    "A ring around the lens",
  ],
  ZonularFibres: [
    "Zonular fibres",
    "Delicate strands carry tension from the ciliary body to the lens capsule.",
    "Between the ciliary body and lens",
  ],
  AqueousHumour: [
    "Aqueous humour",
    "Clear fluid nourishes the cornea and lens and helps maintain eye pressure.",
    "Anterior and posterior chambers",
  ],
  VitreousHumour: [
    "Vitreous humour",
    "A clear gel fills the globe and transmits light toward the retina.",
    "Between the lens and retina",
  ],
  Retina: [
    "Retina",
    "Rods and cones detect light. Retinal circuits transform it into signals for the brain.",
    "Innermost sensory layer",
  ],
  Choroid: [
    "Choroid",
    "A rich vascular network supplies the outer retina with oxygen and nutrients.",
    "Between the retina and sclera",
  ],
  Sclera: [
    "Sclera",
    "Tough connective tissue protects the globe and provides attachment points for eye muscles.",
    "Outer coat of the globe",
  ],
  OpticNerve: [
    "Optic nerve",
    "Axons of retinal ganglion cells carry visual signals toward the brain.",
    "Leaves the rear of the eye at the optic disc",
  ],
} as const;
export type Part = keyof typeof parts;
export const names = Object.keys(parts) as Part[];
export const presets = [
  ["Ocean Blue", "#3979B7"],
  ["Ice Blue", "#8FB9D1"],
  ["Emerald Green", "#527B50"],
  ["Hazel", "#96814C"],
  ["Amber", "#B78039"],
  ["Deep Brown", "#593B29"],
  ["Grey", "#8A959B"],
  ["Violet", "#80669A"],
] as const;
export const facts = [
  [
    "How large is the human eye?",
    "An adult eyeball measures approximately 24 mm across. The globe in this atlas uses that transverse diameter as its scale.",
  ],
  [
    "How does the pupil control light?",
    "The pupil is an opening. Muscles in the surrounding iris make it smaller in bright conditions and larger in dim light.",
  ],
  [
    "How does the eye focus?",
    "Light bends as it enters the cornea. The crystalline lens changes shape to bring objects at different distances into focus on the retina.",
  ],
  [
    "How does the retina detect light?",
    "Rods and cones convert light into changes in electrical activity. Other retinal neurons process these signals before they leave the eye.",
  ],
  [
    "Where do visual signals go?",
    "Retinal ganglion cell axons gather at the optic disc and form the optic nerve, which carries visual information toward the brain.",
  ],
] as const;

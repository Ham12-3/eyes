export const peelStep = 0.002;
export const peelStages = [
  { name: "Sclera", start: 0, end: 0.4 },
  { name: "Choroid", start: 0.4, end: 0.73 },
  { name: "Retina", start: 0.73, end: 1 },
] as const;

export function peelProgress(
  name: (typeof peelStages)[number]["name"],
  opening: number,
) {
  const { start, end } = peelStages.find((stage) => stage.name === name)!;
  return Math.max(0, Math.min(1, (opening - start) / (end - start)));
}

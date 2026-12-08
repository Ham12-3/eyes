import { Vector3, MathUtils, type Mesh, type Camera } from "three";
import { names, type Part } from "@/lib/anatomy";
import type { useEye } from "@/lib/state";
import { coats, sectionNormal, type Coat } from "./section";

const anchors: Partial<Record<Part, [number, number, number]>> = {
  Cornea: [-0.003, 0.003, 0.0012],
  Iris: [0.003, -0.002, 0.0001],
  Lens: [0, 0.003, 0],
  CiliaryBody: [0, -0.0065, -0.0005],
  ZonularFibres: [0, 0.005, 0],
  Retina: [0.0026, 0.0002, -0.0108],
  Choroid: [0.008, 0.0076, -0.0032],
  Sclera: [0.0112, -0.0041, -0.0013],
  OpticNerve: [0.001, -0.00065, -0.006],
};
export function collectAnnotations(field: Element) {
  return Array.from(
    field.querySelectorAll<HTMLElement>("[data-anchor]"),
    (el) => {
      const name = el.dataset.anchor as Part;
      return {
        name,
        el,
        line: el.querySelector("line")!,
        dot: el.querySelector("circle")!,
        point: new Vector3(...(anchors[name] ?? [0, 0.003, 0])),
        side: names.indexOf(name) % 2,
        width: 0,
      };
    },
  );
}
type Annotation = ReturnType<typeof collectAnnotations>[number];
const projected = new Vector3();
function visiblePart(name: Part, s: ReturnType<typeof useEye.getState>) {
  if (!s.labels || (s.isolate && s.selected !== name)) return false;
  if (s.explore) return true;
  if (s.chapter === 3)
    return s.selected
      ? name === s.selected
      : ["Sclera", "Choroid", "Lens", "Retina"].includes(name);
  if (s.chapter === 1) return name === "Sclera" || name === "Choroid";
  return s.chapter === 2 && ["Sclera", "Choroid", "Retina"].includes(name);
}
export function placeAnnotations(
  labels: Annotation[],
  nodes: Record<Part, Mesh>,
  camera: Camera,
  size: { width: number; height: number },
  state: ReturnType<typeof useEye.getState>,
  sections: Record<Part, { depth: { value: number } }>,
  peelAnchors: Record<Coat, Vector3>,
) {
  const rails: [
    { label: Annotation; x: number; y: number }[],
    { label: Annotation; x: number; y: number }[],
  ] = [[], []];
  for (const label of labels) {
    const { name, el, side } = label,
      visible = visiblePart(name, state);
    if (el.hidden === visible) el.hidden = !visible;
    if (!visible) continue;
    if (!label.width) label.width = el.offsetWidth;
    projected.copy(label.point);
    const depth = sections[name].depth.value;
    if (name in coats) {
      projected.copy(peelAnchors[name as Coat]);
    } else if (name === "Lens" && depth < 0.004) {
      projected.copy(sectionNormal).multiplyScalar(depth);
    } else if (projected.dot(sectionNormal) > depth) {
      projected.addScaledVector(
        sectionNormal,
        depth - projected.dot(sectionNormal),
      );
    }
    nodes[name].localToWorld(projected);
    projected.project(camera);
    const rail =
      !state.explore && name in coats ? (projected.y > 0 ? 0 : 1) : side;
    rails[rail].push({
      label,
      x: ((projected.x + 1) * size.width) / 2,
      y: ((1 - projected.y) * size.height) / 2,
    });
  }
  rails.forEach((items, side) => {
    items.sort((a, b) => a.x - b.x);
    const columns = Math.max(
      1,
      Math.min(items.length, Math.floor((size.width - 12) / 100)),
    );
    const leftEdges: number[] = [];
    if (items.length <= columns) {
      let next = 2;
      for (const { x, label } of items) {
        const edge = Math.max(next, x - label.width / 2);
        leftEdges.push(edge);
        next = edge + label.width + 10;
      }
      next = size.width - 2;
      for (let i = items.length - 1; i >= 0; i--) {
        leftEdges[i] = Math.min(leftEdges[i], next - items[i].label.width);
        next = leftEdges[i] - 10;
      }
    }
    items.forEach(({ label, x, y }, i) => {
      const rows = Math.ceil(items.length / columns),
        row = i % rows;
      const centre = 6 + ((i + 0.5) * (size.width - 12)) / items.length;
      const left = MathUtils.clamp(
          leftEdges[i] ?? centre - label.width / 2,
          2,
          size.width - label.width - 2,
        ),
        top = side
          ? size.height * (state.explore ? 0.82 : 0.9) + row * 21
          : size.height * (state.explore ? 0.13 : 0.055) - row * 21;
      label.el.style.transform = "translate(" + left + "px," + top + "px)";
      label.line.setAttribute("x1", String(label.width / 2));
      label.line.setAttribute("y1", side ? "0" : "15");
      label.line.setAttribute("x2", String(x - left));
      label.line.setAttribute("y2", String(y - top));
      label.dot.setAttribute("cx", String(x - left));
      label.dot.setAttribute("cy", String(y - top));
    });
  });
}

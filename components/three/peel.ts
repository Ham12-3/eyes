import * as T from "three";
import { coats, type Coat } from "./section";
export { peelProgress } from "../../lib/peel-stages";

// The longitudinal incisions coincide with vertex columns at every GLB LOD.
const lower = -Math.PI / 4,
  upper = Math.PI / 2,
  posteriorFraction = 0.75;
const profiles = {
  Sclera: {
    anterior: 0.519,
    bendRadius: 0.00048,
    release: 0.63,
    lining: "#eee0ce",
  },
  Choroid: {
    anterior: 0.66,
    bendRadius: 0.00034,
    release: 0.33,
    lining: "#d0a69d",
  },
  Retina: {
    anterior: 0.86,
    bendRadius: 0.00025,
    release: 0.18,
    lining: "#ebc0a4",
  },
};

function chartPoint(name: Coat, rest: T.Vector3, back: number) {
  const profile = profiles[name];
  const latitude = Math.acos(T.MathUtils.clamp(rest.z / rest.length(), -1, 1));
  const alongEdge = T.MathUtils.clamp(
    (latitude - profile.anterior) / (back - profile.anterior),
    0,
    1,
  );
  const xy = Math.hypot(rest.x, rest.y);
  const fromEdge = Math.max(0, Math.atan2(rest.y, rest.x) - lower) * xy;
  // The first part of the scroll turns up the anterior corner. The
  // following scroll traces the rim at a fixed, narrow release depth.
  const corner = Math.min(1, alongEdge / 0.035);
  const remainingRim = Math.max(0, (alongEdge - 0.035) / 0.965);
  // Delay both the lip and the body at the far edge. The crease can then
  // cross the middle while the trailing corner still rests on the globe.
  const trailing = T.MathUtils.smootherstep(alongEdge, 0.5, 0.84);
  const earlyRim = 0.17 * corner + 0.36 * remainingRim;
  // Progress along the posterior rim, then across the width of its free tip.
  // The tip is the only point whose release lasts until the end of the peel.
  const farAlong = T.MathUtils.clamp((alongEdge - 0.8) / 0.2, 0, 1);
  const tipWidth = 2.65 * profile.bendRadius;
  const tip =
    T.MathUtils.smootherstep(alongEdge, 0.94, 1) *
    (1 - T.MathUtils.smootherstep(fromEdge, 0, tipWidth));
  const farStart = 0.836 + 0.07 * farAlong + 0.045 * tip;
  const farEnd = 0.932 + 0.038 * farAlong + 0.03 * tip;
  const fullLength =
    xy *
    (upper - lower) *
    profile.release *
    T.MathUtils.smoothstep(1 - 0.85 * alongEdge, 0, 0.58);
  return {
    rest,
    xy,
    fromEdge,
    rimStart: T.MathUtils.lerp(earlyRim, farStart, trailing),
    rimEnd: T.MathUtils.lerp(earlyRim + 0.12, farEnd, trailing),
    fullLength,
    rimLength: Math.min(fullLength, tipWidth),
    // Widen at the same anterior corner while the last stretch of rim lifts.
    // The trailing tissue remains seated as the front crosses the sheet.
    sheetStart: T.MathUtils.lerp(0.5 + 0.25 * alongEdge, farStart, trailing),
    sheetEnd: T.MathUtils.lerp(0.9 + 0.1 * alongEdge, farEnd, trailing),
    thickness:
      coats[name].thickness *
      T.MathUtils.lerp(0.2, 1, T.MathUtils.smoothstep(fromEdge, 0, 0.0016)),
  };
}

function curlPoint(
  name: Coat,
  point: ReturnType<typeof chartPoint>,
  progress: number,
  out: T.Vector3,
) {
  const {
    rest,
    xy,
    rimStart,
    rimEnd,
    rimLength,
    fullLength,
    sheetStart,
    sheetEnd,
    fromEdge,
  } = point;
  out.copy(rest);
  if (progress <= rimStart) return;
  const profile = profiles[name];
  const rim = T.MathUtils.smootherstep(progress, rimStart, rimEnd);
  const sheet = T.MathUtils.smootherstep(progress, sheetStart, sheetEnd);
  const released = rimLength * rim + (fullLength - rimLength) * sheet;
  const releaseAngle = released / xy;
  const length = released - fromEdge;
  if (length <= 0) return;

  // A short, fixed-radius bend sets the crease. Additional freed material
  // lies back over the globe as a sheet, so the crease never grows into a tube.
  const radius = profile.bendRadius;
  const turn = 2.84;
  const theta = Math.min(turn, length / radius);
  const radial = xy + radius * (1 - Math.cos(theta)),
    tangent = -radius * Math.sin(theta);
  const offset = Math.atan2(tangent, radial);
  let distance = Math.hypot(radial, tangent);
  let angle = lower + releaseAngle + offset;
  const tail = length - turn * radius;
  if (tail > 0) {
    // Continue with the tangent at the end of the crease. This shallow spiral
    // follows the eye's curvature and preserves the length of the lifted tail.
    const pitch = Math.PI - turn + offset;
    const rise = tail * Math.sin(pitch);
    angle += Math.log1p(rise / distance) / Math.tan(pitch);
    distance += rise;
  }
  out.set(distance * Math.cos(angle), distance * Math.sin(angle), rest.z);
}

export function buildPeel(
  name: Coat,
  body: T.Mesh,
  outer: T.MeshStandardMaterial,
) {
  const source = body.geometry,
    index = source.getIndex()!,
    position = source.getAttribute("position"),
    tex = source.getAttribute("uv");
  const stationary: number[] = [],
    moving: number[] = [],
    remap = new Map<number, number>();
  const rest: T.Vector3[] = [],
    uv: number[] = [],
    boundary = new Map<string, [number, number]>();
  const weldKeys: string[] = [];
  const divisions = new Map<string, number>();
  const profile = profiles[name],
    back =
      profile.anterior +
      posteriorFraction * (Math.PI - 0.002 - profile.anterior);
  const centre = new T.Vector3(),
    v = new T.Vector3();
  function addPoint(point: T.Vector3, u: number, v: number) {
    const i = rest.length;
    rest.push(point);
    uv.push(u, v);
    weldKeys.push(
      [point.x, point.y, point.z].map((c) => Math.round(c * 1e8)).join(","),
    );
    return i;
  }
  function vertex(id: number) {
    const existing = remap.get(id);
    if (existing !== undefined) return existing;
    const i = addPoint(
      new T.Vector3().fromBufferAttribute(position, id),
      tex.getX(id),
      tex.getY(id),
    );
    remap.set(id, i);
    return i;
  }
  function interpolate(a: number, b: number, t: number) {
    return addPoint(
      rest[a].clone().lerp(rest[b], t),
      T.MathUtils.lerp(uv[2 * a], uv[2 * b], t),
      T.MathUtils.lerp(uv[2 * a + 1], uv[2 * b + 1], t),
    );
  }
  function subdivideEdge(a: number, b: number, step: number, n: number) {
    if (step === n) return b;
    if (a > b) {
      [a, b] = [b, a];
      step = n - step;
    }
    const key = a + "/" + b + "/" + step;
    const cached = divisions.get(key);
    if (cached !== undefined) return cached;
    const id = interpolate(a, b, step / n);
    divisions.set(key, id);
    return id;
  }
  function triangulate(a: number, b: number, c: number) {
    moving.push(a, b, c);
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  // The crease crosses triangles diagonally as it travels. Refine in both
  // directions, sharing edge samples so it stays continuous at every GLB LOD.
  let steps = 0;
  function refine(a: number, b: number, c: number) {
    if (!steps) {
      const phi = [a, b, c].map((i) => Math.atan2(rest[i].y, rest[i].x));
      steps = Math.max(
        1,
        Math.round((Math.max(...phi) - Math.min(...phi)) / 0.027),
      );
    }
    let previous = [a];
    for (let j = 1; j <= steps; j++) {
      const left = subdivideEdge(a, b, j, steps),
        right = subdivideEdge(a, c, j, steps);
      const row = [left];
      for (let k = 1; k < j; k++) {
        row.push(
          j === steps
            ? subdivideEdge(b, c, k, steps)
            : interpolate(left, right, k / j),
        );
      }
      row.push(right);
      for (let k = 0; k < j; k++) {
        triangulate(previous[k], row[k], row[k + 1]);
        if (k + 1 < j) triangulate(previous[k], row[k + 1], previous[k + 1]);
      }
      previous = row;
    }
  }
  function edge(a: number, b: number) {
    const first = weldKeys[a],
      second = weldKeys[b],
      key = first < second ? first + "|" + second : second + "|" + first;
    if (!boundary.delete(key)) boundary.set(key, [a, b]);
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    centre
      .fromBufferAttribute(position, a)
      .add(v.fromBufferAttribute(position, b))
      .add(v.fromBufferAttribute(position, c));
    const phi = Math.atan2(centre.y, centre.x),
      lat = Math.acos(T.MathUtils.clamp(centre.z / centre.length(), -1, 1));
    if (phi < lower || phi > upper || lat > back) {
      stationary.push(a, b, c);
      continue;
    }
    refine(vertex(a), vertex(b), vertex(c));
  }
  const seated = source.clone();
  seated.setIndex(stationary);
  const count = rest.length,
    triangles = moving.slice();
  for (let i = 0; i < moving.length; i += 3)
    triangles.push(
      count + moving[i + 2],
      count + moving[i + 1],
      count + moving[i],
    );
  for (const [a, b] of boundary.values())
    triangles.push(a, b, count + b, a, count + b, count + a);
  const strip = new T.BufferGeometry();
  const xyz = new T.Float32BufferAttribute(
    new Float32Array(count * 6),
    3,
  ).setUsage(T.DynamicDrawUsage);
  strip.setAttribute("position", xyz);
  const normals = new T.Float32BufferAttribute(
    new Float32Array(count * 6),
    3,
  ).setUsage(T.DynamicDrawUsage);
  strip.setAttribute("normal", normals);
  strip.setAttribute("uv", new T.Float32BufferAttribute([...uv, ...uv], 2));
  strip.setIndex(triangles);
  strip.addGroup(0, moving.length, 0);
  strip.addGroup(moving.length, moving.length, 1);
  strip.addGroup(moving.length * 2, triangles.length - moving.length * 2, 2);
  strip.boundingSphere = new T.Sphere(
    new T.Vector3(),
    coats[name].radius * 3.4,
  );
  const lining = new T.MeshStandardMaterial({
    color: profile.lining,
    roughness: 0.8,
    side: T.DoubleSide,
  });
  const lip = new T.MeshStandardMaterial({
    color: coats[name].colour,
    flatShading: true,
    roughness: 0.82,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(strip, [outer, lining, lip]);
  mesh.name = name;
  mesh.visible = false;
  body.add(mesh);
  const chart = rest.map((point) => chartPoint(name, point, back));
  // Sample the incised meridian with the same release schedule as the mesh.
  const rim = Array.from({ length: 33 }, (_, i) => {
    const latitude = profile.anterior + ((back - profile.anterior) * i) / 32;
    const point = new T.Vector3(
      Math.cos(lower) * Math.sin(latitude),
      Math.sin(lower) * Math.sin(latitude),
      Math.cos(latitude),
    ).multiplyScalar(coats[name].radius);
    return chartPoint(name, point, back);
  });
  const rimScratch = new T.Vector3();
  function traceRim(p: number, corner: T.Vector3, front: T.Vector3) {
    curlPoint(name, rim[0], p, corner);
    const next = rim.findIndex((point) => point.rimStart > p);
    if (next < 0) {
      curlPoint(name, rim[rim.length - 1], p, front);
      return;
    }
    const a = rim[Math.max(0, next - 1)],
      b = rim[next];
    curlPoint(name, a, p, front);
    curlPoint(name, b, p, rimScratch);
    front.lerp(rimScratch, (p - a.rimStart) / (b.rimStart - a.rimStart || 1));
  }
  // Weld the UV seam for shading. The actual surface normal includes the
  // lengthwise twist where one section of the edge lifts before its neighbour.
  const sharedNormals = new Map<string, T.Vector3>();
  const vertexNormals = weldKeys.map((key) => {
    let normal = sharedNormals.get(key);
    if (!normal) {
      normal = new T.Vector3();
      sharedNormals.set(key, normal);
    }
    return normal;
  });
  const normal = new T.Vector3(),
    ab = new T.Vector3(),
    ac = new T.Vector3();
  const folded = rest.map((point) => point.clone());
  const midAngle =
    lower + (name === "Sclera" ? 0.22 : name === "Choroid" ? 0.16 : 0.12);
  const midLat = profile.anterior + (back - profile.anterior) * 0.38;
  const target = new T.Vector3(
    Math.cos(midAngle) * Math.sin(midLat),
    Math.sin(midAngle) * Math.sin(midLat),
    Math.cos(midLat),
  ).multiplyScalar(coats[name].radius);
  let labelIndex = 0;
  for (let i = 1; i < count; i++)
    if (
      rest[i].distanceToSquared(target) <
      rest[labelIndex].distanceToSquared(target)
    )
      labelIndex = i;
  const anchor = rest[labelIndex].clone(),
    stride = Math.max(1, Math.floor(count / 160));
  const outline = rest.filter((_, i) => i % stride === 0).map((p) => p.clone());
  let previous = -1;
  function update(p: number, dim: boolean) {
    if (lining.map !== outer.map) {
      lining.map = outer.map;
      lining.needsUpdate = true;
    }
    lining.color.set(profile.lining).multiplyScalar(dim ? 0.4 : 1);
    lip.color.set(coats[name].colour).multiplyScalar(dim ? 0.4 : 1);
    if (p === previous) return;
    previous = p;
    mesh.visible = p > 0;
    body.geometry = p > 0 ? seated : source;
    if (!mesh.visible) {
      anchor.copy(rest[labelIndex]);
      return;
    }
    for (let i = 0; i < count; i++) {
      const point = folded[i];
      curlPoint(name, chart[i], p, point);
      xyz.setXYZ(i, point.x, point.y, point.z);
      if (i === labelIndex) anchor.copy(point);
      if (i % stride === 0) outline[i / stride].copy(point);
    }
    for (const sum of sharedNormals.values()) sum.set(0, 0, 0);
    for (let i = 0; i < moving.length; i += 3) {
      const a = moving[i],
        b = moving[i + 1],
        c = moving[i + 2];
      const faceNormal = ab
        .subVectors(folded[b], folded[a])
        .cross(ac.subVectors(folded[c], folded[a]));
      vertexNormals[a].add(faceNormal);
      vertexNormals[b].add(faceNormal);
      vertexNormals[c].add(faceNormal);
    }
    for (let i = 0; i < count; i++) {
      if (folded[i].equals(rest[i])) normal.copy(rest[i]).normalize();
      else normal.copy(vertexNormals[i]).normalize();
      normals.setXYZ(i, normal.x, normal.y, normal.z);
      normals.setXYZ(i + count, -normal.x, -normal.y, -normal.z);
      v.copy(folded[i]).addScaledVector(normal, -chart[i].thickness);
      xyz.setXYZ(i + count, v.x, v.y, v.z);
    }
    xyz.needsUpdate = true;
    normals.needsUpdate = true;
  }
  function dispose() {
    previous = -1;
    body.geometry = source;
    mesh.visible = false;
    seated.dispose();
    strip.dispose();
    lining.dispose();
    lip.dispose();
  }
  return { name, mesh, anchor, outline, traceRim, update, dispose };
}

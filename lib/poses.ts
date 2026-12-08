import { MathUtils } from "three";
type Pose = {
  p: number;
  yaw: number;
  pitch: number;
  roll: number;
  distance: number;
  explode: number;
  centre: number;
  fov: number;
  light: number;
};
export const poses: Pose[] = [
  {
    p: 0,
    yaw: -0.18,
    pitch: 0.055,
    roll: -0.12,
    distance: 39,
    explode: 0,
    centre: 0,
    fov: 37,
    light: 1,
  },
  {
    p: 0.15,
    yaw: -0.37,
    pitch: 0.08,
    roll: -0.13,
    distance: 37,
    explode: 0,
    centre: 0,
    fov: 37,
    light: 1,
  },
  {
    p: 0.3,
    yaw: -0.83,
    pitch: 0.13,
    roll: -0.16,
    distance: 42,
    explode: 0.32,
    centre: 2,
    fov: 38,
    light: 1.08,
  },
  {
    p: 0.63,
    yaw: -1.05,
    pitch: 0.14,
    roll: -0.19,
    distance: 48,
    explode: 1,
    centre: -1.5,
    fov: 39,
    light: 1.18,
  },
  {
    p: 0.75,
    yaw: -1.08,
    pitch: 0.14,
    roll: -0.19,
    distance: 48,
    explode: 1,
    centre: -1.5,
    fov: 39,
    light: 1.18,
  },
  {
    p: 0.84,
    yaw: -0.09,
    pitch: 0.015,
    roll: -0.04,
    distance: 36,
    explode: 0,
    centre: 0,
    fov: 36,
    light: 1,
  },
  {
    p: 0.9,
    yaw: -0.08,
    pitch: 0.02,
    roll: -0.05,
    distance: 36,
    explode: 0,
    centre: 0,
    fov: 36,
    light: 1,
  },
  {
    p: 1,
    yaw: -0.23,
    pitch: 0.05,
    roll: -0.12,
    distance: 65,
    explode: 0,
    centre: 0,
    fov: 38,
    light: 1,
  },
];
export function poseAt(p: number) {
  const i = Math.max(
    1,
    poses.findIndex((key) => key.p >= p),
  );
  const a = poses[i - 1],
    b = poses[i],
    t = MathUtils.smoothstep(p, a.p, b.p);
  const blend = (key: keyof Pose) => MathUtils.lerp(a[key], b[key], t);
  return {
    a,
    b,
    t,
    distance: blend("distance"),
    explode: blend("explode"),
    centre: blend("centre"),
    fov: blend("fov"),
    light: blend("light"),
  };
}

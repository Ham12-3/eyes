"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { useEyeAsset, InternalTissues, type Level } from "./eyeAssets";
import * as T from "three";
import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { collectAnnotations, placeAnnotations } from "./annotations";
import { studioEnvironment } from "./materials";
import { names, type Part } from "@/lib/anatomy";
import { poseAt } from "@/lib/poses";
import { peelProgress } from "./peel";
import { sectionDepth } from "./section";
import { fitDissection } from "./framing";
import { set, useEye } from "@/lib/state";

import { useReading } from "../reading/ReadingContext";
function Model({ level, downgrade }: { level: Level; downgrade: () => void }) {
  const { motion } = useReading();
  const { gl, camera, scene, size, invalidate } = useThree();
  const model = useEyeAsset(level);
  const showTissue = useEye(
    (s) => s.explore || (s.chapter >= 0 && s.chapter <= 3),
  );
  const group = useRef<T.Group>(null),
    light = useRef<T.DirectionalLight>(null);
  const scratch = useMemo(
    () => ({
      a: new T.Quaternion(),
      b: new T.Quaternion(),
      rot: new T.Euler(),
      v: new T.Vector3(),
      dest: new T.Vector3(),
      corner: new T.Vector3(),
      front: new T.Vector3(),
      frameCentre: new T.Vector3(),
      colour: new T.Color(),
    }),
    [],
  );
  const tracking = useRef({
    x: 0,
    y: 0,
    view: 60,
    focus: new T.Vector3(),
    last: 0,
    frames: 0,
    ms: 0,
    bad: 0,
    visible: true,
    ready: false,
    snap: true,
    progress: 0,
    opening: 0,
  });
  const annotation = useRef<ReturnType<typeof collectAnnotations>>([]);
  useLayoutEffect(() => {
    gl.transmissionResolutionScale = level === "high" ? 0.75 : 0.4;
    const target = studioEnvironment(gl);
    scene.environment = target.texture;
    annotation.current = collectAnnotations(
      gl.domElement.closest(".model-field")!,
    );
    const state = tracking.current;
    state.ready = false;
    state.snap = true;
    function request() {
      if (state.visible && !document.hidden) invalidate();
    }
    motion.request = request;
    const off = useEye.subscribe(request);
    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      request();
    });
    io.observe(gl.domElement);
    document.addEventListener("visibilitychange", request);
    request();
    return () => {
      off();
      io.disconnect();
      document.removeEventListener("visibilitychange", request);
      motion.request = () => {};
      scene.environment = null;
      target.dispose();
      Object.values(model.materials).forEach((m) => m.dispose());
      model.contact.dispose();
      for (const peel of model.peels) peel.dispose();
      for (const rim of model.faces.map((face) => face.mesh)) {
        rim.geometry.dispose();
        rim.material.dispose();
      }
    };
  }, [model, gl, scene, invalidate, level, motion]);
  useFrame((_, delta) => {
    const state = tracking.current;
    if (!group.current || document.hidden || !state.visible) return;
    const s = useEye.getState(),
      reduced = motion.reduced;
    const k =
      reduced || state.snap ? 1 : 1 - Math.exp(-Math.min(0.1, delta) * 10);
    const targetProgress = s.explore ? 0.62 : motion.progress;
    state.progress = T.MathUtils.lerp(state.progress, targetProgress, k);
    if (Math.abs(state.progress - targetProgress) < 0.0001)
      state.progress = targetProgress;
    const pose = poseAt(state.progress);
    const targetOpening = s.explore ? s.explosion : pose.explode;
    state.opening = T.MathUtils.lerp(state.opening, targetOpening, k);
    if (Math.abs(state.opening - targetOpening) < 0.0001)
      state.opening = targetOpening;
    const amount = state.opening;
    let moving =
      Math.abs(targetProgress - state.progress) > 0.0001 ||
      Math.abs(targetOpening - amount) > 0.0001;
    const destX = reduced || s.explore ? 0 : motion.pointerX * 0.11,
      destY = reduced || s.explore ? 0 : motion.pointerY * 0.075;
    state.x = T.MathUtils.lerp(state.x, destX, k);
    state.y = T.MathUtils.lerp(state.y, destY, k);
    if (Math.abs(destX - state.x) + Math.abs(destY - state.y) > 0.0004)
      moving = true;
    scratch.a.setFromEuler(
      scratch.rot.set(pose.a.pitch, pose.a.yaw, pose.a.roll, "ZXY"),
    );
    scratch.b.setFromEuler(
      scratch.rot.set(pose.b.pitch, pose.b.yaw, pose.b.roll, "ZXY"),
    );
    scratch.a.slerp(scratch.b, pose.t);
    scratch.b.setFromEuler(
      scratch.rot.set(
        state.y + s.pitch,
        state.x + s.yaw + (s.selected ? 0.09 : 0),
        0,
        "YXZ",
      ),
    );
    scratch.a.multiply(scratch.b);
    if (state.snap) group.current.quaternion.copy(scratch.a);
    group.current.quaternion.slerp(scratch.a, k);
    moving ||= group.current.quaternion.angleTo(scratch.a) > 0.001;
    model.dark.value = T.MathUtils.smoothstep(amount, 0.03, 0.28);
    for (const n of names) {
      const mesh = model.nodes[n],
        material = model.materials[n];
      const section = model.sections[n];
      const opticalCut = s.explore && s.cut && !s.isolate ? amount : 0;
      section.depth.value = sectionDepth(n, opticalCut) - section.origin;
      if (n === "Lens") material.opacity = 0.04 + 0.4 * amount;
      mesh.visible = !(s.isolate && s.selected && s.selected !== n);
      if (
        (n === "AqueousHumour" || n === "VitreousHumour") &&
        amount < 0.005 &&
        s.selected !== n
      )
        mesh.visible = false;
      const dim = s.selected && s.selected !== n;
      const optical = [
        "Cornea",
        "Lens",
        "VitreousHumour",
        "AqueousHumour",
      ].includes(n);
      material.color.setScalar(
        (dim ? 0.4 : 1) * (level === "low" && optical ? 0.035 : 1),
      );
      if (n === "OpticNerve")
        material.color.multiply(scratch.colour.set("#d1b58f"));
      if (n === "CiliaryBody")
        material.color.multiply(scratch.colour.set("#69382e"));
      if (n === "ZonularFibres")
        material.color.multiply(scratch.colour.set("#e8d4ba"));
      if (n === "Retina" && !material.map)
        material.color.multiply(scratch.colour.set("#aa5841"));
      if (n === "Choroid" && !material.map)
        material.color.multiply(scratch.colour.set("#522e2c"));
    }
    for (const peel of model.peels)
      peel.update(
        peelProgress(peel.name, s.isolate ? 0 : amount),
        !!s.selected && s.selected !== peel.name,
      );
    for (const face of model.faces)
      face.update(model.sections[face.name].depth.value);
    model.lens.visible = s.contact;
    const u = model.uniform;
    scratch.colour.set(s.colour);
    u.base.value.lerp(scratch.colour, k);
    moving ||=
      Math.abs(u.base.value.r - scratch.colour.r) +
        Math.abs(u.base.value.g - scratch.colour.g) +
        Math.abs(u.base.value.b - scratch.colour.b) >
      0.0005;
    u.pupil.value = s.pupil;
    u.pigment.value = s.pigment;
    u.limbal.value = s.ring;
    u.variation.value = s.variation;
    const cu = model.contactUniforms;
    cu.tone.value.set(s.tint);
    cu.intensity.value = s.intensity;
    cu.pattern.value = s.pattern;
    cu.outer.value = s.outer;
    cu.aperture.value = s.pupil;
    group.current.updateMatrixWorld(true);
    const cam = camera as T.PerspectiveCamera;
    scratch.dest.set(-pose.centre, 0, 0);
    let frameDistance = pose.distance;
    if (amount > 0.001) {
      const fit = fitDissection(
        model.outline,
        size.width / Math.max(1, size.height),
        pose.fov,
        scratch.frameCentre,
        scratch.v,
      );
      const weight = T.MathUtils.smoothstep(amount, 0.008, 0.17);
      scratch.dest.lerp(scratch.frameCentre, weight);
      frameDistance = T.MathUtils.lerp(
        pose.distance,
        Math.max(pose.distance, fit),
        weight,
      );
    }
    if (s.selected) {
      model.nodes[s.selected].getWorldPosition(scratch.v);
      scratch.dest.lerp(scratch.v, s.isolate ? 1 : 0.22);
    }
    state.focus.lerp(scratch.dest, k);
    const widthLimit =
      27 /
      (2 *
        Math.tan((pose.fov * Math.PI) / 360) *
        Math.max(0.1, size.width / size.height) *
        0.93);
    const distance =
      (Math.max(frameDistance, widthLimit) / (s.explore ? s.zoom : 1)) *
      (s.isolate ? 0.72 : 1);
    state.view = T.MathUtils.lerp(state.view, distance, k);
    moving ||=
      Math.abs(distance - state.view) > 0.013 ||
      state.focus.distanceTo(scratch.dest) > 0.012;
    cam.fov = pose.fov;
    cam.position.copy(state.focus);
    cam.position.z += state.view;
    cam.lookAt(state.focus);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (!s.explore)
      motion.paintPrint?.(amount, (name, fraction) => {
        const peel = model.peels.find((item) => item.name === name)!;
        const { corner, front } = scratch;
        peel.traceRim(fraction, corner, front);
        for (const point of [corner, front])
          point.applyMatrix4(peel.mesh.matrixWorld).project(cam);
        return [
          (1 + corner.x) / 2,
          (1 - corner.y) / 2,
          (1 + front.x) / 2,
          (1 - front.y) / 2,
        ];
      });
    if (light.current) light.current.intensity = 2.45 * pose.light;
    placeAnnotations(
      annotation.current,
      model.nodes,
      cam,
      size,
      s,
      model.sections,
      model.peelAnchors,
    );
    const el = gl.domElement;
    el.dataset.pose = amount.toFixed(3);
    el.dataset.pupil = s.pupil.toFixed(2);
    el.dataset.quality = level;
    el.dataset.angle = group.current.quaternion.y.toFixed(4);
    if (!state.ready) {
      state.ready = true;
      requestAnimationFrame(() => set({ ready: true, loading: 100 }));
    }
    state.snap = false;
    const now = performance.now(),
      ms = now - state.last;
    if (ms > 0 && ms < 180 && moving) {
      state.ms += ms;
      state.frames++;
      if (state.frames >= 35) {
        const sampledFps = (1000 * state.frames) / state.ms;
        if (sampledFps < 28) state.bad++;
        else state.bad = 0;
        if (state.bad >= 2) {
          downgrade();
          state.bad = 0;
        }
        state.frames = 0;
        state.ms = 0;
      }
    }
    state.last = now;
    if (moving) invalidate();
  });
  return (
    <>
      {showTissue && (
        <Suspense fallback={null}>
          <InternalTissues level={level} model={model} />
        </Suspense>
      )}
      <hemisphereLight args={["#dfe6ec", "#3a2a24", 0.2]} />
      <directionalLight
        ref={light}
        position={[-45, 42, 29]}
        color="#fff6ec"
        intensity={2.45}
      />
      <directionalLight
        position={[22, 12, -18]}
        color="#c5d2db"
        intensity={1.35}
      />
      <directionalLight
        position={[30, -6, 34]}
        color="#ffe3d6"
        intensity={0.35}
      />
      <directionalLight
        position={[-14, 30, -42]}
        color="#a9c4e4"
        intensity={0.9}
      />
      <group ref={group} scale={1000}>
        <primitive
          object={model.root}
          onClick={(e: {
            object: T.Object3D;
            stopPropagation: () => void;
            delta: number;
          }) => {
            const s = useEye.getState();
            if (
              (s.explore || s.chapter === 3) &&
              e.delta < 5 &&
              names.includes(e.object.name as Part)
            ) {
              e.stopPropagation();
              set({ selected: e.object.name as Part });
            }
          }}
        />
      </group>
    </>
  );
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    set({ failed: true, ready: false });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Progress() {
  const progress = useProgress((s) => s.progress);
  useEffect(() => {
    if (!useEye.getState().ready)
      set({ loading: Math.min(99, Math.round(progress)) });
  }, [progress]);
  return null;
}
export default function EyeScene() {
  const surface = useRef<HTMLDivElement>(null);
  const ready = useEye((s) => s.ready),
    loading = useEye((s) => s.loading);
  const quality = useEye((s) => s.quality);
  const [auto, setAuto] = useState<Level>(() =>
    window.innerWidth < 680
      ? "low"
      : window.devicePixelRatio > 1.6
        ? "balanced"
        : "high",
  );
  const level = quality === "auto" ? auto : quality;
  useEffect(() => {
    if (ready || !surface.current) return;
    let timer: number | undefined,
      visible = false;
    const arm = () => {
      window.clearTimeout(timer);
      if (visible && !document.hidden)
        timer = window.setTimeout(() => {
          if (!useEye.getState().ready) set({ failed: true });
        }, 45000);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      arm();
    });
    observer.observe(surface.current);
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", arm);
    };
  }, [ready, loading]);
  return (
    <div ref={surface} className="scene-surface">
      <Boundary>
        <Canvas
          frameloop="demand"
          dpr={
            level === "low"
              ? 1
              : level === "balanced"
                ? Math.min(devicePixelRatio, 1.25)
                : Math.min(devicePixelRatio, 1.8)
          }
          camera={{ position: [0, 0, 60], fov: 37, near: 0.1, far: 400 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            // Neutral keeps the sclera white and the iris hue true, where
            // ACES greys highlights and shifts saturated blues.
            gl.toneMapping = T.NeutralToneMapping;
            gl.toneMappingExposure = 0.92;
            gl.transmissionResolutionScale = level === "high" ? 0.75 : 0.4;
          }}
          fallback="3D rendering requires WebGL 2."
        >
          <ContextLossMonitor />
          <Suspense fallback={null}>
            <Model
              level={level}
              downgrade={() => {
                if (quality === "auto")
                  setAuto(level === "high" ? "balanced" : "low");
              }}
            />
          </Suspense>
        </Canvas>
        <Progress />
      </Boundary>
    </div>
  );
}

function ContextLossMonitor() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const lost = () => set({ failed: true, ready: false });
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl]);
  return null;
}

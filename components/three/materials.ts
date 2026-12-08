import * as T from "three";
import type { Part } from "@/lib/anatomy";
import { type Coat } from "./section";

export function studioEnvironment(renderer: T.WebGLRenderer) {
  const w = 256,
    h = 128,
    pixels = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const panel = (cx: number, cy: number, rx: number, ry: number) =>
        Math.exp(
          -Math.pow(Math.abs((u - cx) / rx), 8) -
            Math.pow(Math.abs((v - cy) / ry), 8),
        );
      const key =
        panel(0.68, 0.67, 0.043, 0.05) * 8 +
        panel(0.753, 0.68, 0.014, 0.035) * 3;
      const rim = panel(0.23, 0.6, 0.02, 0.17) * 3;
      const i = (y * w + x) * 4;
      pixels[i] = 0.018 + key + rim * 0.69;
      pixels[i + 1] = 0.024 + key + rim * 0.8;
      pixels[i + 2] = 0.034 + key + rim;
      pixels[i + 3] = 1;
    }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  const gen = new T.PMREMGenerator(renderer),
    target = gen.fromEquirectangular(map);
  map.dispose();
  gen.dispose();
  return target;
}

export function buildMaterials(
  textures: Record<string, T.Texture>,
  quality: string,
) {
  const uniform = {
    base: { value: new T.Color("#3979B7") },
    secondary: { value: new T.Color("#9d9175") },
    fibre: { value: new T.Color("#b2d6e0") },
    pigment: { value: 0.5 },
    pupil: { value: 1.67 },
    limbal: { value: 0.65 },
    variation: { value: 0.55 },
    fibreDetail: { value: 0.8 },
    reliefMap: { value: textures["iris-relief"] },
  };
  const iris = new T.MeshStandardMaterial({
    roughness: 0.67,
    side: T.DoubleSide,
    bumpScale: 0.00004,
  });
  iris.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniform);
    s.vertexShader =
      "uniform float pupil; varying vec2 vEye;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    vEye=uv;
    float r=mix(pupil,6.03,uv.y);
    transformed.xy=normalize(position.xy)*r*.001;
  `,
      );
    s.fragmentShader =
      `varying vec2 vEye;
  uniform vec3 base,secondary,fibre;
  uniform float pigment,limbal,variation,fibreDetail;
  uniform sampler2D reliefMap;
  ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
    float a=vEye.x*6.283185, t=vEye.y, r=mix(.282,1.,t);
    vec2 xy=vec2(cos(a),sin(a))*r;
    float g=texture2D(reliefMap,.5+xy*.493).r;
    float bundle=a+.012*sin(a*23.+r*9.)+.009*sin(17.*r-a*7.);
    float strand=sin(327.*bundle+1.6*sin(22.*r+a*51.));
    float furrow=smoothstep(.64,.93,r)*sin(110.*r+1.5*sin(a*4.)+.45*sin(a*17.));
    float crypt=pow(clamp(g,.01,1.),1.7);
    float fine=fibreDetail*(g-.47)*1.9+strand*.035;
    vec3 tint=mix(base*.025,base*1.2+fibre*.32,clamp(crypt+fine*.24,0.,1.));
    tint*=1.+strand*.115*fibreDetail+furrow*.08;
    float collar=(1.-smoothstep(.14,.4+sin(a*19.)*.045,t))*(.68+.32*sin(a*37.+r*13.));
    tint=mix(tint,secondary*(.16+g*.84),collar*variation*.95);
    float edge=smoothstep(.84,.995,r);
    tint*=1.-limbal*edge*.94;
    tint*=smoothstep(0.,.035,t)*.72+.28;
    diffuseColor.rgb*=tint*(1.42-.85*pigment);
  `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
    normal=normalize(normal+vec3(dFdx(g)*.34,dFdy(g)*.34,0.));
  `,
        );
  };
  const dark = { value: 0 };
  function tissue(map: T.Texture, roughness: number, name: Coat) {
    const mat = new T.MeshPhysicalMaterial({
      map: map ?? null,
      roughness,
      side: T.DoubleSide,
      clearcoat: name === "Sclera" ? 0.25 : 0.035,
      clearcoatRoughness: 0.18,
    });
    mat.customProgramCacheKey = () => name;
    mat.onBeforeCompile = (s) => {
      s.uniforms.reveal = dark;
      s.vertexShader =
        "varying vec3 localEye;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nlocalEye=position;",
        );
      s.fragmentShader =
        "uniform float reveal; varying vec3 localEye;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" +
            (name === "Sclera"
              ? "float limbus=smoothstep(.00945,.01044,localEye.z); diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.51,.55),limbus);"
              : "diffuseColor.rgb*=mix(.0001,1.,reveal);"),
        );
      if (name !== "Sclera")
        s.fragmentShader = s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "outgoingLight*=mix(.002,1.,reveal);\n#include <opaque_fragment>",
        );
    };
    return mat;
  }
  function clear(ior: number, opacity: number, thickness: number) {
    const physical = quality !== "low";
    return new T.MeshPhysicalMaterial({
      color: 0xffffff,
      ior,
      roughness: ior === 1.376 ? 0.024 : 0.075,
      metalness: 0,
      transmission: physical ? 0.98 : 0,
      thickness: thickness * 0.001,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.FrontSide,
      specularIntensity: 1.1,
      envMapIntensity: 1.25,
    });
  }
  const materials: Record<Part, T.MeshStandardMaterial> = {
    Iris: iris,
    Sclera: tissue(textures.sclera, 0.36, "Sclera"),
    Cornea: clear(1.376, quality === "low" ? 0.12 : 0.72, 0.42),
    Lens: clear(1.41, 0.47, 1.95),
    AqueousHumour: clear(1.336, 0.085, 0.25),
    VitreousHumour: clear(1.336, 0.16, 3),
    Retina: tissue(textures.retina, 0.76, "Retina"),
    Choroid: tissue(textures.choroid, 0.62, "Choroid"),
    CiliaryBody: new T.MeshStandardMaterial({
      color: "#69382e",
      roughness: 0.5,
      side: T.DoubleSide,
    }),
    ZonularFibres: new T.MeshStandardMaterial({
      color: "#e8d4ba",
      roughness: 0.5,
      side: T.DoubleSide,
    }),
    OpticNerve: new T.MeshStandardMaterial({
      color: "#d1b58f",
      roughness: 0.66,
      side: T.DoubleSide,
    }),
  };
  materials.Cornea.onBeforeCompile = (shader) => {
    // Analytic normal of the Blender corneal dome, z = h * (1 - r² / R²).
    // Its duplicated polar vertices otherwise leave facets in macro highlights.
    shader.vertexShader =
      "varying vec3 cornealNormal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncornealNormal=normalMatrix*vec3(position.xy*(2.*.00248/(.00603*.00603)),1.);",
      );
    shader.fragmentShader =
      "varying vec3 cornealNormal;\n" +
      shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nnormal=normalize(cornealNormal);",
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
     vec3 rv=reflect(-normalize(vViewPosition),normal);
     vec2 q=rv.xy-vec2(-.25,.39);
     q=mat2(.94,-.342,.342,.94)*q;
     float box=1.-smoothstep(.46,1.22,length(pow(abs(q)/vec2(.155,.071),vec2(2.))));
     float slit=1.-smoothstep(.75,1.1,max(abs(q.x-.202)/.026,abs(q.y+.012)/.055));
     diffuseColor.a=max(diffuseColor.a,box*.78+slit*.46); outgoingLight+=vec3(.92,.96,1.)*(box*.8+slit*.48);
     #include <opaque_fragment>
   `,
    );
  };
  for (const name of [
    "Cornea",
    "Lens",
    "VitreousHumour",
    "AqueousHumour",
  ] as const) {
    const mat = materials[name];
    const previous = mat.onBeforeCompile.bind(mat);
    mat.customProgramCacheKey = () => "optical edge " + name;
    mat.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      shader.uniforms.dissected = dark;
      shader.vertexShader =
        "varying vec2 opticalUv;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nopticalUv=uv;",
        );
      shader.fragmentShader =
        "uniform float dissected; varying vec2 opticalUv;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);
        float border=${name === "Cornea" || name === "AqueousHumour" ? "smoothstep(.978,1.,opticalUv.y)" : "0."};
        float edge=max(rim,border*.58);
        vec3 sheen=vec3(.52,.68,.72)*(.22+edge*.85)+reflectedLight.directSpecular+min(outgoingLight,vec3(2.))*.24;
        outgoingLight=mix(outgoingLight,sheen,dissected);
        diffuseColor.a=mix(diffuseColor.a,${name === "VitreousHumour" ? ".025+edge*.26" : name === "AqueousHumour" ? ".035+edge*.28" : ".09+edge*.76"},dissected);
        #include <opaque_fragment>`,
        );
    };
  }
  const contact = new T.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.72,
    roughness: 0.18,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const contactUniforms = {
    tone: { value: new T.Color() },
    intensity: { value: 0.45 },
    pattern: { value: 0.5 },
    outer: { value: 0.45 },
    aperture: { value: 1.67 },
  };
  contact.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, contactUniforms);
    s.vertexShader =
      "varying vec2 vLens;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvLens=uv;",
      );
    s.fragmentShader =
      "varying vec2 vLens; uniform vec3 tone;uniform float intensity,pattern,outer,aperture;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
     float r=vLens.y;
     if(r<aperture/6.03 || r>.99)discard;
     float striation=.5+.5*sin(vLens.x*1100.+3.*sin(r*11.+vLens.x*41.));
     diffuseColor.rgb=tone*(1.-outer*smoothstep(.82,.98,r))*(1.+(striation-.5)*pattern);
     diffuseColor.a=intensity*smoothstep(aperture/6.03,aperture/6.03+.13,r)*(.72+.28*striation);
   `,
      );
  };
  return { materials, uniform, dark, contact, contactUniforms };
}

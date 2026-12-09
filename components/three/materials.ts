import * as T from "three";
import type { Part } from "@/lib/anatomy";
import { type Coat } from "./section";

export function studioEnvironment(renderer: T.WebGLRenderer) {
  const w = 512,
    h = 256,
    pixels = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const panel = (
        cx: number,
        cy: number,
        rx: number,
        ry: number,
        hardness = 8,
      ) =>
        Math.exp(
          -Math.pow(Math.abs((u - cx) / rx), hardness) -
            Math.pow(Math.abs((v - cy) / ry), hardness),
        );
      // A photographic studio: a large softbox key with a brighter core,
      // a narrow strip light, a cool rim, a warm bounce card and a soft
      // horizon so wet surfaces pick up a believable gradient.
      const falloff = 0.78 + 0.22 * Math.min(1, Math.max(0, (v - 0.62) / 0.1));
      const key =
        panel(0.68, 0.67, 0.062, 0.072, 4) * 5.2 * falloff +
        panel(0.68, 0.68, 0.03, 0.034, 3) * 2.2 +
        panel(0.753, 0.68, 0.012, 0.038) * 2.6;
      const rim = panel(0.23, 0.6, 0.02, 0.17) * 2.6;
      const bounce = panel(0.42, 0.42, 0.09, 0.06, 4) * 0.22;
      const overhead = panel(0.5, 0.93, 0.5, 0.05, 2) * 0.09;
      const horizon = Math.exp(-Math.pow((v - 0.5) / 0.07, 2)) * 0.028;
      const sky = v > 0.5 ? 0.014 + (v - 0.5) * 0.05 : 0.008 + v * 0.012;
      const i = (y * w + x) * 4;
      pixels[i] = sky + horizon + key + rim * 0.66 + bounce * 1.0 + overhead;
      pixels[i + 1] =
        sky * 1.2 + horizon + key + rim * 0.8 + bounce * 0.86 + overhead;
      pixels[i + 2] =
        sky * 1.6 + horizon * 1.1 + key * 1.02 + rim + bounce * 0.72 + overhead;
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
    roughness: 0.58,
    side: T.DoubleSide,
    bumpScale: 0.00004,
  });
  iris.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniform);
    s.vertexShader =
      "uniform float pupil; varying vec2 vEye; varying vec3 vIrisCentre;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    vEye=uv;
    vIrisCentre=(modelViewMatrix*vec4(0.,0.,position.z,1.)).xyz;
    float r=mix(pupil,6.03,uv.y);
    transformed.xy=normalize(position.xy)*r*.001;
  `,
      );
    s.fragmentShader =
      `varying vec2 vEye; varying vec3 vIrisCentre;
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
    float wisp=sin(141.*bundle+2.3*sin(9.*r+a*13.));
    float furrow=smoothstep(.64,.93,r)*sin(110.*r+1.5*sin(a*4.)+.45*sin(a*17.));
    float crypt=pow(clamp(g,.01,1.),1.7);
    float fine=fibreDetail*(g-.47)*1.9+strand*.035;
    // Living irises are slightly greyed, with pale stromal fibres lying
    // over a darker posterior layer rather than one flat saturated colour.
    vec3 hue=mix(vec3(dot(base,vec3(.299,.587,.114))),base,.84);
    float fib=clamp(crypt+fine*.24,0.,1.);
    vec3 tint=mix(hue*.03,hue*1.05,smoothstep(0.,.62,fib));
    vec3 pale=mix(hue,vec3(.82,.86,.88),.42)*1.12+fibre*.1;
    tint=mix(tint,pale,smoothstep(.58,1.,fib)*(.55+.3*max(wisp,0.))*fibreDetail);
    tint*=1.+strand*.11*fibreDetail+furrow*.07;
    float collar=(1.-smoothstep(.14,.4+sin(a*19.)*.045,t))*(.68+.32*sin(a*37.+r*13.));
    tint=mix(tint,secondary*(.16+g*.84),collar*variation*.95);
    // Pupillary ruff: the pigment epithelium curls round the pupil margin.
    float ruff=(1.-smoothstep(.0,.05+.012*sin(a*41.),t));
    tint=mix(tint,vec3(.045,.028,.02),ruff*.82);
    // A soft limbal ring that deepens into the corneal edge.
    float edge=smoothstep(.76,.995,r);
    tint*=1.-limbal*edge*edge*.95;
    tint*=smoothstep(0.,.035,t)*.72+.28;
    // Corneal caustic: the cornea focuses the key light onto the far side
    // of the iris, lifting the stroma opposite the catchlight.
    vec3 keyView=normalize((viewMatrix*vec4(-45.,42.,29.,0.)).xyz);
    vec2 offset=(-vViewPosition).xy-vIrisCentre.xy;
    float side=dot(offset/max(length(offset),1e-6),-normalize(keyView.xy+1e-6));
    float caustic=smoothstep(.05,.95,side)*smoothstep(.12,.55,t)*(1.-smoothstep(.82,1.,t));
    tint+=hue*caustic*(.28+.5*g)*(1.-.6*pigment);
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
    const sclera = name === "Sclera";
    const mat = new T.MeshPhysicalMaterial({
      map: map ?? null,
      roughness,
      side: T.DoubleSide,
      // The tear film gives the white of the eye a sharp, wet reflection
      // over a soft tissue base; sheen stands in for subsurface scatter.
      clearcoat: sclera ? 0.8 : 0.035,
      clearcoatRoughness: sclera ? 0.13 : 0.18,
      sheen: sclera ? 0.16 : 0,
      sheenRoughness: 0.55,
      sheenColor: new T.Color(sclera ? "#ffd2c8" : "#000000"),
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
              ? `float limbus=smoothstep(.00945,.01044,localEye.z);
    vec3 paper=diffuseColor.rgb/max(diffuse,vec3(1e-4));
    float lum=dot(paper,vec3(.299,.587,.114));
    // Widen the thin vessel lines with a soft halo so they read as
    // blood vessels under the conjunctiva rather than surface cracks.
    float halo=0.;
    for(int k=0;k<4;k++){
      vec2 o=vec2(k<2?(k==0?1.:-1.):0.,k<2?0.:(k==2?1.:-1.))*.0016;
      vec3 tap=texture2D(map,vMapUv+o).rgb;
      halo+=clamp((.66-dot(tap,vec3(.299,.587,.114)))*7.,0.,1.);
    }
    float vessel=max(clamp((.655-lum)*9.,0.,1.),halo*.2);
    float rear=1.-smoothstep(-.002,.0092,localEye.z);
    vec3 tissue=vec3(.975,.968,.952)*mix(.93,1.03,smoothstep(.63,.74,lum));
    tissue=mix(tissue,vec3(.96,.88,.85),rear*rear*.4);
    tissue=mix(tissue,vec3(.78,.2,.17),vessel*mix(.28,.72,rear));
    float shade=smoothstep(.0079,.0097,localEye.z)*(1.-limbus);
    tissue*=1.-shade*.2;
    diffuseColor.rgb=mix(tissue,tissue*vec3(.44,.51,.55),limbus)*diffuse;`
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
    Sclera: tissue(textures.sclera, 0.46, "Sclera"),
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
     // Catchlight: a soft studio window with faint mullions, brighter at
     // the top, added as light rather than painted as an opaque patch.
     vec2 p=q/vec2(.2,.125);
     float win=1.-smoothstep(.3,1.3,length(pow(abs(p),vec2(2.4))));
     float bars=min(smoothstep(.01,.07,abs(p.x+.06)),smoothstep(.01,.07,abs(p.y+.1)));
     float glow=win*mix(.8,1.,bars)*(.62+.38*smoothstep(-.6,.6,p.y));
     float slit=1.-smoothstep(.7,1.15,max(abs(q.x-.24)/.02,abs(q.y+.012)/.06));
     diffuseColor.a=max(diffuseColor.a,glow*.6+slit*.22); outgoingLight+=vec3(.95,.97,1.)*(glow*1.7+slit*.4);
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

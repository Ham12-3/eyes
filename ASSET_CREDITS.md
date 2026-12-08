# IRIS asset credits

| Asset | Origin and terms | Use in IRIS |
| --- | --- | --- |
| EyeRoot and eleven anatomical meshes | Original parametric geometry in `scripts/build_eye.py`, built with Blender | Three local Meshopt-compressed GLBs. The cosmetic contact is a separate runtime mesh above the corneal surface. |
| MakeHuman lightblue eye texture | MakeHuman Community, makehuman_system. The individual **lightblue** material is listed as CC0. [Licence listing](https://www.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) · [Texture distribution](https://opengameart.org/content/makehuman-system-assets-eyes) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | The original PNG is included. The texture build extracts iris luminance and adds seeded radial microstructure. A blue-toned crop of the same relief forms the cover background. |
| Scleral, retinal and choroidal maps | Original seeded vessel and tissue patterns in `scripts/build_textures.py` and `scripts/fundus.py` | Scleral veins, a posterior fundus with branching vascular arcades, and choroidal texture. PNG masters live in `assets/masters/`. The chapter backgrounds are duotone enlargements from the scleral and choroidal maps and the retinal chart before it is wrapped onto the model. |
| Studio environment and shaders | Original Three.js and GLSL implementation in `components/three/materials.ts` | Locally generated lighting, iris fibres and cosmetic tint |
| Reference eye | Render of this application's assembled model | Static reference for asset or WebGL failures |
| Instrument Serif | The Instrument Serif Project Authors, SIL Open Font License 1.1. [Instrument Serif](https://github.com/Instrument/instrument-serif) | Self-hosted chapter titles and figure captions. Licence in `node_modules/@fontsource/instrument-serif/LICENSE`. |
| Geist Sans and Geist Mono | Vercel, SIL Open Font License 1.1. [Geist](https://github.com/vercel/geist-font) | Self-hosted fonts. Licence in `node_modules/geist/LICENSE.txt`. |
| Basis Universal transcoder | Binomial and contributors, Apache License 2.0. [Basis Universal](https://github.com/BinomialLLC/basis_universal) | Bundled JavaScript and WebAssembly from Three.js. Licence in `public/basis/LICENSE.txt`. |

## Scientific references

The National Eye Institute describes how light travels through the cornea, pupil and lens to the retina. Webvision describes the ocular tunics, fluids and approximate dimensions of the adult globe.

- [National Eye Institute, How the Eyes Work](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work)
- [National Eye Institute, About the Eye](https://www.nei.nih.gov/eye-health-information/healthy-vision/nei-for-kids/about-eye)
- [Webvision, Gross Anatomy of the Eye](https://www.ncbi.nlm.nih.gov/books/NBK11534/?report=printable)

## Model-source review

The [OrganUI project](https://github.com/organui/eye-3d) documents separate terms for its BodyParts3D/Anatomography meshes and omits the ciliary body. IRIS uses original geometry for the adjustable annular aperture, fluid chambers, section planes and fibre attachment points. The asset pipeline redistributes no OrganUI or BodyParts3D meshes.

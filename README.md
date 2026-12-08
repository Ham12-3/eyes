# IRIS · Interactive Anatomy Atlas

A local Next.js application for exploring a human eye through six scroll-driven chapters. Eleven independently modelled structures share one persistent Three.js scene.

## Run locally

Developed with Node.js 24 and npm 11. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Models, textures, fonts and the texture transcoder are served locally. The app requires no credentials or external services. For production, use `npm run build` followed by `npm start`.

## Using the atlas

- Scroll through the six chapters or use the header links to reach Anatomy and Colour directly. The chapter backgrounds enlarge fibres and vessel patterns from the model artwork. The choroid and retinal prints first appear at the lifting corner. A feathered edge follows the projected rim as it opens, then widens across the page with the fold. Scrolling back retraces the reveal. The explorer uses a fixed retinal print with an even slate field behind the eye. The arrows beside the figure caption move to the previous or next anatomical view. Each chapter has its own address.
- Select a tissue sample in a peel chapter to inspect the same structure in the explorer. Choose **Anatomy** to inspect the open eye. Its two-column key locates any of the eleven structures and explains its function. The explorer adds the complete set of model labels.
- **Enter experience** opens a full-screen explorer. Drag to orbit, or use the rotation and zoom buttons. Scrub the layer peel or select a named layer to jump to its midpoint. The readout shows how much of that layer has peeled. You can section the optical structures, isolate structures or hide labels. **Return to chapters**, Escape and browser Back restore the reading position and colour settings.
- **Colour** offers eight presets and a custom colour picker. **Optical settings** includes pupil radius, pigmentation, colour variation and limbal-ring strength. The cosmetic contact has its own colour, tint, pattern and outer ring.
- The footer contains the quality selector, scientific references and credits. Keyboard users can skip to the field notes and anatomical index.

## Rendering and scale

GLB coordinates use metres, with positive Z pointing forward. The globe has a 0.024 m transverse diameter. The display group multiplies coordinates by 1,000, giving one scene unit per millimetre. The cornea extends forward of the globe. The nerve meets the posterior nasal region near the illustrated optic disc.

The pupil is an aperture in the iris annulus. The vertex shader remaps its inner radius while preserving the outer radius. The fragment shader combines polar fibre coordinates, a licensed relief texture, asymmetric pigmentation, a collarette and a limbal falloff. Iris and contact controls update separate uniforms. The crystalline lens uses an effective uniform refractive index.

ScrollTrigger measures the actual chapter positions after layout and resize. Each chapter maps to an anatomical pose. The model holds its pose while the reader uses the colour and anatomy controls. Reduced-motion readers move directly between poses. Projected labels follow mesh-local points and occupy separate rows on opposing sides of the model.

The assembled eye requests the geometry, iris relief and sclera. A separate loader requests the retina and choroid as the reader approaches the inner layers. A loading failure offers a static render and an in-place retry.

The sclera lifts first at the corner beside the cornea. Each peel starts by tracing the rim. As the last stretch of rim lifts, the crease at the original corner starts spreading deeper into the sheet. The fold travels diagonally through the middle over a longer stretch of scroll. The crease continues along the far rim while its last corner stays against the globe. The sheet settles behind the crease, then the tip of that corner lifts on its own. Released tissue follows the globe over a narrow bend of fixed radius. The choroid and retina peel from the same opening with progressively smaller bends. Subdividing the original panels preserves their surfaces and UVs while giving the moving crease enough detail on every quality tier. Labels follow vertices on the moving tissues. Reversing the scroll lays each panel back into its seat. In the explorer, **Section optics** also opens a cross-section through the optical structures.

High, balanced and low tiers use separate Meshopt-compressed GLBs and mipmapped KTX2 texture sets. Balanced mode reduces the transmission resolution and pixel ratio. Low mode uses lightweight optical surfaces. Auto mode steps down after sustained slow rendering. Demand rendering stops when interactions settle and suspends updates outside the viewport or in a hidden tab.

## Source map

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js layout, page, fonts and responsive styles |
| `components/Atlas.tsx` | Reading shell, explorer history and focus restoration |
| `components/reading/` | Chapter markup, scroll measurement, figure, field notes and credits |
| `components/Controls.tsx` | Colour, contact, anatomical selection and camera controls |
| `components/three/` | Rendering, custom GLSL, studio lighting, raycasting and labels |
| `lib/poses.ts` | Camera poses, rotations and layer opening |
| `lib/state.ts` and `lib/reading.ts` | UI state, chapter text and mapping scroll positions to poses |
| `public/models/` and `public/textures/` | Locally delivered geometry and textures |
| `tests/` | Interaction, recovery, responsive and touch tests |

## Rebuild the assets

The generated assets are included. Regeneration uses Blender 5.3, Python with Pillow, NumPy and SciPy, and a Basis Universal encoder.

```sh
blender --background --python scripts/build_eye.py
node scripts/compress.mjs
python scripts/build_textures.py
python scripts/encode_textures.py /path/to/basisu
```

Source artwork lives in `assets/source/` and generated texture masters in `assets/masters/`. Only runtime assets are served from `public/`. Texture generation uses fixed seeds. Run `npm run assets:verify` to check the GLB hierarchy, geometry scale and texture dimensions at each quality tier. The production build runs this check automatically.

## Verification

```sh
npx playwright install chromium webkit
npm run typecheck
npm run build
npm test
```

The tests start or reuse a development server on port 3184. With a server running, use `node scripts/measure.mjs` to measure rendered frames during pointer movement and a scroll through the three folds. Set `IRIS_URL` to test or measure another running instance.

See the [verification report](TEST_REPORT.md), [browser captures](output/playwright/) and [asset and scientific credits](ASSET_CREDITS.md).

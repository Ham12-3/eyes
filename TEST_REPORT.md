# IRIS verification report

Rebuilt and verified locally on 8 December 2026.

## Build and model delivery

Strict TypeScript checking and the production build passed. Every GLB was reopened with the Meshopt decoder. Its scene root is `EyeRoot`, with the eleven expected, individually named mesh children.

| Quality | Triangles | GLB size | Measured transverse diameter |
| --- | ---: | ---: | ---: |
| High | 98,112 | 764,712 bytes | 23.998 mm |
| Balanced | 49,728 | 475,604 bytes | 24.000 mm |
| Low | 28,992 | 303,420 bytes | 23.981 mm |

The small diameter differences arise from sampling the curved surface at different tessellation resolutions.

The opening view loads the GLB, iris relief and sclera. The high-resolution choroid and retina maps total 3,789,290 bytes and load separately when the reader reaches the inner anatomy. Source PNGs sit outside the public directory. Each production build rechecks the model hierarchy, transverse diameter and texture headers across all tiers.

## Browser coverage

All 18 tests passed on the local production build in 144.1 seconds. The [browser tests](tests/) can be run against a local or deployed instance.

- Desktop and mobile pixel checks isolate the incoming print during the scleral and choroidal peels. They verify that the new tissue appears at the projected rim while the far corner still shows the previous tissue, then expands and recedes when scrolling back. On mobile the figure and the page share the same reveal. [Watch the scleral peel](output/playwright/tissue-reveal.webp).

- A single live canvas loads and responds to the pointer. Forward, reverse and rapid chapter seeking produce the expected assembled and peeled poses. The figure-caption arrows navigate from the cover to the corneal surface and back.
- Tests decode all three shipped GLBs to check that each coat retains its original surface area after subdivision, stays attached, bends only partway across the panel at mid-peel and returns to its starting geometry. At one quarter of each peel, more than 80% of the panel vertices still sit against the globe while the lip tilts. By halfway the lip has turned back, and at full opening a band of tissue remains seated. Checks at three intermediate positions track the lifted corner along the rim. Subsequent checks track tissue 0.12 to 0.64 mm beyond the initial curled strip. They verify the wider fold first moves at the anterior corner, then across the middle, then toward the back. From 75% to 83% of each peel, the middle advances while the final 16% of the rim remains seated. Checks at 88.9% and 94% track the lift along two successive stretches of the far rim while the last corner remains seated. Past 97.4%, only that corner moves measurably. Reversing the peel restores its earlier position. The free rim measures less than 0.11 mm across at all three detail levels. At 101 scroll positions the tests check that the outer coats lead the inner ones. A browser check revisits the same poses on the way back. All eleven structures have entries in the anatomy key.
- Request tracing verifies the cover defers the internal maps. Explorer history checks preserve the reading position, keyboard focus, pigment and mounted canvas across opening, Escape, Back and Forward.
- All eight presets, a custom hexadecimal colour, pupil adjustment, contacts, optical controls and reset operate through the interface. A separate image-based check compares RGB values and dark-pupil area in actual canvas screenshots.
- Raycasting selects geometry. Structure selection, isolation, optical sectioning, label visibility, rotation, zoom, layer peeling, camera reset and chapter navigation are exercised.
- Each requested viewport is captured at 0%, 25%, 50%, 75% and 100% of the cinematic sequence. Layout checks cover horizontal overflow, canvas resizing and intersections between label rectangles.
- Reduced-motion navigation, mobile navigation, scientific facts, credit dialogs, quality selection and return-to-top work through their normal controls.
- Blocking GLB requests triggers the reference view. Retrying after the request is restored loads the live model. Disabling WebGL leaves the reference image and anatomical index available.
- Chromium's Pixel 7 profile receives horizontal and vertical touch gestures. Playwright WebKit 27.2 runs the low-quality model and colour controls with an iPhone 13 viewport.

The [three opening stages](output/playwright/opening-sequence.jpg) show the three attached folds. The [scroll preview](output/playwright/layer-peel.webp) shows them opening and closing. A [fixed-camera detail](output/playwright/wider-fold.webp) shows the scleral corner spreading into the wider fold. The [end of the scleral peel](output/playwright/final-corner.webp) follows the crease through the far rim to its tip. The [screenshot contact sheet](output/playwright/contact-sheet.jpg) shows the four layouts. Full-resolution captures are in [output/playwright](output/playwright/). During visual review, corneal refraction scale, iris UV orientation, pupil darkness, vessel contrast and label placement were adjusted.

The peel-control check verifies that the choroid shortcut opens halfway and that isolation disables the peel control. Desktop and mobile walkthroughs opened the choroid from its chapter sample and verified that the chapter text stays visible while scrolling. [Chapter](output/playwright/cornea-1366.jpg) ? [Explorer](output/playwright/explorer-390.jpg) ? [Colour controls](output/playwright/colour-390.jpg)

Chapter paragraph contrast was measured against the brightest background pixel in each paragraph's bounds with the text hidden. Across all six chapters at 1366 and 390 pixels wide, the lowest ratio was 5.02:1. Each of the three peel stages was also visually checked in the explorer. [Anatomy on desktop](output/playwright/plate-anatomy-1366.jpg) and [retinal peel on mobile](output/playwright/plate-explorer-retina-390.jpg).

## Measured rendering performance

These samples were recorded before the slower corner and rim timing change. Chromium 159.0.8154.6 used Intel Iris Xe Graphics through ANGLE and Direct3D 11 at a 1366 by 768 viewport. Five-second samples measured pointer movement with the eye closed and fully peeled, and a continuous document scroll from the surface chapter to the open anatomy.

| Quality | Assembled frames/s | Peeled frames/s | Scrolling frames/s |
| --- | ---: | ---: | ---: |
| High | 59.9 | 59.8 | 59.2 |
| Balanced | 59.8 | 59.7 | 59.7 |
| Low | 59.7 | 59.7 | 59.7 |

The measurement counts animation-frame intervals containing indexed WebGL draw submissions. It measures the browser's rendering loop on this machine. The [raw samples](output/playwright/performance.json) record frame counts, elapsed times, browser version and renderer.

## Known limitations

- The model is an educational reconstruction. The folds illustrate spatial relationships. Tissue mechanics, vascular patterns and ciliary structures are simplified. The aqueous chambers share one optical representation. The anatomy has not undergone clinical validation.
- Corneal and lenticular transmission approximate refraction. The lens uses a uniform effective refractive index. Low quality uses a cheaper surface treatment. Contact mode illustrates appearance.
- Mobile coverage used browser emulation. Physical Android and iPhone hardware, prolonged thermal load and performance on other GPUs remain unmeasured.

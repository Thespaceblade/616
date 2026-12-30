# The shared engine: left for later

From the independent code review of 29 December 2026 (commit dbf7f0d) and the work around it. None of these stops a scene from opening.
Paths and line numbers are as of that commit. Anything that changes a picture needs a comparison on one and the same graphics card.

## Faults a visitor can see
- `scenes/rockefeller.js:582`: the warm plaza light is made but never placed; its next two statements stand behind a `//`. Also on main before. When it goes back in, `K.lamp('fill', ...)` at about .6 suits the scene as it is lit today.
- `core/engine.js:1405-1414`: the whole-city map sets its own sky, light and exposure, and its painted ground shade is for a sun at 238 degrees; the map's `WHEN` row puts it at 261. Start it with `LOOK.start(S, 'today')` and give `groundShade` that sun.
- `core/lib.js:406` (`noContact`) and `core/nature.js:140` (`toned`) also stand behind a `//`. A check in `tools/` for statements swallowed by comments would find the next one.
- A sun under 20 degrees is always finished as an evening (`nameOf` in `core/look.js`): clean early mornings need their own finish (first case: Randy's Donuts).
- In the cave escape the Mark I's shadow starts a little away from its front boot, on flat ground (reported 30 December 2026, not looked into): probably the shadow's bias.
- Randy's Donuts is dated 6 April 2010, before Monaco's 16 May, though it comes after it in the film. A later date turns the morning sun about 20 degrees north: look at the picture before changing it.

## Not yet through the engine
- Daylight smoke and dust that ignores the scene's sun: `scenes/dodc.js:445`, `monument.js:200`, `village.js:644`, `liberty2024.js:618`, `gargantos.js:628`, `kitchen.js:526`, `rockefeller.js:541`, `venice-attack.js:49`. Use `K.fx.billows`; no thin cards against walls, nothing in front of figures.
- `core/smoke.js` draws its own billows, picture and all, for the carrier's moving smoke: `K.fx.billows.play`. The Triskelion's still smoke uses `K.fx.billows` already.
- The Hydra factory's spruces and ground (`scenes/hydra-factory.js:78-112`) and the smoke and flames of `core/destruction.js`: `K.nature`, `K.ground`, `K.fx`.
- Own human figure in `scenes/gargantos.js:100-222`: `CH.figure`.
- Plain glossy water in `districts/flushing.js:248` and `districts/greenwich.js:198`: `K.water`.
- London's trees (`districts/london.js:382`) and willows (`districts/london-spots.js:108`): `K.nature`.
- New York street lamps copied in `city/city-detail.js:788`, `scenes/kitchen.js:364`, `scenes/gargantos.js:231`, `districts/gct.js:199`: `K.lamp.post`.
- `districts/london-light.js` holds engine features (near shadow, bounce light, ground contact, lawn) that only London, San Francisco and Venice get: options of `LOOK.start`.

## Tidier and lighter
- One noise helper for about ten copies; canvases through `K.cv`; one builder for "collect triangles by material, then merge" (about fifteen copies). The last is the greatest help to whoever writes the next scene.
- The tier is decided in `core/look.js`, `core/sky.js` and `core/ground.js:15`; the last does not know the light look that follows a lost graphics context.
- The old gradient sky (`core/lib.js:692`) is built for every scene and thrown away.
- Skyline and film grade are tables keyed by scene name in `core/look.js`: fields of the `WHEN` row. The cache key at `look.js:135` lacks the longitude.
- `hold()` (`look.js:715`) and the water walk the whole scene on every drawn frame while the camera moves.
- The map's full Greenwich Village has 1,244,696 triangles against a limit of 240,000: its trees need detail by distance.

- Opening a scene takes 4.5 to 10 s on an RTX 3060 (OpenGL, 29 December 2026), 2 to 7 s of it compiling and linking shaders: fewer programs per scene is where time is to be won. Leaving shadow maps out of the warm-up frames saved nothing measurable there.

## Not explained or not tested
- Incursion gave a WebGL error (1281) three times early in this work and never since.
- Never opened on a real phone; the light look was checked in a desktop browser.
- Days, months and hours in `WHEN` are judged unless a row names a source.
- The front page's picture has no words of its own for a failure: after the graphics card is lost three times in five minutes, or when a
  scene cannot be fetched, the picture stays empty and only the page's text and links remain (the map says "This view could not load.").
- Malibu's sea is still a shader of its own (surf on the rocks, swell, lamps in the water); it takes the moon from `WHEN` but its sky colours are
  written in it. `K.water` would need surf along a shore first.
- The Stark roof's fires and smoke, the drones' smoke (`DRONES.clouds`) and the flames of `core/flight.js` are their own effects, beside `K.fx.billows`.
- Malibu's night sky has a very faint fan of rays above the ridge (core/sky.js), seen in the picture of 30 December. Hard to see unless the picture is brightened; check that it starts at the moon.
- The mirror of flat water (`core/water.js:172`) uses the scene's one `onBeforeRender`: a second mirrored water in a scene would replace the first. No scene has two.
- The night forest (`core/forest.js`) makes a sky of its own only on its test page; in a scene that has called `LOOK.start` it stands in that scene's light. No scene uses it yet.

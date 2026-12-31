# Characters

How 616's people are made, what was found when the old system was audited, and how to add someone. The code is `core/characters.js` (`window.CH`) and the `core/people*.js` modules beside it. Look at any of them with `dev/characters.html`.

## Audit (December 2026, before this work)

**One system, many users.** Every person goes through `CH.figure(S, kind, x, z, opts)`: 30 named kinds, civilians, and the libraries built on it (`armor*.js`, `brave.js`, `civilwar.js`, `cast1943.js`, `fury.js`, `whiplash.js`, `mysterio.js`, `stillkit.js`). About 45 places in `core/` and `scenes/` call it. The Chitauri (`chitauri.js`) are their own, instanced, and stay so.

What outside code relies on, and so must not change:

| Used | By |
|---|---|
| `fig.rig.arms[i]`: `shoulder, elbow, hand, upper, fore, palm, reach(), orient()` | 56 places |
| `rig.head`, `rig.trunk`, `rig.hands` as groups to hang things on | 53, 49, 29 |
| `rig.legs`, `knees`, `feet`, `levels`, `laid`, `lod`, `spec` | 5 to 12 each |
| `CH.surface`, `CH.layer` (costume pieces cut to the trunk's surface) | armour, 1943, Civil War, Whiplash, Mysterio |
| Plain material colours (scenes and Fury recolour a figure by matching them) | 12 files |
| Figures join into a few draws (`K.batch`): plain meshes, no morph targets, opaque | every scene |

**What was good:** torso, sleeves and trousers are one distance field, laid again on the pose a figure ends in, so clothes already have no joints. Level of detail by size on screen, shared geometry and per-scene materials exist.

**What was weak**, from the "before" pictures (`.github/images/characters/before/`):

- Heads: a height map over one skull. Wide, flat-eyed (eyes painted on a patch), slit mouths, loop ears stood off the head, hard caps of hair, moulded beards. Named characters wore numbered faces from the crowd.
- Hands and feet: tubes on a block, with a step at the wrist; toes and fingers as sausages.
- Giants: balloon limbs, almost no separation between muscles, small heads on a cone, cube hands. Skin of one flat colour.
- Skin: one roughness everywhere. No pores at close range on bodies.
- Expressions: none. Rigged models: `glb.js` refused skins.

## Design

The clothed body, the rig, the poses and the call stay. What was weak is replaced by modules the old file asks for:

| Module | What it holds |
|---|---|
| `data/people/human.bin` | One human being as numbers: a mesh of the whole body with its skeleton and weights, the shapes that vary it, the expressions. Packed by `tools/people/pack.py` from the MakeHuman assets (CC0, see `data/people/README.md`). |
| `core/people.js` (`window.PEOPLE`) | Makes geometry from it: a head for a face recipe and an expression, a hand in a grip, a foot, a giant's whole body on its pose. Knows levels of detail, keeps what it made. |
| `core/people-faces.js` | The recipes: a named face per character, and the crowd's. Only numbers. |
| `core/people-skin.js` | Paints the skin and the eyes: colour, height and roughness on one sheet for the whole body. |
| `core/characters.js` | The figure: rig, clothes, poses, who wears what. Unchanged for its callers. |

A character is a **body build** + a **face recipe** + **hair and beard** + **an outfit**, each chosen by name, so two versions of one person share the parts that are the same. If the data has not loaded, the old heads and hands are drawn, so a scene never fails for it.

**Rules for anyone changing this**

- `CH.figure`, `rig` and the joints' places are the contract. Add options; do not rename.
- Costumes are cut to `CH.surface`: change the trunk's outline only with `dev/characters.html` open on every costume.
- Expressions are baked into the head when it is made (`opts.face`, `CH.express`): live morph targets would take a figure out of the joined draws.
- A face recipe describes a character's look in the film in general terms. It is not a scan and must not be called a likeness.

## Adding a character

1. **A face.** Add a line to `core/people-faces.js`: `name: { r: man({ 'nose-hump': .3, ... }, { old: .2, weight: .1, race: { af: 1 } }), brow: .4, stubble: .3, lip: .5 }`. The names in it are the shapes in `human.bin` (`PEOPLE.names` lists them); a minus takes the opposite shape. A wrong name fails `tools/people/people.test.mjs`.
2. **Hair and beard.** Choose from `PEOPLE.STYLES` (`crew short side swept messy crop curly long lank mane wavy slick ponytail bun`; `mane` is Thor's, swept back and behind the shoulders) and `short full goatee moustache`. A new style is one line in `core/people-hair.js`: lengths, how the comb goes, how it falls.
3. **A figure.** `CH.figure(S, 'civilian', x, z, { head: 'name', build: 'heroic', outfit: 'tailored', hair: 'side', beard: '' })`. A kind of its own takes the face with its own name without being told. A crew neck, a hood or a buttoned shirt collar fits itself to the neck of whatever head it goes round, so a wide neck needs no change to the clothes.
4. **Expression and pose.** `face: 'smile'` (`CH.expressions` lists them), or your own mix, `face: { 'mouth-open': .4 }`. After the figure is made: `CH.express(fig, 'shout')`.
5. **Costume.** Cut pieces to the body with `CH.surface`, `CH.layer`; a mask or a cowl to the head with `PEOPLE.shell({ field })`, where `field(x, y, z) > 0` is where it covers. All materials go through `K.mat` / `K.surface`.
6. **Look at it:**
   - `node tools/people/preview.mjs out.png "who=thor&at=head&turn=60"` draws it without a browser in about two seconds. Magenta is the inside of a surface: a hole, or a face wound the wrong way.
   - `dev/characters.html?who=...` close up, from four sides, at night. Add it to the list in `dev/characters.js`.
   - `node tools/look/events.mjs harlem battle@portal` opens real events and zooms in on their figures from the event's own camera, with triangles, draws, seconds and memory. A figure is finished when it is right there.

**What a hand holds** goes at `rig.arms[i].grip`, the middle of the closed hand in the frame of `rig.arms[i].palm`. A giant's fist closes further out than a man's, so do not write the numbers into a scene. A tool with a thick handle can follow the hand by itself, as Thor's hammer does: make the figure with `hands: 'haft'` and call `CH.wield(rig.arms[i], tool, { tilt, slant, palm })`, the tool's handle along +y with the fist at its origin. A prop that stays where the scene puts it uses `wrist.axis`, as before.

**Variants** share parts: Bucky in 1943 and as the Winter Soldier have one face (`head: 'bucky'`) and two outfits.

**A supplied model.** `const m = await RIGGED.load('models/someone.glb'); CH.figure(S, kind, x, z, { model: m, pose })` draws a rigged `.glb` on the figure's joints in place of the drawn body (`core/rigged.js`; Mixamo, Unreal, VRM and MakeHuman bone names are known, others can be named). Load `core/glb.js` and `core/rigged.js` for the scene in the engine's `NEED`. For a model that moves in view, `GLB.live(await GLB.load(url))` gives live bones by name instead. Limits: no Draco, meshopt or KTX2; fingers keep the pose of the file; the model's own expressions are not read. Keep the licence beside the file.

## Levels of detail

`settleAll` measures how large each head is on screen when a scene is ready.

| Level | Who | Head | Hair |
|---|---|---|---|
| close-up (-1) | the six largest whose head is 130 px or more (two on the lite look) | the mesh split once more, 36,000 triangles | 3,800 long locks to 9,500 short hairs |
| 0 | the next largest, sixteen in all | the whole mesh, 9,000 | 800 long locks, 3,200 of middle length or 2,600 short hairs |
| 0, `rig.mid` | those of level 0 whose head is under 80 px | from the 7,200 body, 2,000 | four in ten of them, each nearly twice as wide; under 40 px a quarter, wider still |
| 1 | the middle distance | 750 | 70 to 85 broad locks over a cap |
| 2 | the far crowd | 260 | 32 |

**A scene that welds a figure into its own meshes** (Venice's Peter Parker, Monaco's three, the Triskelion's three) takes it out of `settleAll`'s sight. It calls `CH.fit(S, fig, { view, at })` first, which applies the same rule: as fine as the view shows it, never finer than its `lod`. `view` is `{ cam: { p, t, fov }, orbit }` when `S.cam` is not set yet; `at` is where the head will be when the figure is not in its place yet. `CH.settle(fig, 0)` there means full detail at any distance, drawn again for every shadow map and reflection: that alone put four events over their triangle budget.

Hair that lies on the head casts no shadow of its own below level 0's full detail; the skull under it casts the same one.

Long hair is grown in full steps at every level and only drawn with fewer points, so it falls the same way near and far.

The numbers of the body are read once and kept. Heads and hair made for a scene are held only until the scene is built (`PEOPLE.drop`, called by the engine); after that they belong to the scene's meshes, which the engine disposes of when it closes.

## Clothes and hats from elsewhere

`core/streetwear.js` (`WEAR`) dresses the site's civilian for 1943 and 2011. What sits on a head is fitted to the head it goes on, never to fixed numbers: `CH.skull(fig)` gives the skin of any head, `WEAR.hat` lets its hats out to it, `FURY.patch(fig)` lays the eyepatch on it. Pass `hatted: true` to `CH.figure` when a hat will follow, so that no hair grows where it sits.

`core/cast-asgard.js` (`ASGARDIANS`) holds the people of Asgard, each with `film: 2011` or `2013`: `heimdall`, `guard` (an Einherjar; `look` picks the man, `lod: 1` is the light one) and `crowd(S, places)` for many guards at once. Helmet, sword, spear and shield are parts of their own (`fig.helm`, `.sword`, `.lance`, `.disc`). `odin`, `sif`, `volstagg`, `fandral` and `hogun` follow the same rules; `armed: 'rest'`, `'ready'` or `false` says how the last four carry their weapons, and `gungnir()` gives Odin's spear alone, for Loki too.

`core/cast-camden.js` (`CAMDEN`) holds who meets in Camden in *Eternals*: `sersi` (`does: 'stand'`, `'touch'` or `'cast'`), `sprite`, `dane`, and `kro`, the beast, which is not a `CH.figure` but one group of strands (`pose: 'caught'` or `'stand'`, `light: true` for a third of them).

## One system: what became of #285

Two pull requests were written for the same brief at the same time. #287 is the one that continues, because every scene already draws its figures through `CH.figure`; #285 was closed by the project owner's decision (its branch stays). Both also made a `core/people.js`, so they could never both land.

| Part of #285 | What happened | Why |
|---|---|---|
| Live joints for skinned `.glb` files | adopted: `GLB.live` | the baked form in `core/rigged.js` cannot move in view |
| Walk with planted feet | adapted: the `walk` pose of `CH.figure` | there was no walk; the gait is solved on this rig's leg lengths, for giants too |
| Checks of rig, reach, ground contact, flight poses, release | adapted: `tools/people/rig.test.mjs`, `rigged.test.mjs` | they now run on the figures the scenes use |
| Bodies, faces, hair, garments | dropped | 80,000 to 89,000 triangles and 2.5 to 3.9 s a person, and further from a likeness; not joined into shared draws |
| Finishes, levels of detail, `release()` | dropped | `K.mat` materials, `settleAll` and `PEOPLE.drop` with the engine's own disposal do this already |
| Inspection page `dev/people.html` | dropped | `dev/characters.html` shows every figure, with the same lights, poses, levels and statistics |
| Morph targets driven live | dropped | they would take a face out of the joined draws; `CH.express` makes the face again instead |

## Known limits

- **Faces nobody has made yet.** These people are drawn with a civilian's face, dyed and dressed: Scott Lang and Bruce Banner (`scenes/heist-team.js`, `scenes/village.js`), Happy Hogan and Pepper Potts (`scenes/monaco.js`) and Adrian Toomes on the sand (`scenes/coney.js`). Each needs a line in `core/people-faces.js` and its name in `head`.
- **Cloth is a surface, not a simulation.** Folds are carved for the pose a figure ends in. A figure moved by hand after `CH.settle` keeps its old folds.
- **Expressions are made into the shape of the face,** so that a face can join the shared draws. `CH.express` makes the face again; it is not for changing a face every frame.
- **Seen from very close:** a little skin shows through Falcon's hood by the ear, there is a thin line at a deeply bent knee, the giants' trousers are fuller than they should be, the Abomination's fingertips are plain, and barefoot Steve Rogers (`WEAR.steve`, `shoes: false`) wears shoes in the colour of skin, as before.
- **Hats and masks that scenes add themselves** (`scenes/harlem.js`, `scenes/roosevelt.js`) are still simple shapes of a fixed size. `CH.skull(fig)` gives the outline to fit them to.

## Missing assets

No scanned or licensed likeness of any actor exists in this repo, and none is claimed. The recipes give each character their own bones, hair and age; a true likeness needs a supplied, licensed head mesh. Such a model plugs in with `model:` (see "Adding a character").

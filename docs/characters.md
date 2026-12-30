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

## Missing assets

No scanned or licensed likeness of any actor exists in this repo, and none is claimed. The recipes give each character their own bones, hair and age; a true likeness needs a supplied, licensed head mesh. Such a mesh plugs in as a face recipe with `glb:` (see "Adding a character").

# Guardians of the Galaxy (2014): what the repository has, and what is missing

An inventory for whoever places the Guardians in a scene. It was made by searching `core/`, `scenes/`, `districts/` and `dev/` by name in December 2026, on `main` at the start of the Guardians work. Nothing named here has been modelled for it. No outside model was looked for or added.

## Format of a slot

A slot is an empty place. It says where something goes and what it waits for.

| Field | Meaning |
|---|---|
| `id` | a name for the place, not for the character |
| `feet` | `[x, y, z]` in metres, on the ground between the feet. For a ship or a prop: the middle of its underside |
| `ry` | the direction faced, radians about +y. 0 faces +z |
| `height` | metres, sole to crown. For a prop or a ship: its longest side |
| `pose` | a word: standing, crouched, reaching up, floating |
| `held` | `{ left, right }`: the id of the prop in each hand, or null |
| `asset` | what the slot waits for |
| `figure` | null, or a function `(scene)` that returns an Object3D or a promise of one: metres, +y up, front to +z, origin between the feet |

Never write a slot in terms of a human's joints. Rocket and Groot need bodies and rigs of their own. `PRISON.gravity` (`core/prison-kit.js`) moves a slot's object as a whole, so any rig can float.

## Characters

"Nearest" is a starting point in the code. None of them is the character, and none may stand in for one.

| Needed | In the repository | Nearest | Still to be made |
|---|---|---|---|
| Star-Lord (Peter Quill) | nothing | `CH.figure` human body, face recipes in `core/people-faces.js` | face, clothes for each scene, mask, boot jets |
| Gamora | nothing | `CH.figure` with `build: 'female'` | face, skin colour, hair, clothes |
| Drax | nothing | `CH.figure` with a large build | body, skin pattern (Character Redesign has this), clothes |
| Rocket | nothing | nothing: no animal body stands on two legs | body, rig, fur, face, clothes |
| Groot | nothing | nothing with a rig. `core/forest-trees.js` has bark, for a tree | body, rig, bark, face |
| Named guards and officers | nothing | `CH.figure` civilian with `outfit: 'uniform'` or `'tactical'` | uniform, helmet, equipment |
| Other prisoners | unnamed humans only, `CH.figure(S, 'civilian', ...)` | the same | every species that is not human; prison clothes |

## Props

| Needed | In the repository | Still to be made |
|---|---|---|
| Quill's belongings: tape player and headphones, tape, mask, blasters | none of these. Pistols of an ordinary kind in `core/streetwear.js` | all of them |
| The prosthetic leg | nothing | the prop |
| The battery from the tower | nothing | the prop |
| The security wristbands | nothing. Manacles on one figure in `core/cast-asgard.js` | the prop, sized to each wearer's arm |
| Guards' weapons | Earth and Dark Elf weapons only (`core/army.js`, `core/cast-darkworld.js`) | the weapons |
| Security drones | `core/prison-kit.js` has one of an original, generic design. It is not the film's | the film's, if a licensed model is found |

## Ships

| Needed | In the repository | Still to be made |
|---|---|---|
| The Milano | nothing. The ships in `core/ships-darkworld.js` and `core/valkyrie.js` are of other films | the ship |

## Licences

No model was supplied for any of these. A third-party model needs a clear licence for this use (CC0 or CC BY), with its source, author and licence written down, and `core/glb.js` loads it. Models copied from a film or a game are not usable, whatever licence the uploader names.

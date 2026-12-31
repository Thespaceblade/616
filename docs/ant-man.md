# Ant-Man (2015): people and ants, and what differs from the film

The figures are in `core/cast-antman.js` (`ANTMAN`) and the ants in `core/ants.js` (`ANTS`). The header of each file says how to use it, resize it or replace it. Each event has its own notes.

Ant-Man and the ants can be made at any height, in metres. In the film Ant-Man is about 15 mm tall when small (`ANTMAN.SMALL`).

## Missing

These places stay empty until there is a model. To add one, set `ANTMAN.slots.<name>.figure`; every scene that asks for the person then has it.

| Who | Why |
|---|---|
| Darren Cross in the Yellowjacket suit (`yellowjacket`) | No model on the site, and none supplied |
| Darren Cross, Hank Pym, Hope van Dyne, Cassie Lang (`cross`, `hank`, `hope`, `cassie`) | No model |
| Scott Lang's face | No likeness: his bare head is one of the site's own faces |
| Falcon's pistols | Not made; one is shown in its holster |

## From the film's published stills

- **Ant-Man's suit:** worn red and near-black leather, silver piping, a belt with the regulator, gauntlets, and a helmet with red lenses. Its designer, Sammy Sheldon Differ, made it of leather after biker suits of the 1960s (motionpictures.org, December 2015).
- **Falcon's suit and wings:** broad grey panels near the body, long grey feathers with red set into them, and red blades at the tips (fxguide, "Ant-Man: Marvel's heist film").
- **The ants:** carpenter, bullet, crazy and fire ants. Winged carpenter ants carry the metal plate that Ant-Man rides on.

## Judged, with no source

- **Ant-Man:** the back, the soles and the seams. His helmet has only the main plates, and it does not open.
- **Falcon:** the front of the chest and the belt.
- **Scott's own clothes:** not taken from one scene.
- **The ants' sizes beside Ant-Man**, read by eye from a still: carpenter 27 mm, bullet 30 mm, fire 10 mm. The living ants are smaller, and `ANTS.KINDS` has their true sizes.
- **The ants' shapes** are simplified.

## Not the same as in Civil War

`CIVILWAR.antman` and `CIVILWAR.falcon` are the suits of *Captain America: Civil War* and are not changed.

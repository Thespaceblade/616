# The human body

`human.bin` is one human being as numbers: a mesh of the whole body with fingers, toes, ears, eyelids and teeth (13,400 vertices), its skeleton and weights, about 300 shapes that vary it (sex, age, build, and the parts of the face), the muscle groups of the face, and three coarser versions of the mesh. `core/people.js` reads it.

It is packed by `tools/people/pack.py` from the core assets of [MakeHuman](https://github.com/makehumancommunity/makehuman) at commit `a8bc2d5`: `base.obj`, the `.target` files, `default.mhskel` and `default_weights.mhw`. Those assets are released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (the project's `LICENSE.md`; its program code, which is not used here, is AGPL). No credit is required; it is given gladly.

The shapes are of generic people. None is a scan or a likeness of anyone.

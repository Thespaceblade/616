# One scene at several scales

`core/scale.js` (`window.SCALE`) lets a scene be seen by a person (1.7 m), by Ant-Man (15 mm) and by an eye below a millimetre, and lets
the camera travel between them in one shot. `dev/scale.html` shows all of it on one workbench.

## The rule
**Build everything at its true size in metres.** Do not enlarge a room to make somebody look small. The eye changes, never the room:
`S.unit` is the eye's height over 1.7 m, and the engine and the look read it wherever a length was set for a person. A scene that does not
call `SCALE` has no `S.unit` and is drawn as before.

## Loading
In `core/engine.js` NEED, before the scene's own files:

    antmanBath: ['core/scale.js', 'core/scale-surface.js', 'core/scale-fx.js', ...]

## Views
    SCALE.use(S, { size: 1.7 });                                      // the main view: a person in the room
    SC.key.points = S => [
      { id: '', name: 'The room' },
      { id: 'small', name: 'As Ant-Man sees it', p: [...], t: [...], fov: 48, glide: true, secs: 5,
        scale: { size: .015, focus: .06, aperture: 22, floor: .004 } },
    ];

| option | meaning | left out |
|---|---|---|
| `size` | height of the eye's owner, metres | 1.7 |
| `focus` | metres from the eye to what is sharp; follows a zoom | what the camera looks at |
| `aperture` | f-number: 2.8 blurs a lot, 22 a little, 0 not at all | by size: 0 from 1 m up, 22 at 15 mm |
| `lens` | focal length, metres | that of a full-frame camera with the view's angle |
| `floor` | lowest the eye may go, metres: the surface it stands on and a little | .3 of size |
| `near` | nearest thing drawn, metres | size / 16 (.9 mm for Ant-Man) |
| `room` | how far from what is looked at walls and roof must still keep the sun out | 6 |
| `span` | least radius of the sharp shadow, in heights | 22 |

An event that opens on the small view calls `SCALE.use(S, { size: .015, ... })` and gives the wide one `scale: { size: 1.7 }`.
`glide: true` makes the arrows travel in one shot; `via: [{ p, t }, ...]` are places the eye passes on the way, over a rim or between
curtains. Without `glide` the view changes inside the cloud, as everywhere on the site. With reduced motion it is simply there.
Give small scenes `S.opening = false` or no row in `core/openings.js`: that file moves cameras by metres.

    const go = SCALE.travel(S, viewA, viewB, { secs: 6, via, hold: true });   // the same by hand; viewA null: from where the camera is
    go.set(.4);        // any moment of it, for a still
    await go.play();

## Figures
    const f = ANTMAN.antman(S, x, z, { y, size: 1.79 });
    const r = SCALE.resize(S, f, { from: 1.79, to: .015, secs: 1.1 });   // about its feet, in ratio
    r.set(.5);  r.size(.2);  await r.play();  r.play(true);               // half way; 20 cm tall; shrink; grow back

## Close range
    SCALE.detail(S, rug, { near: .3, size: .3, build: () => pile });      // made the first time a small eye comes near, then shown and hidden

## Precision
- Vertices are small numbers about their mesh's own origin; the mesh's matrix puts it in place. Do not bake a teaspoon into a room's mesh
  at 8 m: a 32-bit number there steps by half a micron, and lighting normals of tiny parts go first.
- Keep small scenes within a few tens of metres of the origin. Best: the small view's subject at the origin.
- The depth buffer has 24 bits: at a near plane of .9 mm it separates .02 mm at 50 cm, .07 mm at 1 m and 1.7 mm at 5 m.

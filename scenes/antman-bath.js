// 616 | Ant-Man (2015): Scott Lang puts on the suit he took from Hank Pym's safe, presses the buttons on its gloves in a bathtub and shrinks for the
// first time. The tap is turned on, and he runs from the water.
// The room is scenes/bathroom.js, the water core/tapwater.js; this file holds the event alone, and the room stands without it.
(() => {
  'use strict';
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), q = new URLSearchParams(location.search), MM = .001;
  const SCOTT = [.004, .2], SIZE = .015;
  const Y = (x, z) => BATHROOM.tub.height(x, z);
  const small = o => ({ size: SIZE, ...o });
  // Every camera. Those with site are the event's own viewpoints; the rest are for looking closely at the room (dev/antman-bath.html).
  const spots = () => {
    const [x, z] = SCOTT, y = Y(x, z);
    return [
      { id: '', name: 'As small as Scott', site: true, p: [x - .012, y + .0125, z - .046], t: [x + .001, y + .0155, z + .012], fov: 58, scale: small({ floor: y + .003, focus: .05, aperture: 16 }) },
      { id: 'room', name: 'From where a person stands', site: true, glide: true, secs: 6, via: [{ p: [.03, .72, -.2], t: [0, .2, .22] }], p: [1.12, 1.62, .5], t: [-.02, .3, -.02], fov: 52, orbit: { az: [-.6, .35], dist: [.5, 1.1], polar: [.7, 1.45] }, scale: { size: 1.7, floor: .3 } },
      { id: 'wide', name: 'The whole room', p: [1.38, 1.7, .92], t: [-.15, .75, -.45], fov: 78, scale: { size: 1.7, floor: .2 } },
      { id: 'other', name: 'The other way', p: [-.3, 1.7, -.95], t: [.9, .8, .3], fov: 80, scale: { size: 1.7, floor: .2 } },
      { id: 'foot', name: 'From the drain to the foot end', p: [.022, Y(0, .47) + .016, .505], t: [-.02, .235, -.1], fov: 62, scale: small({ floor: .165, focus: .3, aperture: 22 }) },
      { id: 'drain', name: 'The drain', p: [-.06, Y(0, .4) + .05, .36], t: [.005, .165, .47], fov: 45, scale: small({ floor: .165 }) },
      { id: 'plug', name: 'The plug', p: [.02, Y(0, .4) + .022, .34], t: [.047, .185, .418], fov: 45, scale: small({ floor: .165 }) },
      { id: 'tap', name: 'The taps', p: [-.06, .43, .36], t: [0, .46, .66], fov: 40, scale: { size: .2, floor: .2, aperture: 22 } },
      { id: 'enamel', name: 'Enamel at two centimetres', p: [.0, Y(0, 0) + .012, -.02], t: [.012, Y(0, 0), .008], fov: 45, scale: small({ floor: .165 }) },
      { id: 'cloth', name: 'The hem of the curtain', p: [-.1, .3, .05], t: [-.235, .345, .08], fov: 45, scale: { size: .05, floor: .165 } },
      { id: 'under', name: 'Below the tub', p: [1.1, .28, .75], t: [0, .2, .35], fov: 50, scale: { size: .3, floor: .02 } },
    ];
  };

  async function build(S) {
    S.key = 'antmanBath'; S.year = 2015; S.lookOwn = true; S.opening = false; S.camPlanned = true; S.near = .001; S.far = 9000;
    LOOK.start(S, 'antmanBath', { size: 8, at: [0, .5, 0] }); await SC._h.pause();
    const R = S.bath = await BATHROOM.build(S, { light: 1 }), list = S.spots = spots(), id = SC.antmanBath.spot || '', free = /^@(.+)/.exec(id)?.[1].split(',').map(Number);
    // The one light that casts a shadow stands for the window past the foot of the tub: as strong as what comes in there
    const [x, z] = SCOTT, y = Y(x, z), dir = V(.13 - x, 1.55 - y, -1.2 - z).normalize(), e = R.O.at([x, y + .008, z], dir.toArray(), 128), up = R.O.at([x, y + .008, z], [0, 1, 0], 128), down = R.O.at([x, y + .008, z], [0, -1, 0], 128), sun = S.sunLight, hemi = S.hemiLight;
    sun.color.setRGB(...R.tint); sun.intensity = e[3] / Math.PI; sun.target.position.set(x, y, z); sun.position.copy(sun.target.position).addScaledVector(dir, 508);
    hemi.color.setRGB(up[0], up[1], up[2]).multiplyScalar(1 / Math.PI); hemi.groundColor.setRGB(down[0], down[1], down[2]).multiplyScalar(1 / Math.PI); hemi.intensity = 1; S.exposure = +q.get('exp') || .8;
    S.anchors = { ...(S.anchors || {}), scott: V(x, y, z) };
    const spot = free && free.length >= 6 ? { p: free.slice(0, 3), t: free.slice(3, 6), fov: free[6] || 45, scale: { size: free[7] || .015, floor: 0 } } : list.find(p => p.id === id) || list[0];
    S.cam = { p: spot.p, t: spot.t, fov: spot.fov }; S.orbit = spot.orbit || { az: [-.7, .7], dist: [.5, 2], polar: [.9, 1.75] }; S.maxPolar = 1.75; S.still = 0; S.swing = 0; SCALE.use(S, spot.scale || { size: 1.7 });
  }
  SC.antmanBath = { at: [37.78504, -122.41296], r: 600, sky: 0, bare: true, away: true, noClear: true, build, still: 0, spots, building: 'Building the bathroom' };
  SC.antmanBath.points = S => S.spots.filter(p => p.site);
})();

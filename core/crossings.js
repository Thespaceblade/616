// 616 — the ways off the Earth. A flight to a place on the Earth goes down through the cloud; one to another world goes through
// one of these in the cloud's place. The engine draws it over the picture just as it draws the cloud (engine.js fog): the picture
// changes hands while nothing else can be seen, and it lasts until the next world can be drawn.
//
//   bifrost   Asgard and the other realms: the light comes down, the way through space, and the light again
//   jump      the galaxy of the Guardians: a honeycomb closes over the picture, and one hexagonal gate after another goes by
//
// A place takes one with `via` in pages/data.js (PLACES), and its scene with the same `via` in engine.js (STUB). Each way has one
// gate (GATES in data.js, drawn by core/world.js), on the globe or far off in its sky, which stands for all the places behind it.
// Each is a fragment shader. a: how far it has closed, 0 to 1, and at 1 nothing shows through. go: 1 when it opens on the far side.
// t: seconds since it closed. b: the far end, 0 to 1, once the next world can be drawn. z: how far along it the camera is. asp: width over height. c: its middle on the screen.
// foot: where across the screen it starts from, the gate (else its middle). It must not flash: brightness changes slowly, whatever goes by.
window.CROSSINGS = (() => {
  const HEAD = `uniform float a, z, asp, go, t, b, foot; uniform vec2 c; varying vec2 u;
    float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }`;
  // The Bifrost, as the films show it. Outside, in Thor and The Dark World: a column of cream light, blown out, standing in shafts with
  // their colours only at the edges. Inside: The Dark World's journey (rays out of a dark mouth, blue and violet gas, one side burning)
  // with the ribbons of aurora of the first film, whose makers worked from auroras and Hubble's pictures. The far end is a star
  // with a long blue streak through the lens.
  const bifrost = HEAD + `
    // Light seen through a prism: cream where it is full, and its colours only at the edges of each shaft.
    vec3 fringe(float t){ return mix(mix(vec3(.86, .42, .93), vec3(.47, .40, 1.), smoothstep(.0, .35, t)), mix(vec3(.42, .95, .86), vec3(1., .80, .36), smoothstep(.55, 1., t)), smoothstep(.35, .55, t)); }
    // The strike: shafts of it standing side by side, sliding. m: how much light there is, d: the same a little aside, for the fringes.
    float shaft(float x, float y){ return n2(vec2(x * 3.1 + 7., y * .05 + z * .30)) * .50 + n2(vec2(x * 11., y * .07 - z * .55)) * .32 + n2(vec2(x * 34., y * .11 + z * .8)) * .18; }
    // e0: how near the side of the column, 0 to 1. The middle is blown out; the colours belong to the sides.
    vec3 light(vec2 p, float e0){
      float s = shaft(p.x, p.y), e = shaft(p.x + .020, p.y) - s, full = smoothstep(.16, .60, s + .12 * (1. - e0));
      vec3 o = mix(vec3(.84, .77, .70), vec3(.99, .965, .885), full);
      return mix(o, fringe(fract(n2(vec2(p.x * 2.3, 4.)) * 1.6)), clamp(abs(e) * 5.5, 0., .55) * mix(.30, 1., e0 * e0)) + vec3(.03, .03, .02) * full;
    }
    // Stars going by: long threads of light in the lanes of a ring, further apart than they look.
    float threads(float w, float l, float n, float s, float seed){
      float k = w * n, i = floor(k), r = h1(i + seed), y = l * 1.5 + z * s * (.7 + .6 * r) + r * 31., j = floor(y), q = h1(j * 7.1 + i + seed);
      return step(.74, q) * smoothstep(.5, .06, abs(fract(k) - .5) * (1.5 + 2. * r)) * smoothstep(.0, .75, fract(y)) * smoothstep(1., .93, fract(y)) * (.35 + .65 * h1(q * 91.));
    }
    // The way itself: deep space, rays out of a small dark mouth far ahead, clouds of gas, one side of them burning.
    vec3 space(vec2 p, float r){
      vec2 dir = p / max(r, 1e-3); float w = atan(p.y, p.x) / 6.2831853 + .5, l = log(max(r, .004));
      float gas = 0., hot = 0., fine = 0., sum = 0.;
      for (int i = 0; i < 3; i++) { float k = z * .42 + float(i) / 3., f = fract(k), g = sin(f * 3.14159), o = floor(k) * 13.7 + float(i) * 31.3; vec2 q = p * mix(3.6, .55, f) + o;
        q += .55 * vec2(n2(q * 1.3 + 5.), n2(q * 1.3 + 19.)); float a1 = n2(q * 1.1), a2 = n2(q * 2.7 + 3.), a3 = n2(q * 6.1 + 8.); gas += (a1 * .55 + a2 * .30 + a3 * .15) * g; hot += (n2(q * .9 + 60.) * .6 + a2 * .4) * g; fine += (1. - abs(a3 * 2. - 1.)) * a2 * g; sum += g; }
      gas /= sum; hot /= sum; fine /= sum;
      vec3 c = vec3(.004, .005, .020);
      float body = smoothstep(.36, .74, gas) * smoothstep(.03, .5, r);
      c += body * mix(vec3(.05, .07, .52), vec3(.42, .08, .60), smoothstep(.40, .62, hot)) * 1.15;
      c += body * vec3(.02, .36, .44) * smoothstep(.52, .34, hot) * .9;
      float side = smoothstep(.05, .95, dot(dir, vec2(cos(z * .11 - .5), sin(z * .11 - .5))));
      float fire = side * smoothstep(.44, .72, gas * .55 + hot * .5) * smoothstep(.12, .55, r);
      c += fire * mix(vec3(.86, .07, .03), vec3(1., .44, .07), fine * 1.3) * 1.45 + fire * fine * vec3(.5, .22, .06);
      // rays
      float ray = pow(n2(dir * 9. + z * .16) * .55 + n2(dir * 23. - z * .22) * .45, 3.2) * 3.4, reach = exp(-r * 1.9);
      c += ray * reach * mix(vec3(.62, .76, 1.), vec3(.55, .50, 1.), smoothstep(.1, .9, r)) * 1.7;
      c += exp(-r * 7.) * vec3(.46, .60, 1.) * .8;
      // ribbons of aurora that keep to the walls and swing as they go by
      for (int i = 0; i < 3; i++) { float f = float(i), at = f * .333 + .12 * sin(z * .33 + f * 2.1 + l * .7) + .05 * sin(l * 2.3 - z * .9 + f), d = abs(fract(w - at + .5) - .5), wide = .035 + .035 * n2(vec2(l * 1.4 + z, f * 9.));
        float band = smoothstep(wide, 0., d), run = .30 + .70 * n2(vec2((w - at) * 150., l * 1.1 + z * 1.9 + f * 5.));
        c += band * run * smoothstep(.10, .75, r) * mix(vec3(.10, .90, .62), i == 1 ? vec3(.30, .46, 1.) : vec3(.20, .80, .95), smoothstep(0., wide, d)) * .85; }
      c += (threads(w, l, 90., 2.1, 3.) * vec3(.80, .90, 1.) + threads(w, l, 170., 3.1, 41.) * vec3(1., .86, .74) * .8 + threads(w, l, 260., 4.2, 77.) * .5) * smoothstep(.05, .45, r) * 1.05;
      c *= smoothstep(.0, .060, r + .012 * ray);   // the mouth
      return c;
    }
    void main(){
      vec2 p = u * vec2(asp, 1.) - c; float far = asp + abs(foot) + .25, x = u.x * asp - foot;
      vec2 q = p + .05 * vec2(sin(z * .9), cos(z * .7)); float r = length(q);
      // from the strike into the way, and out of it through the star that the far end is
      float lit = 1. - smoothstep(.0, .75, t); vec3 o = vec3(0.);
      if (b < 1. && lit < 1.) {
        o = space(q, r); float k = b * b;
        float star = exp(-r * mix(16., 1.1, k)) * smoothstep(0., .25, b) * 1.6, spikes = pow(n2(q / max(r, 1e-3) * 13. + 3.), 4.) * 2.6 * exp(-r * mix(6., .8, k)) * b;
        float streak = exp(-abs(q.y) * mix(90., 26., b)) * exp(-abs(q.x) * .55) * smoothstep(.05, .5, b);
        o += vec3(1., .97, .92) * (star + spikes) + vec3(.16, .38, 1.) * streak * 1.1;
        float pr = r / mix(.25, 1.6, k); o += fringe(clamp(pr, 0., 1.)) * exp(-pow((pr - .8) * 4., 2.)) * .22 * b;
        o = 1. - exp(-o * 1.35);
      }
      // The column stands across the picture: single shafts first, then all of it. It thins out again the same way.
      float wide = pow(a, 1.35) * far * 1.25, side = clamp(abs(x) / max(wide, .05), 0., 1.), s = shaft(p.x, p.y) - .5, in_ = (wide - abs(x)) + s * .55 * (1. - a), body = smoothstep(-.02, .20 + .12 * (1. - a), in_), halo = exp(-max(-in_, 0.) * 5.) * .34 * smoothstep(0., .15, a);
      o = mix(o, light(p, side), max(lit, smoothstep(.62, 1., b)));
      if (a < .995) { float rim = smoothstep(.30, .0, abs(in_ - .06)); o = mix(o, fringe(fract(p.x * 1.7 + s * 1.5)) , rim * .42); o = mix(vec3(1., .93, .82), o, smoothstep(-.10, .12, in_)); }
      gl_FragColor = vec4(o, max(max(body, halo), smoothstep(.965, .99, a)));
    }`;
  const jump = HEAD + `
    float hexd(vec2 p){ p = abs(p); return max(p.x * .8660254 + p.y * .5, p.y); }
    // The honeycomb over the picture: the middle of the cell p is in, and how far p is from its rim.
    vec3 cell(vec2 p){ vec2 s = vec2(1., 1.7320508), A = (floor(p / s) + .5) * s, B = (floor(p / s - .5) + 1.) * s, a_ = p - A, b_ = p - B; vec2 q = dot(a_, a_) < dot(b_, b_) ? a_ : b_; q = abs(q); return vec3(p - (dot(a_, a_) < dot(b_, b_) ? a_ : b_), .5 - max(q.y * .8660254 + q.x * .5, q.x)); }
    void main(){
      vec2 p = u * vec2(asp, 1.) - c, q = p + .04 * vec2(sin(z * 1.1), cos(z * 1.4));
      float tw = z * .22, cs = cos(tw), sn = sin(tw); q = mat2(cs, -sn, sn, cs) * q;
      float r = hexd(q), d = .5 / max(r, .015), k = d * 1.25 + z * 2.6, i = floor(k), f = fract(k), near = smoothstep(9., .6, d);
      // gates, one behind another: a bright frame, and between them the walls of the way
      float e = abs(f - .5), px = fwidth(k) * 1.2, frame = max(smoothstep(.085 + px, .085 - px * .3, e), .45 * smoothstep(.30, .08, e));
      float ang = atan(q.y, q.x) / 6.2831853 + .5, side = fract(ang * 6.), rib = smoothstep(.10, .0, min(side, 1. - side));
      float tone = h1(i), flowing = n2(vec2(ang * 18. + tone * 3., k * 1.6));
      vec3 cool = mix(vec3(.05, .16, .52), vec3(.10, .55, .85), flowing), warm = mix(vec3(.60, .16, .42), vec3(1., .56, .16), flowing);
      vec3 wall = mix(cool, warm, smoothstep(.52, .95, .5 * tone + .6 * n2(vec2(ang * 5. + 3., k * .35))));
      vec3 o = wall * (.42 + .50 * flowing) * near + vec3(.012, .016, .05);
      o += mix(vec3(.45, .85, 1.), vec3(1., .80, .48), tone) * frame * near * .72 + vec3(.5, .8, 1.) * rib * near * .20;
      o = mix(o, vec3(.93, .97, 1.), clamp(exp(-r * 6.) * 1.1, 0., 1.));
      o = o / (1. + .18 * o); o *= 1. - .22 * smoothstep(.6, 1.9, r);
      // Cell by cell over the picture, from the middle out; and away again the same way.
      vec3 g = cell(p * 5.); float far = length(vec2(asp, 1.) + abs(c)) * 5., own = length(g.xy) / far * .72 + h2(g.xy + 3.1) * .10, shut = go > .5 ? 1. - a : a;
      float grown = smoothstep(own, own + .18, shut) , in_ = smoothstep(.5 - grown * .54, .5 - grown * .54 + .03, g.z), rim = smoothstep(.07, .015, abs(g.z - (.5 - grown * .54) - .02)) * grown * (1. - smoothstep(.75, 1., grown));
      float body = go > .5 ? 1. - in_ * step(.001, grown) : in_ * step(.001, grown);
      o = mix(o, vec3(.75, .95, 1.), rim * .8);
      gl_FragColor = vec4(o, max(max(body, rim * .8) * smoothstep(0., .05, a), smoothstep(.97, .995, a)));
    }`;
  // stay: the least time inside, in seconds, out from the Earth and back to it. land: how long the far end takes to come up.
  return { bifrost: { shader: bifrost, stay: [2.6, 1.5], land: .75 }, jump: { shader: jump, stay: [1.3, .8], land: .2 } };
})();

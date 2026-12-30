// 616 | The Valkyrie goes down, 1945 (Captain America: The First Avenger). Hydra's flying wing is on its way to New York with its
// bombs aboard. The Red Skull is gone and the Tesseract has burnt its way out through the floor. Steve Rogers, alone at the controls,
// puts the nose down towards the ice.
//
// The aircraft (core/valkyrie.js) stays near the origin and the world goes past it: +z is astern. Everything outside repeats every L
// metres along z, so the flight has no seam. The ice lies at y = -ALT. The running loop comes down out of the first height and holds
// low over the ice; the crash itself is not shown.
//   S.craft            the aircraft (its API is at the top of core/valkyrie.js)   S.steve   the figure in the pilot's seat
//   S.fly({ ... })     { auto: true|false (the descent), speed: m/s over the ice, clouds: 0 to 1 }
//   S.shoot(view, n)   puts a view at a named camera: any of craft.cams, or VIEWS below. Cabin cameras ride with the aircraft.
//   ?view=<name> on dev/valkyrie.html opens there.
// Steve is the kit's `cap-ww2`, seated by pilot() below. To use a better model, change that one function: the seat is
// S.craft.slots.pilot, its origin at the hips. Not as in the film, as far as can be told: his suit is the kit's, without wear or damage.
// The place is an unnamed stretch of the Arctic; the film does not say where. The mountains are made up.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, ALT = 430, L = 24000, SPEED = 108, V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c), lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const SUN = V(-.84, .24, -.4).normalize(), FULL = !window.LOOK || LOOK.state.tier === 'full';
  const SKY = { time: 'day', sunDir: SUN.toArray(), top: '#3f70ac', mid: '#d7dfe4', art: .55, sc: '#ffe0b8', clouds: { cover: .3, kind: 'cumulus', cirrus: .55 },
    fog: { color: '#cbd6e1', near: 2600, far: 27000, haze: .00005, height: 420, ground: -ALT, clear: .2, clearHeight: 1400, tint: [1.2, 1.06, .9] }, ground: '#aebccb' };
  const VIEWS = {
    hero: { p: [-8.5, 3.6, -39.5], t: [4.6, -1.9, -17], fov: 52, about: 'Off the nose, with the pilot behind the glass' }, whole: { p: [-74, 30, -104], t: [9, -8, 4], fov: 50, about: 'The whole wing off the left bow' }, front: { p: [12, 7, -165], t: [0, -1, 0], fov: 46, about: 'Head on' }, above: { p: [-34, 128, 34], t: [0, 0, 6], fov: 60, about: 'From above, with the ice below' },
    aft: { p: [66, 24, 92], t: [-8, -2, 4], fov: 52, about: 'Astern: the jets, the docked Parasits and the control surfaces' }, below: { p: [-52, -34, -58], t: [6, 0, 6], fov: 56, about: 'From below' }, parasits: { p: [60, 8, 38], t: [36, .5, 18], fov: 48, about: 'The Parasits in the right wing' }, nose: { p: [-3.6, 1.5, -31], t: [.35, -.5, -23.9], fov: 38, about: 'The glazed nose and the pilot' }, far: { p: [-330, 70, -300], t: [60, -60, 40], fov: 44, about: 'The aircraft in its landscape' },
  };

  // ---------- noise that repeats every n cells along z
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, z, n) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = q => ((q % n) + n) % n; return lerp(lerp(hash(i, m(j)), hash(i + 1, m(j)), a), lerp(hash(i, m(j + 1)), hash(i + 1, m(j + 1)), a), b); };
  // ridged: sharp crests, broad valleys
  const range = (x, z, seed) => { let s = 0, a = 1, w = 1, n = 8, f = n / L; for (let o = 0; o < 6; o++) { const r = 1 - Math.abs(2 * vn(x * f + seed + o * 17.3, z * f, n) - 1), k = r * r * w; s += k * a; w = clamp(k * 1.9, 0, 1); a *= .48; n *= 2; f *= 2; } return s / 1.75; };
  const GN = 'float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}';

  function mountains(S, flow, sd, x0, x1, top, seed) {
    const nx = FULL ? 84 : 48, nz = FULL ? 150 : 84, g = new T.BufferGeometry(), p = [], ix = [];
    const H = (x, z) => { const e = (x - x0) / (x1 - x0), cove = (vn(z * 16 / L + seed, 3.5, 1e6) - .5) * 0 + (vn(seed, z * 16 / L, 16) - .5) * .16; return -30 + ss(.0, .5, e + cove) * (.22 + .78 * ss(0, .75, e)) * range(x + seed * 100, z, seed) * top * (1 - .35 * ss(.8, 1, e)); };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const e = (i / nx) ** 1.25, x = lerp(x0, x1, e), z = j / nz * L - L / 2; p.push(sd * x, H(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; sd > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vG=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;' + GN + 'float rg(vec2 p){float a=0.,k=.5;for(int i=0;i<4;i++){a+=k*(1.-abs(2.*nz(p)-1.));p=p*2.07+3.1;k*=.5;}return a;}')
        .replace('#include <color_fragment>', `vec3 gn=normalize(vG);float bump=rg(vW.xz*.0042+vW.y*.0021),fine=nz(vec2(vW.x+vW.z,vW.y*2.6)*.02);
          float steep=1.-gn.y+(bump-.5)*.42+(fine-.5)*.14;float rock=smoothstep(.4,.5,steep)*smoothstep(20.,160.,vW.y);
          vec3 rk=mix(vec3(.10,.11,.13),vec3(.23,.22,.22),fine);diffuseColor.rgb=mix(vec3(.88,.91,.95),rk,rock*.92);`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          { float e=22.;vec2 q=vW.xz*.0042+vW.y*.0021;float b0=rg(q);vec3 g3=vec3(rg(q+vec2(e*.0042,0.))-b0,0.,rg(q+vec2(0.,e*.0042))-b0)*2.6;normal=normalize(normal-(viewMatrix*vec4(g3,0.)).xyz); }`);
    };
    for (const k of [-1, 0, 1]) { const o = new T.Mesh(g, m); o.position.z = k * L; o.userData.keep = o.userData.noContact = true; flow.add(o); }
  }

  // ---------- the sea ice: floes, leads of dark water, new grey ice, pressure ridges where floes have met, wind-cut snow
  function ice(S, U) {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, envMapIntensity: .75 });
    m.onBeforeCompile = s => {
      s.uniforms.off = U.off;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW;uniform float off;${GN}
        vec2 h2(vec2 p,float n){p.y=mod(p.y,n);return vec2(hh(p),hh(p+57.3));}
        float pn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(vec2(i.x,mod(i.y,n))),hh(vec2(i.x+1.,mod(i.y,n))),f.x),mix(hh(vec2(i.x,mod(i.y+1.,n))),hh(vec2(i.x+1.,mod(i.y+1.,n))),f.x),f.y);}
        // cells: distance to the nearest edge, the way to it, and the cell's own number
        vec4 floe(vec2 x,float n){vec2 i=floor(x),f=fract(x),mg,mr;float md=8.;for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){vec2 g=vec2(a,b),r=g+h2(i+g,n)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
          float id=hh(vec2(i.x+mg.x,mod(i.y+mg.y,n)));md=8.;vec2 dir=vec2(1,0);for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){vec2 g=mg+vec2(a,b),r=g+h2(i+g,n)-f;if(dot(mr-r,mr-r)>1e-5){vec2 q=normalize(r-mr);float d=dot(.5*(mr+r),q);if(d<md){md=d;dir=q;}}}return vec4(md,dir,id);}
        float scrap(vec2 w,float px){vec4 F=floe(w/25.,960.);return smoothstep(2.+5.*F.w,3.5+5.*F.w+px,F.x*25.+3.*(nz(w*.3)-.5))*step(.38,F.w);}
        vec3 iceN;float iceR;`)
        .replace('#include <color_fragment>', `
          vec2 w=vec2(vW.x,vW.z-off);float dist=length(vViewPosition),px=dist*.0011;
          vec2 warp=vec2(pn(w/120.,200.),pn(w/120.+31.,200.))*120.+vec2(pn(w/30.,800.),pn(w/30.+9.,800.))*20.;
          vec4 A=floe((w+warp)/600.,40.),B=floe((w+warp*.6+77.)/150.,160.);float da=A.x*600.,db=B.x*150.;
          float open=pn(w/1500.+4.,16.),wide=mix(-30.,74.,smoothstep(.34,.84,open))+18.*(pn(w/75.+3.,320.)-.5),lead=1.-smoothstep(wide-1.5-px,wide+1.5+px,da);
          float crack=(1.-smoothstep(.6,2.6+px,db))*smoothstep(.42,.6,pn(w/60.+5.,400.))*smoothstep(.6,.74,pn(w/800.+9.,30.))*(1.-smoothstep(1500.,5000.,dist));
          float grey=smoothstep(.52,.66,pn(w/340.+2.,70.588))*lead+(1.-smoothstep(wide+1.,wide+9.+px,da))*(1.-lead)*.5*smoothstep(-1.,8.,wide);
          // ridges stand where a floe's edge is closed
          float rl=pn(w/260.+15.,92.3),rw=5.+rl*9.,rid=(1.-smoothstep(0.,rw,abs(da-wide-12.)))*smoothstep(.45,.7,rl)*(1.-lead),rb=(1.-smoothstep(0.,5.,db))*smoothstep(.55,.75,pn(w/300.,80.))*.7*(1.-lead);
          float near=1.-smoothstep(900.,4200.,dist),lump=nz(w*.22)*.6+nz(w*.61)*.4,drift=nz(vec2(w.x*.035+w.y*.012,w.y*.009-w.x*.004)),dr2=nz(vec2(w.x*.16+w.y*.05,w.y*.035));
          vec3 snow=vec3(.83,.87,.92)*(.9+.1*A.w)*(.92+.13*drift);snow=mix(snow,vec3(.68,.79,.87),.35*smoothstep(.6,.9,B.w)*smoothstep(.4,.8,drift));
          vec3 blue=vec3(.42,.66,.76),water=vec3(.018,.045,.07),gi=vec3(.27,.36,.43)*(.85+.3*nz(w*.02));
          snow*=.9+.16*pn(w/900.+21.,26.6667);float r=max(rid,rb);vec3 col=mix(snow,mix(blue,vec3(.93,.95,.97),smoothstep(.3,.62,lump)),r*.7*near);
          col=mix(col,mix(water,gi,clamp(grey,0.,1.)),max(lead,crack*.8));diffuseColor.rgb=col;
          iceR=mix(.88,mix(.13,.55,clamp(grey,0.,1.)),max(lead,crack));
          float brash=lead*smoothstep(.5,.64,pn(w/480.+40.,50.))*scrap(w+warp*.3,px)*(1.-smoothstep(2600.,6000.,dist));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.9),brash);iceR=mix(iceR,.85,brash);lead*=1.-brash;
          vec2 g=(vec2(nz(w*.22+vec2(.4,0.)),nz(w*.22+vec2(0.,.4)))-nz(w*.22))*3.2*r*near+(vec2(nz(vec2((w.x+7.)*.035+w.y*.012,w.y*.009-(w.x+7.)*.004)),nz(vec2(w.x*.035+(w.y+7.)*.012,(w.y+7.)*.009-w.x*.004)))-drift)*.55*(1.-lead)+(dr2-.5)*vec2(.07,.03)*near*(1.-lead);
          g+=-A.yz*sign(da-wide-12.)*rid*.55-B.yz*rb*.3; iceN=normalize(vec3(-g.x,1.,-g.y));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=iceR;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(iceN,0.)).xyz);vec3 geometryNormal=normal;');
    };
    const o = new T.Mesh(new T.PlaneGeometry(64000, 64000, 24, 24), m); o.rotation.x = -PI / 2; o.position.y = -ALT; o.receiveShadow = false; o.userData.keep = o.userData.noContact = true; S.add(o); return o;
  }

  // ---------- icebergs frozen into the pack, and the blocks of the nearer ridges
  function bergs(S, flow) {
    const R = K.rng(77), p = [], c = [], ix = [], put = (x, z, r, h, seed) => {
      const n = 30, rows = [[1.03, 0], [1, .72], [.96, .97], [.8, 1.02], [.4, 1.05]], o = p.length / 3;
      for (const [q, y] of rows) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = r * q * (.45 + .6 * vn(Math.cos(a) * 1.3 + seed * 5, Math.sin(a) * 1.3 + 40, 999) + .45 * vn(Math.cos(a) * 4 + seed, Math.sin(a) * 4 + 80, 999)) * (y < .1 ? 1.04 : 1); p.push(x + Math.cos(a) * k * 1.35, y * h * (.45 + 1.1 * vn(Math.cos(a) * (1.6 * q) + seed, Math.sin(a) * (1.6 * q) + 9, 99)), z + Math.sin(a) * k); const s = y > .9; c.push(s ? .9 : .6, s ? .93 : .78, s ? .96 : .88); }
      p.push(x, h * 1.04, z); c.push(.92, .95, .98); const top = p.length / 3 - 1;
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * n + i, b = o + j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); } for (let i = 0; i < n; i++) ix.push(o + (rows.length - 1) * n + i, top, o + (rows.length - 1) * n + (i + 1) % n);
    };
    for (let i = 0; i < 46; i++) { const s = R() < .5 ? -1 : 1, big = R(); put(s * (420 + R() * 3300), (R() - .5) * L, 40 + big * big * 210, 16 + big * 46, i * 3.7); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose();
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75, envMapIntensity: .7 }); for (const k of [-1, 0, 1]) { const o = new T.Mesh(f, m); o.position.z = k * L; o.userData.keep = o.userData.noContact = true; flow.add(o); }
  }

  // ---------- cloud: soft sheets below the aircraft and banks along the mountains, lit from the sun's side
  function puffMap() {
    const n = 128, d = new Uint8Array(n * n * 4 * 4), N = n * 2;
    for (let v = 0; v < 4; v++) { const den = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * 2 - 1, Y = y / n * 2 - 1; let s = 0, a = .5, f = 3; for (let o = 0; o < 5; o++) { s += a * vn(x / n * f + v * 31 + o * 7, y / n * f + v * 13, 999); a *= .52; f *= 2; } den[y * n + x] = clamp((s - .2 - .5 * (X * X + Y * Y)) * 2.6, 0, 1) * ss(1, .78, Math.hypot(X, Y)); }
      const ox = (v & 1) * n, oy = (v >> 1) * n, at = (x, y) => den[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((oy + y) * N + ox + x) * 4, k = 5; d[o] = clamp(128 + 300 * (at(x - k, y) - at(x + k, y)), 0, 255); d[o + 1] = clamp(128 + 300 * (at(x, y - k) - at(x, y + k)), 0, 255); d[o + 2] = 255 * at(x, y); d[o + 3] = 255; } }
    const t = new T.DataTexture(d, N, N); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  function clouds(S, U) {
    const R = K.rng(313), list = [], add = (x, y, z, w, h, a) => list.push([x, y, z, w, h, a, R() * 4 | 0, R()]);
    // low sheets of sea smoke and stratus over the leads, in groups, clear of the aircraft
    for (let i = 0; i < (FULL ? 34 : 20); i++) { const x0 = (R() - .5) * 9000, z0 = (R() - .5) * L, y0 = -ALT + 70 + R() * 120, n = 7; for (let k = 0; k < n; k++) { const w = 340 + R() * 520; add(x0 + (R() - .5) * 1300, y0 + (R() - .5) * 40, z0 + (R() - .5) * 1100, w, w * (.2 + R() * .1), .75 + R() * .25); } }
    // banks against the mountains
    for (let i = 0; i < (FULL ? 70 : 40); i++) { const s = R() < .62 ? 1 : -1, w = 900 + R() * 1500; add(s * (4300 + R() * 2600), -ALT + 170 + R() * 420, (R() - .5) * L, w, w * (.2 + R() * .13), .8 + R() * .2); }
    list.sort((a, b) => Math.hypot(b[0] + 40, b[2] + 50) - Math.hypot(a[0] + 40, a[2] + 50));
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(0, 4))), 4)); g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(4))), 4)); g.instanceCount = list.length;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: puffMap() }, off: U.off, amount: U.cloud, sun: { value: SUN }, lit: { value: C('#fff3e2') }, shade: { value: C('#a9bcd3') }, haze: { value: C(SKY.fog.color) } },
      vertexShader: `attribute vec4 a,b;uniform float off;uniform vec3 sun;varying vec2 vU,vL;varying float vA,vD,vH;void main(){vec3 c=a.xyz;c.z=mod(c.z+off+${L / 2}.,${L}.)-${L / 2}.;float d=distance(c,cameraPosition);
        vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])),f=normalize(c-cameraPosition),u=normalize(mix(vec3(0.,1.,0.),normalize(cross(r,f)),.75));vec3 p=c+r*position.x*a.w+u*position.y*b.x*mix(1.,2.2,abs(f.y));
        vU=uv*.5+vec2(mod(b.z,2.),floor(b.z*.5))*.5;vL=vec2(dot(sun,r),dot(sun,u));vA=b.y*smoothstep(1500.,3200.,d)*(1.-smoothstep(${L * .4}.,${L * .5}.,abs(c.z)));vD=d;vH=p.y+${ALT}.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D map;uniform vec3 lit,shade,haze;uniform float amount;varying vec2 vU,vL;varying float vA,vD,vH;void main(){vec4 t=texture2D(map,vU);vec2 n=(t.xy-.5)*2.;float k=clamp(.5+dot(n,normalize(vL+1e-4))*.75-.25*t.z,0.,1.);vec3 c=mix(shade,lit,k)*1.02;c=mix(c,haze,1.-exp(-vD*.00007));gl_FragColor=vec4(c,t.z*vA*amount*smoothstep(5.,90.,vH));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.userData.keep = o.userData.noContact = true; S.add(o); return o;
  }

  async function build(S) {
    S.scene.fog = new T.Fog(C(SKY.fog.color), SKY.fog.near, SKY.fog.far); S.lookOwn = S.skyOwn = true; S.far = 34000; S.exposure = .74;
    K.lights(S, { sky: '#b4cdec', ground: '#b9c8d8', hemi: .5, sunCol: '#ffd6a2', sun: 3, dir: SUN.toArray(), size: 200 }); S.shadowSpan = 90;
    S._sky = K.sky.apply(S, SKY); S.scene.environment = S._sky.env(NYC.renderer);
    const U = { off: { value: 0 }, cloud: { value: 1 } }, flow = new T.Group(); flow.position.y = -ALT; flow.userData.keep = true; S.add(flow);
    ice(S, U); await K.slice(); mountains(S, flow, 1, 4300, 12500, 2250, 3); await K.slice(); mountains(S, flow, -1, 8200, 16500, 1900, 11); await K.slice(); bergs(S, flow); clouds(S, U); await K.slice();
    const craft = S.craft = VALKYRIE.build(S, { pitch: -6, power: .75, energy: .4, tesseract: 0 }); await K.slice();
    pilot(S, craft); await K.slice();
    const air = { auto: true, speed: SPEED, clouds: 1 }; let way = 5200;
    S.fly = o => { Object.assign(air, o); U.cloud.value = air.clouds; };
    // the way down: steep at first, then flatter, to LOW metres over the ice. The nose follows the path, and the surfaces the nose
    const LOW = 80, FROM = 420, FALL = 26;
    const wave = t => { const h = LOW + FROM * Math.exp(-t / FALL), v = -FROM / FALL * Math.exp(-t / FALL), a = t * .21, b = t * .13 + 1; return { bank: 2.6 * Math.sin(a) + .5 * Math.sin(t * .47), pitch: Math.atan2(v, SPEED) / PI * 180 + .8 + .4 * Math.sin(b), x: 3 * Math.sin(a - .9), y: h - ALT + .5 * Math.sin(t * .6), aileron: .2 * Math.cos(a) + .1 * Math.sin(t * .47 + 1), elevator: -.25 + .3 * (1 - Math.exp(-t / FALL)) + .1 * Math.cos(b), rudder: .1 * Math.cos(a - .3), climb: v, turn: .8 * Math.sin(a), altitude: h, speed: SPEED * 3.6, heading: 2.5 * Math.sin(a - 1.2) }; };
    S.up((t, dt) => {
      way = (way + air.speed * dt) % L; U.off.value = way; flow.position.z = way > L / 2 ? way - L : way;
      if (air.auto) craft.set(wave(t)); craft.update(t); ride();
    });
    // a cabin camera is fixed to the aircraft: it takes the aircraft's movement, and its up, each frame. One outside only goes down with it
    const was = new T.Matrix4().copy(craft.group.matrixWorld), step = new T.Matrix4(); let wasY = craft.group.position.y;
    function ride() {
      craft.group.updateMatrixWorld(true); step.copy(was).invert().premultiply(craft.group.matrixWorld); was.copy(craft.group.matrixWorld); const dy = craft.group.position.y - wasY; wasY += dy;
      for (const v of (window.NYC && NYC.views) || []) if (v.S === S && v.controls) { if (v.ride) { v.cam.position.applyMatrix4(step); v.controls.target.applyMatrix4(step); v.cam.up.set(0, 1, 0).transformDirection(craft.group.matrixWorld); } else if (dy) { v.cam.position.y += dy; v.controls.target.y += dy; if (v.home) { v.home.p.y += dy; v.home.t.y += dy; } } }
    }
    S.ride = ride;
    S.shot = n => { if (craft.cams[n]) return craft.camera(n); const c = n === 'hero' ? S.cam : VIEWS[n], y = craft.group.position.y; return c && { ...c, p: [c.p[0], c.p[1] + y, c.p[2]], t: [c.t[0], c.t[1] + y, c.t[2]] }; };
    S.shoot = (v, n) => {
      const c = S.shot(n); if (!c || !v.controls) return; ride(); const inside = !!craft.cams[n], q = v.controls; v.ride = inside; v.swing = 0; v.fly = null; q.autoRotate = false;
      v.cam.up.set(...(c.up || [0, 1, 0])); v.cam.position.set(...c.p); q.target.set(...c.t); const d = v.cam.position.distanceTo(q.target); q.minDistance = inside ? Math.min(.4, d * .5) : d * .4; q.maxDistance = inside ? d * 1.15 : d * 2.2; q.minAzimuthAngle = -Infinity; q.maxAzimuthAngle = Infinity; q.minPolarAngle = .1; q.maxPolarAngle = PI * .92; v.cam.fov = c.fov; v.home = { fov: c.fov, p: v.cam.position.clone(), t: q.target.clone() }; q.update(); NYC.redraw(4);
    };
    // the still's clock has stopped before the dome's own clouds are painted: keep them coming until they are there
    S.onStill = () => { let n = 0; const go = () => { const u = S._sky?.sky?.material.uniforms.bake; if (++n > 400 || u && u.value.x >= 1) return; S._sky.update(.06); NYC.redraw(); requestAnimationFrame(go); }; requestAnimationFrame(go); };
    S.views = VIEWS; S.still = 5; S.stillFrom = 4; S.swing = 0; S.spin = .12; S.maxPolar = PI * .82; S.camFloor = -ALT + 30; S.orbit = { az: [-1.3, 1.3], dist: [.3, 3.4], polar: [.35, 2.3] };
    const tall = innerWidth < innerHeight; S.cam = tall ? { p: [-22, 12, -60], t: [3, -3, -14], fov: 56 } : { p: VIEWS.hero.p, t: VIEWS.hero.t, fov: VIEWS.hero.fov }; S.camPlanned = true;
    S.label('Steve Rogers', 0, 1.2, -24.5); S.label('The Valkyrie', 0, 6, -6); S.label('Parasit flying bombs', 40, 3, 20);
  }

  // Steve Rogers in the pilot's seat, both hands on the wheel, his shield against the console beside him
  function pilot(S, craft) {
    const f = CH.figure(S, 'cap-ww2', 0, 0, { hands: 'fist' }), r = f.rig, k = f.scale.y; f.updateWorldMatrix(true, true);
    const hip = r.legs[0].getWorldPosition(V(0, 0, 0)).y, shield = r.hands[1].children.find(o => o.isGroup && o !== r.arms[1].palm && Math.abs(o.rotation.y - .38) < .01);
    r.legs.forEach((q, i) => { const s = i ? 1 : -1; q.rotation.set(-1.42, 0, s * .1); r.knees[i].rotation.x = 1.12; r.feet[i].rotation.x = .12; });
    r.trunk.rotation.x = .05; r.head.rotation.x = .1; for (const s of [-1, 1]) r.arms[+(s > 0)].reach(s * .17, .19, .55, s, -.8, -.4);
    if (shield) { const g = new T.Group(); shield.position.set(0, 0, 0); shield.rotation.set(0, 0, 0); g.add(shield); g.scale.setScalar(k); craft.attach('pilot', g, { x: -.98, y: -.32, z: .62, ry: -.5 }); g.scale.setScalar(k); g.rotation.x = -.28; }
    f.traverse(o => { o.userData.keep = true; }); craft.attach('pilot', f, { y: -hip + .1, z: .02, ry: PI, scale: k }); S.steve = f;
  }
  SC.valkyrie = { at: [79, -8], r: 900, sky: 0, bare: true, away: true, building: 'Building the Valkyrie', build };
})();

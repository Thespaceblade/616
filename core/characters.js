// Articulated diorama figures. Facing +Z, with the origin on the ground between the feet.
window.CH = (() => {
  const {T, std, cv, tex, rng} = K, pi=Math.PI, sides=[-1,1];
  const kinds=[
    'spiderman','spiderman-homecoming','spiderman-homemade','spiderman-ffh','spiderman-iron',
    'spiderman-integrated','spiderman-raimi','spiderman-tasm',
    'cap','cap-ww2','ironman','ironman-mk50','thor','thor-street','loki','loki-muzzled','loki-suit',
    'blackwidow','hulk','abomination','hawkeye','hawkeye-2021','katebishop','strange','wong',
    'docock','falcon','daredevil','bullseye','kingpin','sentry','void','shadow-burn','civilian'
  ];
  const materials=new Map(), geometries=new Map();
  materials.set=(k,m)=>Map.prototype.set.call(materials,k,K.lend(m));   // these go from scene to scene (lib.js lend)
  function material(color,metal=0){
    if(typeof color!=='string') return color;
    const key=color+metal;
    if(!materials.has(key)) materials.set(key,std(color,.68-metal*.54,metal));
    return materials.get(key);
  }
  function shared(key,fn){
    if(!geometries.has(key)) geometries.set(key,fn());
    return geometries.get(key);
  }
  const black='#161922', white='#eee9dc', red='#b51c30', blue='#20468b', navy='#182c49',
    brown='#513227', gold=material('#e2aa48',.62), steel=material('#acbdc9',.55),
    gun=material('#3d454e',.5), lacquer=material('#c21c28',.53), light=K.lend(K.emis('#b8faff',2.7));
  function mesh(g,geo,m,x=0,y=0,z=0){
    const o=new T.Mesh(geo,material(m));o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=true;g.add(o);return o;
  }
  function ball(g,m,x,y,z,w,h,d,seg){
    // Spend the triangles on silhouettes, not knuckles, clasps and rivets.
    const r=Math.max(w,h,d),n=seg||(LOD?(r<.05?6:8):r<.05?8:r<.115?10:r<.149?12:16);
    const o=mesh(g,shared('ball'+n,()=>new T.SphereGeometry(1,n,n*.75|0)),m,x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function box(g,m,x,y,z,w,h,d,angle=0){
    const o=mesh(g,shared('box',()=>new T.BoxGeometry()),m,x,y,z);
    o.scale.set(w,h,d);o.rotation.z=angle;return o;
  }
  const vec=p=>new T.Vector3(...p);
  function bone(g,m,a,b,r,end=r){
    const v=vec(b).sub(vec(a)), ratio=end/r;
    const n=r<.03?6:r<.07?8:12;
    const o=mesh(g,shared('shaft'+n+'/'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),m);
    o.position.copy(vec(a)).addScaledVector(v,.5);o.scale.set(r,v.length(),r);
    o.quaternion.setFromUnitVectors(vec([0,1,0]),v.normalize());return o;
  }
  function tube(g,m,r,points){
    return mesh(g,new T.TubeGeometry(K.curve(points),Math.min(18,points.length*3),r,r<.01?4:6),m);
  }
  function plate(g,m,pts,d=.012){
    const sh=new T.Shape(pts.map(p=>new T.Vector2(...p)));
    return mesh(g,new T.ExtrudeGeometry(sh,{depth:d,bevelSegments:1,bevelSize:.003,bevelThickness:.003}),m);
  }
  // A closed shell between rows of [height, left, right]. Both the outer
  // surface and its return edge follow the same cross-section.
  function shellPanel(parent,m,rows,surface,depth,s=1,cols=8){
    const vertices=[],faces=[],uv=[],n=rows.length*(cols+1);
    function quad(a,b,c,d){faces.push(a,b,c,a,c,d);}
    for(let side=0;side<2;side++)rows.forEach(([y,l,r],j)=>{
      for(let i=0;i<=cols;i++){
        const u=i/cols,x=l+(r-l)*u,k=vertices.length/3;
        vertices.push(x*s,y,surface(x,y,u,j)-depth*side);uv.push(u,j/(rows.length-1));
        if(i&&j){
          const a=k-cols-2,b=k-cols-1;
          if(side)quad(a,k-1,k,b);else quad(a,b,k,k-1);
        }
        if(side)continue;
        if(i&&!j)quad(k-1,k-1+n,k+n,k);
        if(i&&j===rows.length-1)quad(k-1,k,k+n,k-1+n);
        if(j&&i===0)quad(k-cols-1,k,k+n,k-cols-1+n);
        if(j&&i===cols)quad(k-cols-1,k-cols-1+n,k+n,k);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(s*depth<0?faces.reverse():faces);geo.computeVertexNormals();
    return mesh(parent,geo,m);
  }
  // A neutral head built in horizontal sections. The cheek and brow project
  // beyond the eye socket while the chin narrows below the jaw hinge.
  // A helmet of armour: one smooth shell, and a faceplate cut from the same form that stands a little proud of it,
  // with the eyes and the mouth sunk into it. Both take their lines from the lower half of the panel sheet.
  const HELM=[[.168,0,-.02,-.02],[.163,.045,.026,-.075],[.149,.083,.07,-.114],[.122,.108,.103,-.14],[.08,.12,.1235,-.154],[.03,.1235,.133,-.158],[-.02,.122,.1365,-.152],[-.06,.1195,.139,-.136],[-.1,.115,.1395,-.114],[-.135,.106,.134,-.094],[-.158,.094,.123,-.082],[-.172,.08,.107,-.074]];
  const helmAt=i=>spline(HELM.map(k=>[-k[0],k[i]])),hW=helmAt(1),hF=helmAt(2),hB=helmAt(3);
  function helmPoint(a,y){
    const w=Math.max(0,hW(-y)),f=hF(-y),b=hB(-y),c=(f+b)/2,s=Math.sin(a),k=Math.cos(a),e=k>0?2/2.6:2/2.2;return [w*spow(s,e),y,c+(k>0?f-c:c-b)*spow(k,e)];
  }
  const helmZ=(x,y)=>{const q=2.6,w=Math.max(.001,hW(-y)),f=hF(-y),c=(f+hB(-y))/2;return c+(f-c)*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x)/w),q)),1/q);};
  // Straight runs with corners between them, not a curve: cheek guards, temples and a squared chin.
  const bent=pts=>x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const [a,p]=pts[i],[b,q]=pts[i+1];return p+(q-p)*clamp01((x-a)/(b-a));};
  const plateW=bent([[-.118,.054],[-.088,.079],[-.045,.098],[-.004,.1035],[.03,.0905],[.082,.081],[.1,.062],[.15,.05]]);
  // The slits: a band that rises outwards, from ax = .02 to .083.
  const slitMid=ax=>.0045+.16*(ax-.035),slitHalf=ax=>.0078*Math.pow(clamp01((ax-.0215)/.016),.6)*Math.pow(clamp01((.0885-ax)/.02),.55);
  function plateZ(x,y){
    const ax=Math.abs(x),d=Math.abs(y-slitMid(ax))-slitHalf(ax),into=slitHalf(ax)>.0012?1-smooth(-.002,.005,d):0;let z=helmZ(x,y)+.0045;
    // The bevels: a brow over the slits, a flat centre that runs down the face, cheeks that fall away from it.
    z+=.0055*gauss(y-slitMid(ax)-.0165,.0085)*(1-smooth(.075,.092,ax))+.004*gauss(ax,.018)*smooth(-.075,-.05,y)*(1-smooth(.02,.05,y));
    z-=.0065*smooth(0,.028,ax-.036-.32*(y+.085))*smooth(-.12,-.09,y)*(1-smooth(-.022,-.006,y));
    z+=.0035*gauss(ax-.058,.022)*gauss(y+.022,.012)-.004*gauss(y+.0965,.0036)*(1-smooth(.036,.05,ax))+.003*gauss(y+.122,.014)*(1-smooth(.03,.045,ax));
    return z-.0035*into;
  }
  function helmet(head,shell,yellow,dark){
    const K1=LOD;
    const half=[[-.0002,.03],[.03,.06],[.06,.09]],up=(u,v)=>[u*.5,.5*v];
    mesh(head,shared('helm/shell'+K1,()=>{
      const nu=[40,20,12][LOD],nv=[22,11,6][LOD],g=grid(nu,nv,(u,v)=>{const a=(u-.5)*2*pi,y=.168-.34*(1-Math.cos(v*pi*.94))/(1-Math.cos(pi*.94));const p=helmPoint(a,y),x=Math.abs(p[0]);
        // Sunk behind the faceplate, so that its edge reads as a step.
        const k=p[2]>.02?1-smooth(plateW(-y)-.004,plateW(-y)+.004,x):0;return [p[0],p[1],p[2]-.004*k*smooth(-.17,-.15,y)];});
      const U=g.attributes.uv,P=g.attributes.position;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*.5,(P.getY(i)+.175)/.35*.5);
      return g;
    }),shell);
    mesh(head,shared('helm/plate'+K1,()=>{
      const xs=[[0,.1,.2,.28,.36,.45,.55,.65,.75,.83,.9,.96,1],[0,.2,.4,.6,.8,.92,1],[0,.45,.85,1]][LOD],ys=[[.112,.104,.09,.07,.05,.036,.0285,.0235,.0195,.016,.0125,.009,.0055,.002,-.0015,-.005,-.009,-.015,-.024,-.036,-.05,-.064,-.078,-.088,-.0935,-.0965,-.0995,-.105,-.114,-.128,-.142,-.15],[.112,.09,.055,.03,.018,.01,.002,-.007,-.02,-.045,-.07,-.09,-.0965,-.104,-.13,-.15],[.112,.06,.02,.006,-.01,-.05,-.095,-.15]][LOD];
      const cols=[-1.001,...xs.slice(1).reverse().map(x=>-x),...xs,1.001],rows=[ys[0]+.001,...ys,ys[ys.length-1]-.001],pos=[],uv=[],idx=[],n=cols.length;
      rows.forEach((y,j)=>cols.forEach((e,i)=>{const rim=!j||j===rows.length-1||!i||i===n-1,x=Math.max(-1,Math.min(1,e))*plateW(-y);pos.push(x,y,plateZ(x,y)-(rim?.012:0));uv.push(.75+x*2.1,(y+.175)/.35*.5);}));
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d);}
      return weld(sheetGeo(pos,uv,null,idx));
    }),yellow);
    // The red peak over the brow.
    mesh(head,shared('helm/peak'+K1,()=>{const xs=[-1.001,-1,-.6,-.2,.2,.6,1,1.001],ys=LOD?[.0585,.058,.1,.14]:[.0585,.058,.068,.082,.098,.115,.132,.146],w=bent([[.058,.031],[.09,.053],[.12,.06],[.15,.05]]),pos=[],uv=[],idx=[],n=xs.length;
      ys.slice().reverse().forEach((y,j)=>xs.forEach((e,i)=>{const rim=!i||i===n-1||j===ys.length-1,x=Math.max(-1,Math.min(1,e))*w(y);pos.push(x,y,(y>.117?helmZ(x,y)+.0045:plateZ(x,y))+(rim?-.006:.0045));uv.push(.02+x*.2,.03+y*.1);}));
      for(let j=0;j<ys.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d);}
      return weld(sheetGeo(pos,uv,null,idx));}),shell);
    // The light in the slits lies on their floor, inside the edge.
    if(!materials.has('slit'))materials.set('slit',K.emis('#d8f4ff',1.55));
    const eyes=mesh(head,shared('helm/eyes'+K1,()=>merge(sides.map(s=>{const n=LOD?4:10,g=grid(n,1,(u,v)=>{const ax=.0225+.065*(s>0?u:1-u),h=slitHalf(ax)*.84,y=slitMid(ax)+h*(1-2*v);return [s*ax,y,plateZ(ax,y)+.0016];});return [g];}))),materials.get('slit'));eyes.castShadow=false;
    for(const s of sides){
      // The round housing at the temple, with its hub.
      mesh(head,shared('helm/ear'+K1,()=>{const q=[[0,.009],[.011,.009],[.013,.006],[.022,.006],[.024,.0105],[.032,.009],[.036,.0],[.037,-.02]].map(v=>new T.Vector2(v[0],v[1])).reverse();return new T.LatheGeometry(q,LOD?10:22);}),shell,s*.1225,-.004,-.012).rotation.z=-s*pi/2;
      ball(head,dark,s*.129,-.004,-.012,.004,.0105,.0105,8);
    }
    mesh(head,shared('helm/jaw'+K1,()=>grid(LOD?14:28,2,(u,v)=>{const a=u*2*pi,p=helmPoint(a,-.17),k=1.01-.14*v;return [p[0]*k,-.168-.05*v,p[2]*k-.014*v];})),dark);
  }
  // ---- the Mark L's helmet: a round shell, and plates of their own laid over it by angle from the front and height.
  const H50=[[.168,0,-.02,-.02],[.164,.046,.03,-.075],[.15,.086,.076,-.116],[.124,.112,.109,-.142],[.084,.1245,.128,-.156],[.034,.1285,.1355,-.159],[-.014,.1275,.138,-.153],[-.055,.122,.139,-.138],[-.095,.111,.1385,-.116],[-.13,.097,.134,-.096],[-.155,.082,.125,-.084],[-.172,.066,.11,-.074]];
  const h50=[1,2,3].map(i=>spline(H50.map(k=>[-k[0],k[i]])));
  function shell50(a,y){const w=Math.max(0,h50[0](-y)),f=h50[1](-y),b=h50[2](-y),c=(f+b)/2,s=Math.sin(a),k=Math.cos(a),e=k>0?2/2.35:2/2.08;return [w*spow(s,e),y,c+(k>0?f-c:c-b)*spow(k,e)];}
  function on50(a,y,off){
    const p=shell50(a,y),q=shell50(a+.02,y),r=shell50(a-.02,y),t=shell50(a,Math.min(.166,y+.004)),d=shell50(a,y-.004),u=[q[0]-r[0],0,q[2]-r[2]],v=[t[0]-d[0],t[1]-d[1],t[2]-d[2]],n=vnorm([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]),k=n[0]*p[0]+n[2]*(p[2]+.01)<0?-1:1;
    return p.map((c,i)=>c+n[i]*k*off);
  }
  // A plate: fn(u, v) gives [angle, height, how proud]; its rim folds in, so that its edge is a step.
  function plate50(nu,nv,fn,deep=.009){
    const N=nu+2,M=nv+2;
    return grid(N,M,(u,v)=>{const i=Math.round(u*N),j=Math.round(v*M),rim=!i||!j||i===N||j===M,[a,y,o]=fn(clamp01((i-1)/nu),clamp01((j-1)/nv));return on50(a,y,o-(rim?deep:0));});
  }
  function helmet50(head,red,yellow,dark,steel){
    const Q=[[20,10],[10,6],[6,3]][LOD],brow=k=>.0062+.0165*Math.abs(k),mouth=bent([[0,-.099],[.27,-.099],[.4,-.108],[.55,-.104]]),face=.0045,front=.0095;
    mesh(head,shared('h50/shell'+LOD,()=>grid([40,20,12][LOD],[22,11,6][LOD],(u,v)=>shell50((u-.5)*2*pi,.168-.34*(1-Math.cos(v*pi*.94))/(1-Math.cos(pi*.94))))),red);
    mesh(head,shared('h50/gold'+LOD,()=>{
      const list=[];
      // The forehead: a deep V at the top between two horns, its lower corners cut back to the eyes.
      const top=bent([[0,.081],[.08,.082],[.16,.087],[.62,.129],[.7,.134],[.93,.132],[1,.123]]),wide=bent([[0,.8],[.12,.88],[.55,.9],[.74,.87],[1,.76]]);
      list.push([plate50(LOD?Q[0]:26,Q[1],(u,v)=>{const k=2*u-1,y=top(Math.abs(k))*(1-v)+brow(k)*v;return [k*wide(v),y,front+.0015*smooth(.85,1,v)];})]);
      // The face below it, one sheet: wings that run up past the eyes to the ears, cheeks in to a flat mouth, a broad ridge down the middle.
      const rise=bent([[0,.015],[.8,.016],[.93,.033],[1.08,.062],[1.19,.084]]),cheek=bent([[-.084,1.2],[-.07,1.2],[-.03,1.16],[.0,1.1],[.012,1.03],[.03,.89],[.05,.74],[.07,.64],[.104,.54]]);
      list.push([plate50(LOD?Q[0]:26,Q[1]+4,(u,v)=>{const k=2*u-1,m=Math.abs(k),q=.084-.188*v,a=k*cheek(-q),y=rise(m*1.2)*(1-v)+mouth(m*.54)*v;return [a,y,face+.0035*(1-smooth(.12,.42,Math.abs(a)))*(1-smooth(-.08,.0,y))-.0025*gauss(Math.abs(a)-.55,.16)*gauss(y+.055,.03)];})]);
      // The chin piece, with a prong at each side.
      const low=bent([[0,-.12],[.4,-.12],[.5,-.123],[1,-.148]]);
      list.push([plate50(LOD?8:16,LOD?1:3,(u,v)=>{const k=2*u-1,a=k*(.54+.12*v);return [a,(mouth(Math.abs(k*.54))-.003)*(1-v)+low(Math.abs(k))*v,face+.0035*(1-smooth(.12,.42,Math.abs(a)))+.001];})]);
      return merge(list);
    }),yellow);
    // The vents behind the cheeks. Each has a floor (rows of [height, from, to]), a raised red edge at its back, and
    // metal inside (runs of [angle, height] with their half width).
    const vents=[
      {floor:[[.071,1.2,1.25],[.062,1.19,1.32],[.03,1.16,1.31],[.004,1.11,1.23],[-.012,1.05,1.11]],back:[[1.225,.073],[1.33,.063],[1.32,.03],[1.24,.002],[1.1,-.014]],bars:[[[1.245,.06],[1.225,.03],[1.17,.002],.014],[[1.29,.055],[1.275,.03],[1.23,.01],.009]]},
      {floor:[[-.047,.78,.84],[-.058,.72,.97],[-.085,.62,.94],[-.1,.57,.87],[-.106,.57,.8],[-.127,.63,.7]],back:[[.82,-.045],[.985,-.057],[.95,-.085],[.87,-.1],[.79,-.107],[.68,-.129]],bars:[[[.76,-.06],[.685,-.088],[.655,-.118],.032],[[.84,-.057],[.775,-.085],[.725,-.108],.014],[[.905,-.06],[.86,-.082],[.81,-.099],.01]]}];
    const along=(P,t)=>{const k=clamp01(t)*(P.length-1),i=Math.min(P.length-2,Math.floor(k)),f=k-i;return [P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f];};
    // The chin itself, a red block between the prongs, and the edges of the vents.
    mesh(head,shared('h50/chin'+LOD,()=>merge([[plate50(LOD?4:10,LOD?2:5,(u,v)=>{const k=2*u-1;return [k*(.23+.28*v),-.1225-.0445*v,.0045+.0045*smooth(.2,.38,v)*(1-.7*smooth(.8,1,v))*(1-.4*k*k)];})],
      ...sides.flatMap(s=>vents.map(({floor,back})=>{const cy=(floor[0][0]+floor[floor.length-1][0])/2,ca=(floor[1][1]+floor[2][2])/2-.05,n=back.length-1;return [grid(3,n,(u,v)=>{
        const [a,y]=back[Math.round(v*n)],c=Math.round((s>0?u:1-u)*3),da=(a-ca)*.11,dy=(y-cy)*.45,l=Math.hypot(da,dy)||1,d=[-.0012,0,.0045,.014][c],o=[.0008,.0048,.0044,-.0012][c];return on50(s*(a+da/l*d/.11),y+dy/l*d,o);})];}))])),red);
    // What lies deep: the mouth line, the sockets, the slots in the horns, the vents behind the cheeks.
    const eye=(s,g,o)=>grid(LOD?4:10,1,(u,v)=>{const a=.2-g*4+(.52+g*9)*(s>0?u:1-u),hi=brow(a/.76)+.001,lo=bent([[.2,.0055],[.6,.0068],[.67,.0085],[.72,.0165]])(a)-g;return on50(s*a,hi*(1-v)+Math.min(hi,lo)*v,o);});
    mesh(head,shared('h50/deep'+LOD,()=>{
      const list=sides.map(s=>[eye(s,.0022,face+.0008)]);
      list.push([grid(LOD?8:18,1,(u,v)=>{const a=(2*u-1)*.54;return on50(a,mouth(Math.abs(a))+.003-.009*v,.0035);})]);
      for(const s of sides){
        const slab=(P,o)=>[grid(2,P.length-1,(u,v)=>{const [y,a,b]=P[Math.round(v*(P.length-1))],w=s>0?u:1-u;return on50(s*(a+(b-a)*w),y,o);})];
        for(const q of vents)list.push(slab(q.floor,.0008));
        if(!LOD)list.push(slab([[.1285,.62,.74],[.1255,.62,.74]],front+.0012));
      }
      // Under the jaw.
      list.push([grid(LOD?12:24,2,(u,v)=>{const p=shell50(u*2*pi,-.17),k=.99-.3*v;return [p[0]*k,-.169+.012*v,p[2]*k];})]);
      return merge(list);
    }),dark);
    if(LOD<2)mesh(head,shared('h50/steel'+LOD,()=>merge(sides.flatMap(s=>vents.flatMap(q=>q.bars.map(b=>[grid(LOD?2:4,LOD?3:7,(u,v)=>{const w=s>0?u:1-u,[a,y]=along(b.slice(0,3),v);return on50(s*(a+(2*w-1)*b[3]*Math.sin(pi*(.12+.8*v))),y,.0008+.0042*Math.sin(pi*u));})]))))),steel);
    if(!materials.has('slit'))materials.set('slit',K.emis('#d8f4ff',1.55));
    mesh(head,shared('h50/eyes'+LOD,()=>merge(sides.map(s=>[eye(s,0,face+.0018)]))),materials.get('slit')).castShadow=false;
    // Fine seams over the crown and round the back of the jaw.
    if(LOD<2)mesh(head,shared('h50/seams'+LOD,()=>merge(sides.flatMap(s=>[[[.98,.128],[1.5,.118],[2.2,.106],[2.8,.09],[pi,.086]],[[1.33,.03],[1.7,.016],[2.3,-.03],[2.8,-.05],[pi,-.054]],[[.95,-.075],[1.3,-.07],[1.75,-.04],[2.0,-.005]]].map(P=>{const f=spline(P),a0=P[0][0],a1=P[P.length-1][0];return [grid(LOD?6:16,1,(u,v)=>{const a=a0+(a1-a0)*(s>0?u:1-u);return on50(s*a,f(a)+.0011-.0022*v,.0007);})];})))),dark);
  }
  // ---- the panel sheet of an armour: fine gaps between plates, for the laid body (upper half) and the helmet (lower).
  function panels(){
    return shared('panels',()=>{
      const N=LITE?512:1024,S=N/1024,R=rng(77),C1=cv(N,N,()=>{}),H1=cv(N,N,()=>{}),g=C1.getContext('2d'),h=H1.getContext('2d');
      g.fillStyle='#e9e9e9';g.fillRect(0,0,N,N);h.fillStyle='#808080';h.fillRect(0,0,N,N);
      for(let i=0;i<260;i++){const q=(20+R()*70)*S,x=R()*N,y=R()*N,k=g.createRadialGradient(x,y,0,x,y,q),v=R()<.5?'255,255,255':'190,186,190';k.addColorStop(0,`rgba(${v},.1)`);k.addColorStop(1,`rgba(${v},0)`);g.fillStyle=k;g.fillRect(x-q,y-q,2*q,2*q);}
      for(let i=0;i<240;i++){g.strokeStyle=`rgba(255,255,255,${.05+R()*.12})`;g.lineWidth=.7*S;const x=R()*N,y=R()*N,a=R()*7,l=(4+R()*16)*S;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
      const gap=(pts,w=1)=>{
        for(const [c,list] of [[g,[[7,'rgba(60,44,50,.13)'],[3.6,'rgba(50,34,40,.28)'],[1.7,'rgba(18,12,16,.8)']]],[h,[[7.5,'rgba(150,150,150,.55)'],[3.6,'rgba(70,70,70,.9)'],[1.8,'#1c1c1c']]]])for(const [q,style] of list){c.strokeStyle=style;c.lineWidth=q*w*S;c.lineJoin='round';c.lineCap='butt';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();}
      };
      const bolt=(x,y)=>{for(const [c,a,b] of [[g,'rgba(20,14,18,.6)','rgba(235,235,235,.9)'],[h,'#3a3a3a','#b0b0b0']]){c.fillStyle=a;c.beginPath();c.arc(x,y,3.6*S,0,7);c.fill();c.fillStyle=b;c.beginPath();c.arc(x,y,2*S,0,7);c.fill();}};
      // Torso: an angle from the front, and a height.
      const t=(a,y)=>[(.75+.25*a/pi)*N,(.66-y)/.8*N/2],both=fn=>{fn(1);fn(-1);};
      const ring=(a,y,q)=>Array.from({length:33},(_,i)=>{const k=i/32*2*pi;return t(a+Math.sin(k)*q/.19,y+Math.cos(k)*q);});
      gap(ring(0,.45,.088));
      gap([-1.45,-1,-.55,-.2,0,.2,.55,1,1.45].map(a=>t(a,.325+.05*Math.min(1,Math.abs(a)))),1.3);
      both(s=>{
        gap([t(s*.52,.47),t(s*.95,.5),t(s*1.5,.485)]);gap([t(s*.36,.53),t(s*.55,.585),t(s*.6,.63)]);gap([t(s*.36,.375),t(s*.62,.4),t(s*.95,.5)]);
        gap([t(s*.42,.325),t(s*.36,.2),t(s*.4,.08)]);gap([t(s*.38,.245),t(s*.8,.285),t(s*1.3,.33)]);gap([t(s*.38,.165),t(s*.85,.19),t(s*1.57,.21)]);
        gap([t(s*1.57,.41),t(s*1.5,.24),t(s*1.57,.05)]);gap([t(s*1.57,.36),t(s*2.2,.33),t(s*2.75,.3),t(s*2.9,.25),t(s*pi,.25)],1.2);
        gap([t(s*2.72,.6),t(s*2.8,.42),t(s*2.72,.3)]);gap([t(s*1.7,.46),t(s*2.2,.52),t(s*2.76,.5)]);gap([t(s*2.72,.2),t(s*2.2,.18),t(s*1.57,.14)]);
        bolt(...t(s*.8,.54));bolt(...t(s*1.2,.44));bolt(...t(s*2.4,.44));bolt(...t(s*2.4,.56));
      });
      for(const y of [.285,.24,.195,.15])gap([t(-.39,y),t(-.14,y-.012),t(.14,y-.012),t(.39,y)]);
      for(const y of [.52,.455,.39,.325])gap([t(pi-.38,y),t(pi-.02,y-.012)]),gap([t(-pi+.02,y-.012),t(-pi+.38,y)]);
      // Arms and legs: an angle from the front, and how far down the limb (0 to 2).
      for(const x0 of [0,.25]){
        const leg=x0>0,q=(a,v)=>[(x0+.004+.242*(.5+a/(2*pi)))*N,(.01+.98*v/2.12)*N/2],hoop=(v,dip=0,w=1)=>gap(Array.from({length:25},(_,i)=>{const a=(i/12-1)*pi;return q(a,v+dip*Math.cos(a));}),w);
        for(const [v,d] of leg?[[.17,-.03],[.8,.03],[1.13,-.04],[1.66,.04],[1.9,.03]]:[[.24,0],[.82,.03],[1.1,-.03],[1.5,.05],[1.9,0]])hoop(v,d);
        both(s=>{gap([q(s*1.5,.24),q(s*1.62,.8)]);gap([q(s*.7,1.12),q(s*.5,1.5),q(s*.62,1.9)]);gap([q(s*2.2,1.12),q(s*2.4,1.6)]);gap([q(s*.55,.34),q(s*.5,.66),q(s*1.55,.7)]);bolt(...q(s*1.05,1.24));bolt(...q(s*1.05,1.78));bolt(...q(s*1.05,.42));});
        gap([q(-.36,1.24),q(-.3,1.44),q(.3,1.44),q(.36,1.24),q(-.36,1.24)]);
      }
      // Helmet shell (left): an angle, and a height; the seam over the crown, the back plate, the jaw.
      const e=(a,y)=>[(.25+.25*a/pi)*N,N-(y+.175)/.35*N/2];
      both(s=>{gap([e(s*.62,.15),e(s*.95,.1),e(s*1.18,.045)]);gap([e(s*1.1,-.05),e(s*1.35,-.1),e(s*2.1,-.11),e(s*pi,-.1)]);gap([e(s*1.95,.04),e(s*2.3,-.02),e(s*2.45,-.1)]);gap([e(s*1.95,.04),e(s*2.4,.075),e(s*pi,.08)]);gap([e(s*.8,-.085),e(s*1.1,-.05)]);});
      gap(Array.from({length:25},(_,i)=>e((i/12-1)*pi,.14)),.8);
      // Faceplate (right): x and y as they are.
      const f=(x,y)=>[(.75+x*2.1)*N,N-(y+.175)/.35*N/2];
      both(s=>{gap([f(s*.05,-.0965),f(s*.043,-.06),f(s*.03,-.034),f(s*.016,-.012)]);gap([f(s*.05,-.0965),f(s*.064,-.09)]);});
      both(s=>gap(Array.from({length:29},(_,i)=>{const k=i/28*2*pi,ax=.055+.034*Math.cos(k);return f(s*ax,slitMid(ax)+(slitHalf(ax)+.0012)*Math.sign(Math.sin(k)||1));}),1.7));
      gap([f(-.05,-.0965),f(.05,-.0965)],1.5);gap([f(-.03,-.1185),f(.03,-.1185)],.7);
      const map=tex(C1),nor=normalFrom(H1,LITE?1.2:2,false);for(const m of [map,nor])m.anisotropy=8;return {map,nor};
    });
  }
  // The nanotech suit (Mark L): one skin with no plates to speak of. Its gold, its grey seams and the few cuts in it
  // flow with the body, so they are painted on it: the torso right of the middle, a sleeve and a leg to the left.
  function nanoSkin(){
    if(materials.has('nanoskin'))return materials.get('nanoskin');
    const N=LITE?512:1024,W=2*N,H=N,S=N/1024,C1=cv(W,H,()=>{}),H1=cv(W,H,()=>{}),g=C1.getContext('2d'),h=H1.getContext('2d'),R=rng(50),both=fn=>{fn(1);fn(-1);};
    g.fillStyle='#7c0c1b';g.fillRect(0,0,W,H);h.fillStyle='#808080';h.fillRect(0,0,W,H);
    for(let i=0;i<300;i++){const q=(30+R()*90)*S,x=R()*W,y=R()*H,k=g.createRadialGradient(x,y,0,x,y,q),v=R()<.5?'150,18,34':'84,5,17';k.addColorStop(0,`rgba(${v},.16)`);k.addColorStop(1,`rgba(${v},0)`);g.fillStyle=k;g.fillRect(x-q,y-q,2*q,2*q);}
    // A flowing line through the points; closed, the outline of a panel.
    const flow=(c,P,closed)=>{const n=P.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];c.beginPath();
      if(closed){c.moveTo(...m(P[n-1],P[0]));for(let i=0;i<n;i++)c.quadraticCurveTo(...P[i],...m(P[i],P[(i+1)%n]));c.closePath();}
      else{c.moveTo(...P[0]);for(let i=1;i<n-1;i++)c.quadraticCurveTo(...P[i],...(i===n-2?P[n-1]:m(P[i],P[i+1])));if(n===2)c.lineTo(...P[1]);}};
    const line=(c,P,closed,list)=>{c.lineJoin=c.lineCap='round';for(const [w,style] of list){c.strokeStyle=style;c.lineWidth=w*S;flow(c,P,closed);c.stroke();}};
    const cut=(P,w=1)=>{line(g,P,0,[[6*w,'rgba(40,2,10,.22)'],[2.6*w,'rgba(18,4,8,.9)']]);line(h,P,0,[[8*w,'rgba(150,150,150,.5)'],[4*w,'#4a4a4a'],[2*w,'#1e1e1e']]);};
    const seam=(P,w=9)=>{line(g,P,0,[[w+5,'rgba(16,4,8,.9)'],[w,'#565b63'],[w*.45,'#80868f']]);line(h,P,0,[[w+8,'#a0a0a0'],[w+4,'#303030'],[w*.6,'#666']]);};
    // Straight runs with their corners barely eased: the outline of a gold or steel plate.
    const chip=(c,P,q=3.5)=>{const n=P.length;c.beginPath();for(let i=0;i<=n;i++){const a=P[i%n],b=P[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i)c.moveTo(...m);else c.arcTo(...a,...m,q*S);}c.closePath();};
    // The same outline drawn in by d.
    const inset=(P,d)=>{const n=P.length,area=P.reduce((q,v,i)=>{const w=P[(i+1)%n];return q+v[0]*w[1]-w[0]*v[1];},0),k=(area>0?1:-1)*d*S;
      return P.map((v,i)=>{const u=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l];},a=u(P[(i+n-1)%n],v),b=u(v,P[(i+1)%n]),f=1/Math.max(.45,1+a[0]*b[0]+a[1]*b[1]);return [v[0]+(a[0]+b[0])*f*k,v[1]+(a[1]+b[1])*f*k];});};
    // Gold: a bright rim round a darker field that lies a little deeper. F: the field's own outline, or how far in it starts.
    const gild=(P,F)=>{
      for(const [c,fill,edge] of [[g,'#b9914c','rgba(16,4,8,.95)'],[h,'#ababab','#242424']]){c.lineJoin='round';chip(c,P);c.strokeStyle=edge;c.lineWidth=8*S;c.stroke();c.fillStyle=fill;c.fill();}
      if(!F)return;
      const Q=Array.isArray(F)?F:inset(P,F);
      for(const [c,fill,edge] of [[g,'#94703a','rgba(48,28,8,.9)'],[h,'#8c8c8c','#454545']]){chip(c,Q,2.5);c.strokeStyle=edge;c.lineWidth=3*S;c.stroke();c.fillStyle=fill;c.fill();}
    };
    // A pair of fine lines with a ridge of gold between them, and the six-sided housing of a light that they run into.
    const wire=P=>{for(const [c,a,b] of [[g,'rgba(40,22,6,.92)','#c39c58'],[h,'#404040','#b0b0b0']]){c.lineJoin=c.lineCap='round';for(const [w,style] of [[8,a],[3.4,b]]){c.strokeStyle=style;c.lineWidth=w*S;c.beginPath();P.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.stroke();}}};
    const hexagon=[[0,1],[.9,.5],[.9,-.5],[0,-1],[-.9,-.5],[-.9,.5]];
    const house=at=>{for(const [k,a,b] of [[1.75,'rgba(40,22,6,.92)','#404040'],[1.55,'#c39c58','#b4b4b4'],[1.2,'rgba(24,14,8,.95)','#303030']])for(const [c,fill] of [[g,a],[h,b]]){const Q=hexagon.map(([x,y])=>at(x*k,y*(1+(k-1)*.62)));chip(c,Q,1);c.fillStyle=fill;c.fill();}};
    const steel=P=>{for(const [c,fill,edge] of [[g,'#6a7079','rgba(16,4,8,.95)'],[h,'#707070','#262626']]){c.lineJoin='round';chip(c,P,7);c.strokeStyle=edge;c.lineWidth=8*S;c.stroke();c.fillStyle=fill;c.fill();}};
    // Torso: an angle from the front, and a height.
    const t=(a,y)=>[(.75+.25*a/pi)*W,(.66-y)/.8*H],T_=(s,P)=>P.map(([a,y])=>t(s*a,y)),arch=(a,y,dip,up)=>Array.from({length:9},(_,i)=>{const u=i/4-1;return t(a*u,y-dip*(1-u*u)+up*u*u*u*u);});
    // Under the breast, down the middle, and the plate over the belly.
    seam(arch(.5,.337,.004,.006),5);
    for(const [y,a] of [[.292,.44],[.252,.42],[.212,.4]])seam(arch(a,y,.018,.012),7);
    seam(arch(.42,.158,.026,.02),7);
    both(s=>{
      const q=P=>T_(s,P),lamp=(a,y,rx,ry,tilt)=>house((x,z)=>{const X=x*rx,Z=z*ry,C=Math.cos(tilt),D=Math.sin(tilt);return t(s*(a+(X*C-Z*D)/.17),y+X*D+Z*C);});
      cut(q([[1.12,.41],[1.3,.45],[1.42,.5],[1.5,.56]]),1.3);
      cut(q([[1.0,.535],[1.2,.49],[1.32,.44]]),.8);
      // Fingers of plate round the ribs, and the long seams that sweep up behind them.
      for(let i=0;i<4;i++)cut(q([[.86+i*.13,.372+i*.012],[.92+i*.13,.335+i*.012],[1.12+i*.13,.312+i*.018],[1.3+i*.12,.33+i*.02]]),1);
      seam(q([[.44,.29],[.6,.262],[.95,.262],[1.35,.31],[1.62,.37]]),7);seam(q([[.42,.25],[.6,.222],[.95,.22],[1.4,.262],[1.75,.33]]),5);
      cut(q([[.4,.21],[.62,.185],[1.0,.2],[1.4,.225],[1.75,.27]]));
      // Under the breast, a steel edge on its inner side; then the long blade from the ribs to the hip, and one below the arm.
      steel(q([[.43,.34],[.55,.388],[.62,.388],[.5,.337],[.58,.314],[.53,.312],[.43,.331]]));
      gild(q([[.48,.337],[.6,.383],[1.16,.404],[1.23,.391],[1.05,.376],[.94,.355],[.9,.331],[.79,.316],[.58,.32]]),q([[.55,.338],[.64,.372],[.98,.384],[.88,.355],[.845,.336],[.77,.326],[.61,.328]]));
      wire(q([[.7,.352],[.8,.374],[1.12,.394]]));lamp(.665,.343,.0085,.0125,-.35);
      gild(q([[1.18,.294],[.92,.225],[.7,.192],[.54,.156],[.61,.125],[.565,.068],[.6,.064],[.7,.117],[.89,.138],[.97,.158],[.89,.186],[1.03,.226],[1.29,.294]]),q([[.72,.183],[.6,.155],[.66,.13],[.86,.145],[.91,.159],[.84,.181]]));
      wire(q([[.7,.172],[.68,.184],[.82,.206],[.96,.238]]));wire(q([[.75,.148],[.8,.137]]));lamp(.725,.16,.0085,.0125,.25);
      gild(q([[1.36,.302],[1.64,.302],[1.9,.33],[1.88,.364],[1.62,.326],[1.38,.322]]));
      // Hips: the plate at the front runs down between the legs.
      cut(q([[.6,.02],[.52,-.03],[.36,-.075],[.2,-.12]]),1.3);cut(q([[.74,.09],[1.1,.09],[1.57,.115],[2.1,.1]]),1.2);cut(q([[.78,.05],[1.15,.045],[1.6,.06]]),.8);
      // The back: shoulder blades, a spine of short plates, the small of the back.
      gild(q([[2.3,.515],[2.42,.548],[2.66,.552],[2.77,.515],[2.75,.455],[2.65,.345],[2.57,.345],[2.47,.42],[2.32,.468]]),7);wire(q([[2.58,.48],[2.61,.43],[2.61,.37]]));wire(q([[2.58,.51],[2.55,.54]]));lamp(2.58,.495,.008,.013,0);
      seam(q([[2.86,.6],[2.88,.5],[2.8,.4],[2.72,.3],[2.82,.2]]),7);seam(q([[2.62,.35],[2.3,.33],[1.95,.36],[1.7,.42]]),6);
      cut(q([[2.72,.3],[2.35,.27],[1.95,.28],[1.65,.3]]));cut(q([[1.75,.56],[2.1,.58],[2.6,.59]]),.8);
      gild(q([[2.62,.205],[2.43,.236],[2.12,.246],[1.86,.302],[1.79,.288],[2.04,.206],[2.28,.166],[2.42,.088],[2.52,.082],[2.5,.15]]),q([[2.53,.202],[2.4,.222],[2.14,.232],[2.1,.214],[2.32,.177],[2.43,.12],[2.44,.16]]));
      cut(q([[2.5,.06],[2.65,-.02],[2.9,-.08]]),1.2);
    });
    for(const y of [.56,.5,.44,.38,.32,.26,.2])cut(Array.from({length:5},(_,i)=>{const u=i/2-1;return [t(pi,0)[0]-Math.abs(u)*.24*.25*W/pi,t(0,y+.012*Math.abs(u))[1]];}).slice(0,3)),cut([[W/2+.24*.25*W/pi,t(0,y+.012)[1]],[W/2,t(0,y)[1]]]);
    // Sleeve and leg: an angle from the front (outwards is above 0), and how far down the limb (0 to 2).
    const limb=x0=>(P)=>P.map(([a,v])=>[(x0+.004+.242*(.5+a/(2*pi)))*W,(.01+.98*v/2.12)*H]),A=limb(0),L=limb(.25);
    const hoop=(q,v,dip,tilt=0)=>q(Array.from({length:25},(_,i)=>{const a=(i/12-1)*pi;return [a,v+dip*Math.cos(a)+tilt*Math.sin(a)];}));
    const edge=(v,k,n=24)=>Array.from({length:n+1},(_,i)=>{const a=(i/(n/2)-1)*pi;return [a,v+k*dipTo(Math.cos(a-1.4))];});
    for(const [v,k] of [[.128,.128],[.185,.145],[.212,.16],[.236,.175]])cut(A(edge(v,k)),v>.23?1.2:.8);
    {const e=edge(.24,.185),f=edge(.33,.2).reverse();steel(A([e[0],...e,e[24],f[0],...f,f[24]]));}
    const light=(q,a,v,ra,rv)=>house((x,y)=>q([[a+x*ra,v-y*rv]])[0]);
    gild(A([[1.12,.43],[1.5,.43],[1.44,.58],[1.46,.74],[1.34,.8],[.88,.79],[.74,.64],[.98,.55]]),A([[1.18,.5],[1.36,.5],[1.34,.6],[1.34,.72],[1.26,.77],[.96,.76],[.86,.65],[1.08,.57]]));
    wire(A([[1.12,.62],[1.24,.52],[1.26,.46]]));wire(A([[1.12,.72],[1.14,.78]]));light(A,1.12,.67,.125,.055);
    gild(A([[.92,.81],[1.32,.82],[1.42,.96],[1.04,.97]]));
    cut(A([[-.4,.42],[-.3,.62],[.1,.82],[.5,.93]]));cut(A([[1.5,.45],[1.7,.66],[1.4,.85],[.9,.95]]));cut(A([[-2.2,.42],[-1.9,.7],[-1.2,.9]]),.8);
    for(const [v,k] of [[.95,.05],[1.03,.06],[1.11,.07]])seam(hoop(A,v,k,-.03),v>1?4:6);
    gild(A([[.5,1.17],[.84,1.07],[1.56,1.1],[1.64,1.24],[1.06,1.45],[.95,1.64],[.94,1.97],[.72,1.97],[.7,1.62],[.56,1.4]]),A([[.62,1.2],[.9,1.11],[1.46,1.14],[1.5,1.22],[.94,1.42],[.82,1.6],[.8,1.66],[.67,1.38]]));seam(A([[1.76,1.27],[1.2,1.48],[1.08,1.66],[1.07,1.95]]),4);
    gild(A([[-1.05,1.12],[-.6,1.13],[-.3,1.3],[-.2,1.5],[-.38,1.72],[-.42,1.97],[-.64,1.97],[-.62,1.7],[-.48,1.5],[-.62,1.34]]));
    seam(A([[.3,1.2],[.5,1.42],[.45,1.7],[.35,1.95]]),6);cut(A([[.0,1.2],[.12,1.5],[.05,1.9]]));seam(A([[1.95,1.3],[1.45,1.56],[1.3,1.95]]),4);cut(A([[-2.4,1.15],[-2.1,1.5],[-1.5,1.9]]));cut(A([[2.6,1.15],[2.4,1.5],[1.9,1.9]]));
    cut(hoop(L,.2,-.05,.05),1.1);
    steel(L([[1.08,.57],[1.28,.545],[1.28,.76],[1.18,.83],[.7,.88],[.2,.95],[.08,.9],[.55,.83],[.84,.77],[.98,.67]]));cut(L([[1.18,.58],[1.12,.7],[1.16,.77]]),.8);
    gild(L([[.88,.15],[1.12,.16],[1.34,.27],[1.36,.36],[1.27,.56],[1.1,.59],[.97,.69],[.64,.49],[.68,.23]]),L([[.92,.18],[1.08,.19],[1.24,.28],[1.26,.36],[1.18,.53],[1.05,.56],[.95,.63],[.74,.475],[.77,.24]]));
    wire(L([[.96,.33],[.94,.43],[1.12,.57]]));wire(L([[.96,.25],[.98,.18]]));light(L,.96,.29,.1,.05);
    gild(L([[1.56,.62],[1.92,.55],[2.08,.62],[2.04,.86],[1.76,.95],[1.46,.86]]),8);gild(L([[2.24,.58],[2.36,.62],[2.24,1.04],[2.12,1.07]]));
    for(const v of [.3,.35,.4])cut(L([[-1.9,v],[-1.2,v+.03],[-.5,v+.02],[.1,v-.05]]),.8);
    cut(L([[.45,.24],[.4,.45],[.6,.66],[.62,.8]]));cut(L([[-1.2,.45],[-.95,.7],[-.4,.86]]),.9);cut(L([[-2.6,.25],[-2.4,.6],[-2.8,.9]]));cut(L([[2.7,.25],[2.5,.6],[2.8,.9]]));
    for(const [v,k,w] of [[1.13,.06,7],[1.19,.07,5],[1.25,.08,8]])seam(L(Array.from({length:13},(_,i)=>{const a=(i/6-1)*2.1;return [a,v+k*(Math.cos(a)-1)-.02*Math.abs(a)];})),w);
    cut(L([[.12,1.36],[.1,1.6],[.06,1.84]]),.9);cut(L([[-1.5,1.2],[-1.3,1.5],[-.9,1.8]]));cut(L([[1.6,1.2],[1.35,1.5],[1.0,1.8]]));cut(L([[-2.7,1.2],[-2.5,1.6],[-2.8,1.95]]));cut(L([[2.7,1.2],[2.5,1.6],[2.8,1.95]]));
    for(const [v,w] of [[1.86,9],[1.93,5]])seam(L(Array.from({length:13},(_,i)=>{const a=(i/6-1)*2.4;return [a,v-.11*Math.pow(Math.abs(a)/2.4,1.4)];})),w);
    const map=tex(C1),nor=normalFrom(H1,LITE?1.2:2,false);for(const m of [map,nor])m.anisotropy=8;
    const m=std('#ffffff',.25,.72,{map,normalMap:nor,normalScale:new T.Vector2(.7,.7),vertexColors:true});m.envMapIntensity=1.2;materials.set('nanoskin',m);return m;
  }
  // The same skin where nothing is painted on it.
  function nanoPlain(color){const key='nano'+color;if(!materials.has(key)){const m=std(color,.25,.72);m.envMapIntensity=1.2;materials.set(key,m);}return materials.get(key);}
  // A metal in the armour's own finish, with the panel sheet on it.
  function armour(m,rough=.27){
    m=material(m);const key='armour'+m.uuid;
    if(!materials.has(key)){const s=panels(),c=std('#ffffff',rough,.72,{map:s.map,normalMap:s.nor,normalScale:new T.Vector2(.6,.6),vertexColors:true});c.color.copy(m.color);c.envMapIntensity=1.15;materials.set(key,c);}
    return materials.get(key);
  }
  // An eye of a mask, lying on the face under it: front(x, y) is that face.
  function lens(head,s,scale,rim,glass,front,narrow=1){
    const outline=[[-.047,.041,.063],[-.0425,.031,.074],[-.034,.0225,.084],[-.02,.016,.0935],[-.007,.012,.099],[.008,.018,.104],[.02,.033,.1075],[.033,.055,.1105],[.047,.08,.1125],[.061,.105,.1135]];
    for(const [m,k,offset] of rim?[[rim,1,.0065],[glass,.76,.0095]]:[[glass,1,.0085]]){
      const rows=outline.map(([y,a,b])=>[y*k*scale+.008,Math.max(.006,(.058+(a-.058)*k*scale)*narrow),(.058+(b-.058)*k*scale)*narrow]);
      // The lens bridges the hollow of the eye instead of sinking into it.
      shellPanel(head,m,rows,(x,y)=>{const q=(front(x+.002,y)-front(x-.002,y))/.004;return front(x,y)+.0045*gauss(x-.05,.03)*gauss(y,.022)+offset*Math.min(3.2,Math.hypot(1,q));},.014,s,10);
    }
  }
  // A strip of stuff lying on a head: pts are [angle from the front, height] on H, w its width, thin at the ends if taper.
  function strip(parent,m,H,pts,w,off=.003,t=.004,taper=0){
    const P=pts.map(([a,y])=>{const p=H(a,y),n=vnorm([p[0],p[1]*.35,p[2]+.03]);return {p:vadd(p,n,off),n};}),c=K.curve(P.map(q=>q.p)),n=lod2(pts.length*3),E=[[1,-.006],[.88,t],[-.88,t],[-1,-.006]];
    return mesh(parent,grid(3,n,(u,v)=>{
      const p=c.getPoint(v).toArray(),d=vnorm(c.getTangent(v).toArray()),i=Math.min(P.length-1,Math.round(v*(P.length-1))),N=vnorm(vadd(P[i].n,d,-vdot(P[i].n,d))),S=vcross(d,N),[e,h]=E[Math.round(u*3)],W=w/2*(1-taper*Math.pow(v,1.5));
      return vadd(vadd(p,S,e*W),N,h);
    }),m);
  }
  const lod2=n=>LOD?Math.max(2,n>>1):n;
  // Goggles: two dark cups, or one shaped visor, that stand off the face on a rim; the strap runs round the head.
  function goggles(head,H,frame,glass,visor){
    // In front of a face that bulges where this one does: the furthest place over the height of the glasses, and never less further in.
    const own=H.P&&H.P.real&&H.P.R,face=own&&Array.from({length:25},(_,i)=>{let z=-1;for(const y of [-.022,-.012,0,.012,.024])z=Math.max(z,H.front(i*.005,y));return z+.006;});if(face)for(let i=23;i>=0;i--)face[i]=Math.max(face[i],face[i+1]);
    const front=x=>{const a=Math.min(1,Math.abs(x)/.114);if(!face)return .13-.075*Math.pow(a,2.5);const i=Math.min(23.99,Math.abs(x)/.005),j=i|0;return face[j]+(face[j+1]-face[j])*(i-j);},shape=(e,grow)=>visor?
      // the visor: from the bridge of the nose to the temple, deeper at the outside
      u=>{const x=.007+.098*u;return [x,.006+.006*u+e*(.0215+grow)*Math.pow(clamp01(u*5+.42),.6)*Math.pow(clamp01((1-u)*3.2+.32),.5)+(e<0?.009*(1-smooth(0,.28,u)):0)];}:
      u=>{const a=pi*(1-u);return [.0505+(.029+grow)*Math.cos(a),.003+e*(.026+grow)*Math.sin(a)];};
    for(const s of sides)for(const [m,grow,z0,rim] of [[frame,.0055,0,.034],[glass,0,.0045,.005]])mesh(head,shared(['goggles',!!visor,s,grow,LOD,face?face.map(v=>v.toFixed(4)):''].join('/'),()=>{
      const n=LOD?6:14,rows=[[1,1],[1,0],[.5,0],[0,0],[-.5,0],[-1,0],[-1,1]],pos=[],uv=[],idx=[],cols=n+3;
      for(const [e,back] of rows)for(let i=-1;i<=n+1;i++){
        const u=Math.max(0,Math.min(1,i/n)),side=back||i<0||i>n,[x,yy]=shape(Math.sign(e)||1,grow)(u),mid=visor?.006+.006*u:.003,y=mid+(yy-mid)*Math.abs(e),out=visor?0:(grow?0:.004*(1-e*e)*Math.sin(pi*u));
        pos.push(s*x,y,front(x)+z0+out-(side?rim:0));uv.push(u,e);
      }
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;s>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c);}
      return weld(sheetGeo(pos,uv,null,idx));
    }),m);
    for(const s of sides)strip(head,frame,H,[[s*1.0,.01],[s*1.4,.014],[s*1.9,.012],[s*2.5,.008],[s*pi,.006]],visor?.024:.014,.004,.003);
    if(!visor)bone(head,frame,[-.024,.008,front(.02)-.004],[.024,.008,front(.02)-.004],.0065);
  }
  function group(g,x,y,z){
    const o=new T.Group();o.position.set(x,y,z);g.add(o);return o;
  }
  // Repeating textile relief. Keep the height field linear even when the dye is sRGB.
  function finish(color,type='knit'){
    const key=type+color;
    if(materials.has(key))return materials.get(key);
    const mail=type==='mail',nano=type==='nano',hide=type==='leather',denim=type==='denim';
    const bump=shared('weave-'+type,()=>tex(cv(128,128,c=>{
      const random=rng(203);
      c.fillStyle='#444';c.fillRect(0,0,128,128);
      c.strokeStyle='#bbb';c.lineWidth=mail?2:1;
      if(denim){
        // Twill: fine diagonal ribs with a little slub.
        c.lineWidth=1.5;for(let i=-128;i<256;i+=5){c.strokeStyle=random()<.2?'#888':'#bbb';c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.stroke();}
      }else if(hide){
        for(let i=0;i<1900;i++){
          c.fillStyle=random()<.5?'#777':'#aaa';c.fillRect(random()*128,random()*128,2,1);
        }
      }else for(let y=0;y<=128;y+=8)for(let x=-8;x<=128;x+=16){
        const u=x+(y%16?8:0);
        c.beginPath();
        if(mail)c.ellipse(u,y,6,4,0,0,pi*2);
        else {c.moveTo(u-8,y-3);c.lineTo(u,y+3);c.lineTo(u+8,y-3);}
        c.stroke();
      }
    }),false));
    bump.repeat.set(mail?4:denim?9:hide?7:20,mail?2:denim?6:hide?4:13);
    const m=std(color,mail?.34:hide?.43:nano?.25:denim?.86:.78,mail?.62:nano?.56:.035,
      {bumpMap:bump,bumpScale:mail?.008:hide?.0014:denim?.0016:.0009});
    materials.set(key,m);return m;
  }
  const hide=finish('#613b2b','leather'),onyx=finish('#15171c','leather');
  // Jeans on casual civilians. Scenes that repaint trousers by colour match this as well as #161922.
  const DENIM='#3d5577';
  // The hide of a giant, painted at the scale of the body: pores, creases that cross, veins under the skin. It is
  // drawn on the same grey as the people's skin sheet, so that the head, the hands and the body match.
  function hideSkin(brute){
    return shared(brute?'blonsky':'banner',()=>{
      const N=LITE?256:512,S=N/512,random=rng(brute?131:125),wrap=(g,x,y,r,fn)=>{for(const a of [-N,0,N])for(const b of [-N,0,N])if(x+a>-r&&x+a<N+r&&y+b>-r&&y+b<N+r){g.save();g.translate(x+a,y+b);fn(g);g.restore();}};
      const C1=cv(N,N,()=>{}),H1=cv(N,N,()=>{}),g=C1.getContext('2d'),h=H1.getContext('2d');
      g.fillStyle='rgb(212,212,212)';g.fillRect(0,0,N,N);h.fillStyle='#808080';h.fillRect(0,0,N,N);
      for(let i=0;i<90;i++){const q=(26+random()*60)*S,v=random();wrap(g,random()*N,random()*N,q,c=>{const k=c.createRadialGradient(0,0,0,0,0,q),col=brute?(v<.4?'150,120,104':v<.7?'236,226,190':'150,160,128'):v<.5?'168,176,150':'238,236,206';k.addColorStop(0,`rgba(${col},.09)`);k.addColorStop(1,`rgba(${col},0)`);c.fillStyle=k;c.fillRect(-q,-q,2*q,2*q);});}
      // Creases: short strokes in two crossing directions, a skin seen from arm's length.
      h.lineCap='round';
      for(let i=0;i<(brute?3000:2400);i++){
        const a=(random()<.5?.5:-.6)+(random()-.5)*.7,l=(3+random()*7)*S,x=random()*N,y=random()*N,w=(.8+random()*1.1)*S;
        wrap(h,x,y,l,c=>{c.lineCap='round';c.strokeStyle=`rgba(40,40,40,${.16+random()*.2})`;c.lineWidth=w;c.beginPath();c.moveTo(-Math.cos(a)*l/2,-Math.sin(a)*l/2);c.quadraticCurveTo(random()*3*S,random()*3*S,Math.cos(a)*l/2,Math.sin(a)*l/2);c.stroke();});
      }
      for(let i=0;i<5200;i++){const d=random();h.fillStyle=d<.6?`rgba(56,56,56,${.12+random()*.22})`:`rgba(200,200,200,${.08+random()*.14})`;const q=(.8+random()*1.2)*S;h.fillRect(random()*N,random()*N,q,q);}
      for(let i=0;i<2600;i++){g.fillStyle=random()<.6?`rgba(96,92,70,${.05+random()*.1})`:`rgba(255,252,230,${.05+random()*.07})`;const q=(.8+random()*1.4)*S;g.fillRect(random()*N,random()*N,q,q);}
      // Veins: a few, raised, that fork.
      for(let i=0;i<(brute?7:4);i++){
        let x=0,y=0,a=pi/2+(random()-.5)*1.2;const pts=[[0,0]],ox=random()*N,oy=random()*N;for(let k=0;k<12;k++){a+=(random()-.5)*.75;x+=Math.cos(a)*15*S;y+=Math.sin(a)*15*S;pts.push([x,y]);}
        const draw=(c,w,style)=>{c.lineCap=c.lineJoin='round';c.strokeStyle=style;c.lineWidth=w*S;c.beginPath();pts.forEach((q,k)=>k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();};
        wrap(h,ox,oy,220*S,c=>{for(const [w,al] of [[11,.1],[7,.14],[4,.18]])draw(c,w,`rgba(235,235,235,${al})`);});
        wrap(g,ox,oy,220*S,c=>{draw(c,8,brute?'rgba(130,112,116,.1)':'rgba(110,134,100,.08)');draw(c,4,brute?'rgba(140,122,122,.08)':'rgba(120,140,110,.06)');});
      }
      const map=tex(C1),nor=normalFrom(H1,LITE?1.3:2.4);for(const t of [map,nor]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,2.5);t.anisotropy=8;}
      const m=std(brute?'#5e5d38':'#304a22',.6,0,{map,normalMap:nor,normalScale:new T.Vector2(.34,.34),vertexColors:true});m.defines.NYC_SKIN=1;return m;
    });
  }
  // Bone that grows out of the flesh: a curved horn whose foot flares into the hide and takes its colour. One mesh
  // for all the horns of a part. Each is [foot, direction, length, radius at the foot, how far the tip bends down].
  function horns(parent,key,list,hide,bone='#7d7048'){
    const real=!!folk(),flare=real?.3:.9,deep=real?.42:.12;   // on the closed skin a horn comes from deep in the flesh
    const geo=shared('horns/'+key+LOD,()=>{
      const na=LOD?5:9,nt=LOD?4:9,A=new T.Color(hide),B=new T.Color(bone),c=new T.Color(),R=rng(key.length*71),parts=[];
      for(const [p,d,len,r,bend=.25] of list){
        const Y=vnorm(d),X=vnorm(Math.abs(Y[1])>.9?vcross(Y,[1,0,0]):vcross(Y,[0,1,0])),Z=vcross(X,Y),pos=[],uv=[],col=[],idx=[],ph=R()*6,sag=Y[2]<-.2||Math.abs(Y[0])>.3?-1:1;
        for(let j=0;j<=nt;j++){
          const t=j/nt,q=Math.pow(1-t,1.1)*(1+flare*Math.pow(1-t,6))*r+.0006,o=vadd(vadd(p,Y,(t*(1+deep)-deep)*len),[0,1,0],sag*bend*len*t*t);
          for(let i=0;i<=na;i++){
            const a=i/na*2*pi,w=q*(1+.09*Math.sin(a*3+ph+t*3)*(1-t)),k=smooth(.1,.45,t+.05*Math.sin(a*4+ph)),g=(1-.35*Math.pow(1-t,5))*(.86+.14*Math.sin(a*7+ph));
            const v=vadd(vadd(o,X,Math.cos(a)*w),Z,Math.sin(a)*w);pos.push(...v);uv.push(i/na,t);
            c.copy(A).lerp(B,k);col.push(c.r*g,c.g*g,c.b*g);
          }
        }
        for(let j=0;j<nt;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+1,e=a+na+1,f=e+1;idx.push(a,e,b,b,e,f);}
        const g=weld(sheetGeo(pos,uv,col,idx));parts.push([g]);
      }
      return merge(parts);
    });
    if(!materials.has('horn')){const m=std('#ffffff',.42,0,{vertexColors:true,side:T.DoubleSide});materials.set('horn',m);}
    return mesh(parent,geo,materials.get('horn'));
  }
  function webbing(color,silver,metal){
    const key='web'+color+silver+metal;
    if(materials.has(key))return materials.get(key);
    const draw=(c,height)=>{
      c.fillStyle=height?'#111':color;c.fillRect(0,0,512,512);
      c.strokeStyle=height?'#fff':silver?'#c1bcc1':'#100e15';c.lineWidth=silver?4:3.6;
      for(let i=0;i<512;i+=64){
        c.beginPath();c.moveTo(i,0);c.lineTo(i,512);
        for(let j=-64;j<=512;j+=64){c.moveTo(i,j);c.quadraticCurveTo(i+32,j+24,i+64,j);}
        c.stroke();
      }
    };
    const m=std('#fff',metal?.25:.54,metal?.56:silver?.19:.04,{
      map:tex(cv(512,512,c=>draw(c,false))),bumpMap:tex(cv(512,512,c=>draw(c,true)),false),bumpScale:silver?.008:.006});
    materials.set(key,m);return m;
  }
  function star(g,x,y,z,r,m=white){
    const geo=shared('star',()=>{
      const sh=new T.Shape();
      for(let i=0;i<10;i++){
        const a=i*pi/5,d=i%2?.205:.5;
        sh[i?'lineTo':'moveTo'](d*Math.sin(a),d*Math.cos(a));
      }
      return new T.ExtrudeGeometry(sh,{depth:.024,bevelSize:.008,bevelThickness:.009,bevelSegments:1});
    });
    mesh(g,geo,m,x,y,z).scale.setScalar(r);
  }
  // On a laid body a band is laid too, and follows the limb it sits on.
  const slim=new Map();
  function section(g,m,a,b,lo,hi,r,end=r){
    const on=slim.get(g);
    if(on)return on(m,lo,hi,r);
    const at=t=>vec(a).lerp(vec(b),t).toArray();
    return bone(g,m,at(lo),at(hi),r,end);
  }
  // An emblem follows the chest: `on(x, y, off)` is the point of the body there, front or back.
  function spiderBadge(parent,m,y,size,on){
    const q=(dx,dy,o)=>on(dx*size,y+dy*size,o);
    for(const [dy,w,h] of [[-.013,.019,.038],[.025,.014,.015]])mesh(parent,grid(LOD?6:12,LOD?2:4,(u,v)=>{const a=-u*2*pi,k=Math.sin(v*pi/2);return q(w*k*Math.sin(a)*on.side,dy+h*k*Math.cos(a),.0015+.007*Math.cos(v*pi/2)*size-(v===1?.003:0));}),m);
    for(const s of sides)for(let i=0;i<4;i++){
      const sign=i<2?1:-1,k=i===0||i===3?1:.56;
      tube(parent,m,.0062*size,[[0,.012-i*.004],[s*.028,sign*k*.026],[s*.05,sign*k*.044],[s*(.08-.022*k),sign*k*.07],[s*(.09-.024*k),sign*k*.085],[s*.084,sign*k*.104]].map(([a,b])=>q(a,b,.0022)));
    }
  }
  // A five-pointed star with a raised edge, laid on the body the same way.
  function starOn(parent,m,y,R,on,o=.004){
    const V=i=>{const a=i*pi/5,d=i%2?R*.41:R;return [d*Math.sin(a),d*Math.cos(a)];};
    mesh(parent,grid(LOD?10:20,LOD?2:4,(u,v)=>{const i=(1-u)*10,k=Math.min(9,Math.floor(i)),f=i-k,A=V(k),B=V((k+1)%10),n=LOD?2:4,j=Math.round(v*n),t=j===n?1.012:j/(n-1);return on((A[0]+(B[0]-A[0])*f)*t,y+(A[1]+(B[1]-A[1])*f)*t,j===n?-.002:o);}),m);
  }
  // A tube that thins along its length: horns.
  function taper(parent,m,pts,r0,r1,flat=1){
    const c=K.curve(pts),n=LOD?7:18,F=c.computeFrenetFrames(n);
    return mesh(parent,grid(LOD?6:10,n,(u,v)=>{const a=-u*2*pi,i=Math.round(v*n),p=c.getPointAt(v),q=r0+(r1-r0)*Math.pow(v,.8),N=F.normals[i],Q=F.binormals[i],x=Math.cos(a)*q,y=Math.sin(a)*q*flat;return [p.x+N.x*x+Q.x*y,p.y+N.y*x+Q.y*y,p.z+N.z*x+Q.z*y];}),m);
  }
  function spiderWeb(head,trunk,seam,silver,hug,H){
    // Radial seams start at the bridge of the nose. The concentric arcs
    // bow between spokes rather than meeting along the poles of the skull.
    const r=silver?.0027:.0021;
    const point=(a,b)=>{
      const x=.128*Math.sin(b)*Math.cos(a),y=Math.max(-.1645,Math.min(.1635,.166*Math.sin(b)*Math.sin(a))),p=H(Math.atan2(x,.137*Math.cos(b)),y);return vadd(p,vnorm([p[0],p[1],p[2]+.03]),.0042);
    };
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      tube(head,seam,r,Array.from({length:15},(_,i)=>point(a,.046+i*.218)));
    }
    for(let j=1;j<=7;j++){
      const ring=shared('mask'+j+silver,()=>{
        const path=Array.from({length:48},(_,i)=>{
          const a=i*pi/24;
          return point(a,j*pi/8+.029*(Math.cos(12*a)-1));
        });
        return new T.TubeGeometry(K.curve(path,true),48,r,4,true);
      });
      mesh(head,ring,seam);
    }
    // Follow the red centre panel exactly, stopping at its blue/black insets.
    const rows=[[.103,.161,.38],[.166,.159,.414],[.233,.178,.398],[.296,.197,.38],
      [.361,.216,.591],[.42,.235,.81],[.482,.237,1.066],[.534,.237,1.29],
      [.577,.181,1.32],[.608,.138,1.28]];
    for(const side of sides){
      const at=([y,width,a],u,bow=0)=>{
        // Account for the steep taper above the collarbone.
        const radius=width+(y>.537?1.4:0)*bow;
        return hug(radius*Math.sin(a*u),y-bow,side*(radius*.70*Math.cos(a*u)+.002),.0015);
      };
      // Behind, the web stops at the shoulder blades: the back is plain below them.
      const web=side<0?rows.slice(4):rows;
      for(const u of [-.68,0,.68])tube(trunk,seam,r,web.map(row=>at(row,u)));
      for(const row of web){
        const n=row[0]>.36?6:4;
        tube(trunk,seam,r,Array.from({length:n+1},(_,i)=>at(row,2*i/n-1,i%2?.008:0)));
      }
    }
  }
  function spiderLimbs(trunk){
    const limbs=[];
    for(const s of sides)for(const high of [true,false]){
      const socket=group(trunk,s*.097,high?.487:.295,-.146);
      const knee=group(socket,s*(high?.556:.749),high?.638:.184,-.334);
      const tip=group(knee,s*(high?.522:.291),high?-.253:-.705,.279);
      for(const [parent,end,r] of [[socket,knee,.053],[knee,tip,.042]]){
        const to=end.position.toArray();
        bone(parent,gun,[0,0,0],to,r*.81,r*.72);
        section(parent,gold,[0,0,0],to,.12,.89,r,r*.87);
        ball(parent,lacquer,0,0,0,r*1.29,r*1.29,r*1.29);
        ball(parent,light,s*r*1.22,0,0,.009,.021,.021);
      }
      bone(tip,gold,[0,0,0],[s*.068,-.251,.177],.039,.002);
      limbs.push({socket,knee,tip,s});
    }
    return limbs;
  }
  function flightWing(trunk,s){
    // Local Y points along the spine. The raised spars, overlapping flight
    // feathers and dark underside all rotate into flight with the torso.
    const wing=pivot(trunk,[s*.13,.49,-.195]),g=wing.bind;
    const alloy=material('#c6cfd1',.47),carbon=material('#283645',.39);
    const z=x=>-.18-.48*Math.min(1,x/1.07)+.15*Math.max(0,x-1.07);
    function panel(m,pts,offset,depth){
      const blade=plate(g,m,pts.map(([x,y])=>[s*x,y]),depth);
      const p=blade.geometry.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+offset+z(Math.abs(p.getX(i))));
      blade.geometry.computeVertexNormals();
    }
    // Separated outer tips read as individual overlapping metal vanes.
    for(let i=0;i<9;i++){
      const u=i/8,x=1.35-u*.95,y=.86-u*.49;
      const tipX=2.27-.54*u-.87*u*u,tipY=.54-1.44*u+.36*u*u;
      const pts=[[x-.18,y-.12],[x,y],[tipX-.13,tipY+.017],[tipX,tipY],
        [tipX-.13,tipY-.115],[x-.15,y-.282]];
      panel(i%3===2?steel:alloy,pts,.009*i,.039);
      if(i%3!==1)panel(carbon,[[x,y-.069],[tipX-.258,tipY+.05],[tipX-.31,tipY-.008],[x-.034,y-.129]],.009*i-.014,.018);
    }
    panel(carbon,[[.085,.524],[1.084,.965],[1.37,.884],[1.07,.48],[.62,.193],[.15,.179]],-.06,.108);
    panel(steel,[[.49,.43],[1.073,.818],[1.626,.584],[1.103,.187],[.85,.085]],-.105,.061);
    panel(alloy,[[.09,.545],[1.066,1.014],[1.181,.904],[.695,.596],[.132,.455]],-.094,.134);
    panel(alloy,[[1.061,1.012],[1.389,.985],[2.283,.55],[1.318,.783],[1.098,.816]],-.087,.106);
    panel(lacquer,[[.198,.408],[1.015,.777],[.921,.652],[.308,.345]],-.085,.018);
    for(const [x,y,r] of [[.37,.64,.086],[1.083,.905,.106]]){
      ball(g,gun,s*x,y,z(x)-.059,r,r,.071);
      ball(g,steel,s*x,y,z(x)-.104,r*.73,r*.73,.038);
    }
    return wing.joint;
  }
  function monogram(trunk,on){
    // Two overlapping raised D outlines, curved to match the chest shell.
    const oxblood=material('#4d0a11',.12);
    for(const s of sides){
      const x=s*.029-.034,y=.407-s*.014;
      const pt=(dx,dy)=>on(x+dx,y+dy,.004);
      tube(trunk,oxblood,.008,[pt(.005,0),pt(.005,.034),pt(.005,.07),pt(.005,.103)]);
      tube(trunk,oxblood,.009,[pt(-.015,.103),pt(.038,.103),pt(.067,.085),pt(.067,.023),pt(.038,0),pt(-.015,0)]);
    }
  }
  // A scorched silhouette and a fine spray of ash in the same texture.
  function burn(g,R){
    if(!materials.has('burn')){
      const map=tex(cv(512,1024,c=>{
        c.strokeStyle=c.fillStyle='#07070a';c.lineCap='round';c.lineJoin='round';
        c.shadowBlur=22;c.shadowColor='#191820';
        function line(w,...p){c.lineWidth=w;c.beginPath();for(const [x,y] of p)c.lineTo(x,y);c.stroke();}
        line(110,[254,118],[254,143]);line(66,[254,145],[250,240]);
        line(159,[250,274],[249,492]);line(89,[174,258],[328,258]);
        line(61,[169,257],[121,381],[48,452]);line(56,[332,252],[416,198],[455,92]);
        line(79,[210,492],[173,690],[118,926]);line(83,[288,492],[336,691],[357,938]);
        c.shadowBlur=0;
        for(let i=0;i<3100;i++){c.globalAlpha=R()*.58;c.fillRect(256+(R()-R())*258,58+R()*912,1+R()*3,1+R()*4);}
      }));
      materials.set('burn',K.mat.basic({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    }
    const decal=mesh(g,new T.PlaneGeometry(1.04,2.08),materials.get('burn'),0,.009,0);
    decal.rotation.x=-pi/2;decal.castShadow=false;
  }
  function darkness(S,g,R){
    const ink=K.mat.basic({color:'#030306'});
    // A bundle of narrowing ribbons with independent curls and split ends.
    const curls=[];
    for(let j=0;j<27;j++){
      const s=j%2?1:-1, h=.34+R()*1.16,reach=.27+R()*.91, rise=R()*.96-.46;
      const path=K.curve([[s*.09,h,0],[s*.31,h-.09,-.13],[s*reach*.66,h+rise*.4,-.34],
        [s*reach,h+rise,-.22],[s*(reach+.09),h+rise+.11,-.11]]);
      const geo=new T.TubeGeometry(path,22,.029+R()*.034,6),p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const t=Math.floor(i/7)/22,center=path.getPointAt(t);
        const v=new T.Vector3().fromBufferAttribute(p,i).lerp(center,t);
        p.setXYZ(i,v.x,Math.max(.01,v.y),v.z);
      }
      const curl=group(g,s*.09,h,0);
      mesh(curl,geo,ink,-s*.09,-h,0);curls.push(curl);
    }
    const fog=K.fx.sprite('smoke',{map:K.smokeTex,color:'#050409',transparent:true,opacity:.61,depthWrite:false});
    const clouds=Array.from({length:42},(_,i)=>{
      const o=new T.Sprite(fog),a=R()*pi*2,r=R()*(i<14?1.02:.56),k=.46+R()*.94;
      o.scale.set(k,k*.9,1);g.add(o);
      return {o,x:Math.sin(a)*r,z:Math.cos(a)*r-.16,y:i<14?.04:R()*1.73,a};
    });
    S.up?.(t=>{
      for(const {o,x,z,y,a} of clouds)o.position.set(x+.12*Math.sin(t*.65+a),y+.09*Math.sin(t*.86+a*3),z+.08*Math.cos(t+a));
      curls.forEach((o,i)=>{o.rotation.y=.18*Math.sin(t+i);o.rotation.z=.114*Math.cos(t*1.17+i);});
    });
    for(const {o,x,y,z} of clouds)o.position.set(x,y,z);
  }
  // Model both sections in bind space. Moving a pivot carries its costume,
  // without scaling the armor or stretching a painted sleeve.
  function pivot(parent,p){
    const joint=group(parent,...p);
    const bind=group(joint,-p[0],-p[1],-p[2]);
    return {joint,bind};
  }
  function armRig(parent,a,e,w,s){
    const shoulder=vec(a),u=vec(e).sub(shoulder).normalize(),v=vec(w).sub(vec(e)).normalize();
    // Use exactly the same link lengths in bind space and when solving a reach.
    const humerus=.32,radius=.302;
    vec(a).addScaledVector(u,humerus).toArray(e);
    vec(e).addScaledVector(v,radius).toArray(w);
    // Expo discovers hands among the torso's direct groups. Keep the other
    // pivots one level deeper even when the elbow swings outside the wrist.
    const joints=group(parent,0,0,0);
    const upper=pivot(joints,a),lower=pivot(joints,e),hand=group(parent,...w);
    const dir=new T.Vector3(),bend=new T.Vector3(),axis=new T.Vector3();
    // Two rigid links. The elbow pole stays outside the rib cage as the wrist crosses it.
    const arm={palm:null,wrist:{hint:[-s*.92,0,.38],bend:0,axis:null,tool:null}};
    const fd=new T.Vector3(),hX=new T.Vector3(),hY=new T.Vector3(),hZ=new T.Vector3(),hm=new T.Matrix4();
    // The palm follows the forearm (fingers continue it, palm towards the
    // hint), or grips a prop whose axis is given in the hand frame.
    arm.orient=()=>{
      const p=arm.palm,W=arm.wrist;if(!p)return;
      fd.subVectors(hand.position,lower.joint.position).normalize();
      if(W.axis){
        hX.fromArray(W.axis).normalize();
        hY.set(0,0,1).addScaledVector(hX,-hX.z).normalize().negate();
        hX.multiplyScalar(s);hZ.crossVectors(hX,hY);
        p.quaternion.setFromRotationMatrix(hm.makeBasis(hX,hY,hZ));
        p.position.copy(gripCentre).multiplyScalar(p.scale.x).applyQuaternion(p.quaternion).negate();
        return;
      }
      hY.copy(fd).negate();
      hZ.fromArray(W.hint).addScaledVector(hY,-hZ.dot(hY));
      if(hZ.lengthSq()<.02){hZ.set(-s,0,0);hZ.addScaledVector(hY,-hZ.dot(hY));}
      hZ.normalize();hX.crossVectors(hY,hZ);
      p.quaternion.setFromRotationMatrix(hm.makeBasis(hX,hY,hZ));
      if(W.bend)p.rotateX(-W.bend);
      p.position.copy(fd).multiplyScalar(-.035);
      // A tool goes where the hand goes: out of the fist on the thumb's side, the wrist cocked by tilt towards the forearm's line, the handle lying a little aslant.
      if(W.tool){
        const {o,at,tilt,slant}=W.tool;hX.set(0,.045,0);p.position.add(hZ.copy(hX).applyQuaternion(p.quaternion));p.rotateZ(-s*tilt);p.position.sub(hZ.copy(hX).applyQuaternion(p.quaternion));   // it turns where the wrist goes into the cuff
        hY.set(s*Math.cos(slant),-Math.sin(slant),0);hZ.set(0,0,1);hX.crossVectors(hY,hZ);
        o.quaternion.setFromRotationMatrix(hm.makeBasis(hX,hY,hZ)).premultiply(p.quaternion);
        o.position.copy(at).multiplyScalar(p.scale.x).applyQuaternion(p.quaternion).add(p.position);
      }
    };
    function reach(x,y,z,poleX=s,poleY=-1,poleZ=-.48){
      dir.set(x,y,z).sub(shoulder);
      const d=Math.min(humerus+radius-.001,Math.max(.045,dir.length()));
      dir.normalize();
      bend.set(poleX,poleY,poleZ);
      bend.addScaledVector(dir,-bend.dot(dir)).normalize();
      const along=(d*d+humerus*humerus-radius*radius)/(2*d);
      lower.joint.position.copy(shoulder).addScaledVector(dir,along)
        .addScaledVector(bend,Math.sqrt(Math.max(0,humerus*humerus-along*along)));
      hand.position.copy(shoulder).addScaledVector(dir,d);
      upper.joint.quaternion.setFromUnitVectors(u,axis.subVectors(lower.joint.position,shoulder).normalize());
      lower.joint.quaternion.setFromUnitVectors(v,axis.subVectors(hand.position,lower.joint.position).normalize());
      arm.orient();
    }
    return Object.assign(arm,{upper:upper.bind,fore:lower.bind,shoulder:upper.joint,elbow:lower.joint,hand,reach});
  }
  function jet(S,leg,ankle,s){
    const plume=group(leg,ankle[0],ankle[1]-.09,ankle[2]+.049);
    bone(plume,light,[0,0,0],[0,-.34,0],.044,.002);
    const haze=K.glow({add:o=>plume.add(o)},'#73deff',.46,0,-.09,0,.72);
    S.up?.(t=>{plume.scale.y=1+.21*Math.sin(t*21+s);haze.material.opacity=.6+.15*Math.sin(t*32+s);});
  }
  // Local effects stay inside the figure. A scene can supply a moving Object3D
  // as an endpoint, a figure-local Vector3, or handle all the lines itself.
  function tether(root,hand,index,welding,target){
    const start=new T.Vector3(),end=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
    const radius=welding?.012:.007;
    const line=mesh(root,shared('tether',()=>new T.CylinderGeometry(1,1,1,8)),
      welding?light:shared('silk',()=>K.mat.basic({color:'#edf6ff'})));
    line.name=welding?'weld-beam':'web-'+index;line.castShadow=line.receiveShadow=false;
    const tip=group(hand,0,0,welding?.074:0);
    const flare=welding&&K.glow({add:o=>root.add(o)},'#ff9e3c',.32,0,0,0,.84);
    return ()=>{
      root.worldToLocal(tip.getWorldPosition(start));
      if(target.isObject3D)root.worldToLocal(target.getWorldPosition(end));
      else end.copy(target);
      dir.subVectors(end,start);
      const len=dir.length();
      line.visible=len>.001;
      line.position.lerpVectors(start,end,.5);
      line.scale.set(radius,Math.max(.001,len),radius);
      line.quaternion.setFromUnitVectors(up,dir.normalize());
      if(flare)flare.position.copy(end);
    };
  }
  // ======================================================================
  // Anatomy. Bodies, heads, hands, hair and shoes are generated once per
  // build or style and shared between figures, so crowds cost no memory.
  // Every shape keeps the frames and outer envelope of the original rig, so
  // costume pieces and scene attachments still sit on the skin.
  // ======================================================================
  let LOD=0;
  const clamp01=x=>x<0?0:x>1?1:x;
  const smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
  const gauss=(d,w)=>Math.exp(-(d*d)/(w*w));
  const spow=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
  // Non-uniform Catmull-Rom through [x, y] keys.
  function spline(pts){
    const n=pts.length;
    return x=>{
      if(x<=pts[0][0])return pts[0][1];
      if(x>=pts[n-1][0])return pts[n-1][1];
      let i=0;while(pts[i+1][0]<x)i++;
      const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n-1,i+2)],h=p2[0]-p1[0];
      const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*h,m2=(p3[1]-p1[1])/(p3[0]-p1[0])*h;
      const t=(x-p1[0])/h,t2=t*t,t3=t2*t;
      return (2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(3*t2-2*t3)*p2[1]+(t3-t2)*m2;
    };
  }
  // Average the normals of coincident vertices: seams and poles shade smoothly.
  function weld(geo){
    const p=geo.attributes.position,n=geo.attributes.normal,map=new Map();
    for(let i=0;i<p.count;i++){
      const k=Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);
      const a=map.get(k);if(a)a.push(i);else map.set(k,[i]);
    }
    for(const list of map.values())if(list.length>1){
      let x=0,y=0,z=0;for(const i of list){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i);}
      const l=Math.hypot(x,y,z)||1;for(const i of list)n.setXYZ(i,x/l,y/l,z/l);
    }
    return geo;
  }
  // A quad grid. u runs around (x = sin, z = cos) and v from top to bottom,
  // which makes the faces point outward.
  function grid(nu,nv,fn){
    const pos=[],uv=[],idx=[],cols=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=fn(i/nu,j/nv);pos.push(p[0],p[1],p[2]);uv.push(i/nu,1-j/nv);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,c,b,b,c,d);}
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    return weld(geo);
  }
  const _q=new T.Quaternion(),_e=new T.Euler();
  const mat4=(p=[0,0,0],r=[0,0,0],s=[1,1,1])=>new T.Matrix4().compose(vec(p),_q.setFromEuler(_e.set(r[0],r[1],r[2])),vec(s));
  const sphere=n=>shared('sph'+n,()=>new T.SphereGeometry(1,n,Math.max(4,n*.75|0)));
  // Concatenate [geometry, matrix] pairs into one indexed geometry.
  function merge(parts){
    let nv=0,ni=0;
    const items=parts.map(([geo,m])=>{
      const g=geo.clone();if(m)g.applyMatrix4(m);
      if(!g.index){const a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(i);g.setIndex(a);}
      if(!g.attributes.normal)g.computeVertexNormals();
      nv+=g.attributes.position.count;ni+=g.index.count;return g;
    });
    const tinted=items.some(g=>g.attributes.color),col=tinted&&new Float32Array(nv*3).fill(1);
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=new (nv>65535?Uint32Array:Uint16Array)(ni);
    let o=0,q=0;
    for(const g of items){
      pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);
      if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);
      if(g.attributes.color)col.set(g.attributes.color.array,o*3);
      const ix=g.index.array;for(let i=0;i<ix.length;i++)idx[q+i]=ix[i]+o;
      q+=ix.length;o+=g.attributes.position.count;g.dispose();
    }
    const out=new T.BufferGeometry();
    out.setAttribute('position',new T.BufferAttribute(pos,3));
    out.setAttribute('normal',new T.BufferAttribute(nor,3));
    out.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(tinted)out.setAttribute('color',new T.BufferAttribute(col,3));
    out.setIndex(new T.BufferAttribute(idx,1));
    return out;
  }
  // A tube along a polyline with a varying radius and a rounded tip.
  function sweep(points,radius,radial=6,{tip=true,start=false,flat=1}={}){
    const P=points.map(p=>p.isVector3?p:vec(p)),n=P.length,tan=[],nor=[],bin=[];
    for(let i=0;i<n;i++)tan.push(P[Math.min(n-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize());
    const N=new T.Vector3(1,0,0);if(Math.abs(tan[0].x)>.9)N.set(0,0,1);
    for(let i=0;i<n;i++){N.addScaledVector(tan[i],-N.dot(tan[i])).normalize();nor.push(N.clone());bin.push(tan[i].clone().cross(N));}
    const pos=[],idx=[],uv=[];
    for(let i=0;i<n;i++){
      const r=radius(i/(n-1));
      for(let k=0;k<radial;k++){
        const a=k/radial*pi*2,c=Math.cos(a)*r,s=Math.sin(a)*r*flat;
        pos.push(P[i].x+nor[i].x*c+bin[i].x*s,P[i].y+nor[i].y*c+bin[i].y*s,P[i].z+nor[i].z*c+bin[i].z*s);
        uv.push(k/radial,i/(n-1));
      }
    }
    for(let i=0;i<n-1;i++)for(let k=0;k<radial;k++){
      const a=i*radial+k,b=i*radial+(k+1)%radial,c=a+radial,d=b+radial;idx.push(a,b,c,b,d,c);
    }
    const capAt=(i,dir,flip)=>{
      const r=radius(i/(n-1)),c=pos.length/3,p=P[i].clone().addScaledVector(tan[i],dir*r*.85);
      pos.push(p.x,p.y,p.z);uv.push(.5,i/(n-1));
      for(let k=0;k<radial;k++){const a=i*radial+k,b=i*radial+(k+1)%radial;flip?idx.push(b,a,c):idx.push(a,b,c);}
    };
    if(tip)capAt(n-1,1,false);
    if(start)capAt(0,-1,true);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    return geo;
  }
  // Orient an object so local +Y runs from a to b and local +Z faces the hint.
  const _X=new T.Vector3(),_Y=new T.Vector3(),_Z=new T.Vector3(),_M=new T.Matrix4();

  // ---------------------------------------------------------------- builds
  // Proportions per body type. The figure's own x/z scale (by kind) still
  // applies on top, as before.
  const builds={
    heroic: {wide:.244,waist:.94,hip:0,pec:.013,bust:0,belly:0,glute:.018,arm:1.04,leg:1.03,head:.97,neck:1.2},
    average:{wide:.23,waist:1,hip:0,pec:.006,bust:0,belly:0,glute:.016,arm:.96,leg:1,head:1,neck:1.09},
    slim:   {wide:.23,waist:.95,hip:-.004,pec:.005,bust:0,belly:0,glute:.014,arm:.9,leg:.96,head:1,neck:1.04},
    heavy:  {wide:.25,waist:1.13,hip:.012,pec:.004,bust:0,belly:.034,glute:.02,arm:1.05,leg:1.07,head:1.02,neck:1.22},
    stocky: {wide:.252,waist:1.25,hip:.02,pec:.004,bust:0,belly:.052,glute:.02,arm:1.06,leg:1.08,head:1.02,neck:1.26},
    female: {wide:.215,waist:.86,hip:.03,pec:0,bust:.034,belly:0,glute:.026,arm:.84,leg:.97,head:.97,neck:.86},
    child:  {wide:.222,waist:1.02,hip:0,pec:0,bust:0,belly:.006,glute:.012,arm:.88,leg:.94,head:1.24,neck:.85}
  };
  // Trunk sections: half width and the front and back surface at height y.
  // Below the shoulders the front keeps the old rig's ellipse (depth = zf x width).
  // The trunk of a giant: broad and deep, with the muscles modelled on it. Rays from the axis meet it once.
  function giantShape(B){
    const W=spline([[-.128,.03],[-.1,.12],[-.06,.19],[.01,.215],[.08,.2],[.15,.188],[.22,.2],[.29,.232],[.36,.268],[.43,.292],[.5,.284],[.55,.235],[.6,.14],[.65,.05],[.76,.04]]),
      F=spline([[-.128,.04],[-.06,.115],[.01,.135],[.1,.138],[.2,.142],[.3,.152],[.4,.168],[.46,.172],[.52,.152],[.58,.1],[.65,.04],[.76,.04]]),
      K=spline([[-.128,.05],[-.08,.12],[-.02,.155],[.04,.15],[.12,.125],[.2,.126],[.3,.146],[.42,.168],[.5,.166],[.56,.135],[.62,.08],[.66,.04],[.76,.04]]),ribs=B.type==='blonsky';
    return (th,y,off=0)=>{
      const s=Math.sin(th),c=Math.cos(th),x=(W(y)+off)*spow(s,.9),ax=Math.abs(x),f=smooth(0,.35,c),b=smooth(0,.35,-c);let z=c>=0?(F(y)+off)*spow(c,.9):(K(y)+off)*spow(c,.86);
      if(f){
        // Two slabs of chest that end in a fold, the breastbone between them; the belly in four pairs; the flanks.
        const low=.375+.35*Math.max(0,ax-.1)+.1*Math.max(0,.05-ax);
        let d=.036*smooth(low-.012,low+.034,y)*(1-smooth(.485,.585,y))*(1-smooth(.2,.275,ax))-.03*gauss(x,.021)*smooth(.33,.41,y)*(1-smooth(.54,.62,y))+.012*gauss(ax-.12,.07)*gauss(y-.445,.05)-.01*gauss(y-.56-.12*ax,.013)*gauss(ax-.12,.07);
        for(const [q,h,a] of [[.335,.024,.012],[.27,.027,.016],[.2,.028,.016],[.105,.05,.011]])d+=a*gauss(y-q,h)*gauss(ax-.052,.036);
        d-=.009*gauss(x,.011)*smooth(.04,.12,y)*(1-smooth(.34,.38,y))+.01*gauss(ax-.107,.014)*smooth(.06,.14,y)*(1-smooth(.33,.37,y));
        for(let i=0;i<4;i++)d+=(ribs?.016:.011)*gauss(y-(.21+i*.048)-.35*(ax-.17),.016)*gauss(ax-.178-.012*i,.036);
        if(ribs)for(let i=0;i<4;i++)d+=.006*gauss(y-(.43+i*.034)+.3*(ax-.1),.009)*smooth(.02,.05,ax)*(1-smooth(.17,.23,ax));
        z+=d*f;
      }
      if(b){
        // The furrow of the spine between two cords, the shoulder blades, the wings of the back.
        let d=(ribs?.012:-.02)*gauss(x,ribs?.026:.02)*smooth(.02,.12,y)*(1-smooth(.56,.64,y))+.014*gauss(ax-.052,.028)*(1-smooth(.26,.42,y))*smooth(.02,.1,y);
        d+=.022*gauss(ax-.135,.07)*gauss(y-.475,.06)+.02*gauss(ax-.18,.06)*gauss(y-.33,.1)-.012*gauss(y-.405-.25*(ax-.12),.018)*gauss(ax-.14,.07)+.016*gauss(ax-.085,.06)*gauss(y+.02,.06);
        z-=d*b;
      }
      return [x,y,z];
    };
  }
  function trunkShape(B){
    return shared('trunk/'+B.key,()=>{
      if(B.giant)return giantShape(B);
      const w=B.wide,k=B.king,zf=B.zf;
      const W0=spline([[-.128,.02],[-.1,.075],[-.06,.138+B.hip*.8],[.01,(k?.212:.164)+B.hip],[.08,(k?.232:.158)+B.hip*.5],
        [.15,(k?.242:.153)*B.waist],[.29,(k?.255:.1945)*(1+(B.waist-1)*.4)],[.43,w],[.512,w],[.562,w*.85],[.607,w*.56],[.636,.082*B.neck],[.652,.074*B.neck]]);
      // A laid body (see below) grows its shoulders out of the arms, so the rib cage itself is narrower and the
      // neck runs down into sloping shoulders. The depth keeps the older profile: costumes are cut to it.
      const W=!B.laid?W0:spline([[-.128,.02],[-.1,.075],[-.06,.138+B.hip*.8],[.01,(k?.212:.164)+B.hip],[.08,(k?.232:.158)+B.hip*.5],
        [.15,(k?.242:.153)*B.waist],[.29,(k?.25:.18)*(1+(B.waist-1)*.4)],[.4,w*.86],[.46,w*.86],[.51,w*.8],[.55,w*.66],[.585,w*.44],[.612,w*.31],[.64,.0675*B.neck],[.66,.066*B.neck]]);
      // Depth relative to the old ellipse: flatter across the yoke, rounder at the neck.
      const kf=spline([[.47,1],[.52,.94],[.565,.89],[.607,.99],[.636,1.2],[.652,1.24]]);
      const kb=spline([[.47,1],[.52,.97],[.565,.95],[.607,1.05],[.636,1.28],[.652,1.32]]);
      return (th,y,off=0)=>{
        const s=Math.sin(th),c=Math.cos(th),wy=W(y);
        const dy=B.laid?W0(y)*B.deep:wy,df=zf*dy*kf(y)+off,db=zf*dy*kb(y)+off,ww=wy+off;
        let x,z;
        if(c>=0){x=ww*s;z=df*c;}else{const e=2/2.3;x=ww*spow(s,e);z=db*spow(c,e);}
        const ax=Math.abs(x),front=Math.max(0,c),back=Math.max(0,-c);
        z+=front*(B.pec*gauss(ax-.088,.06)*gauss(y-.468,.05)+B.bust*(B.laid?.84*gauss(ax-.07,.056)*gauss(y-.426,.055):gauss(ax-.074,.043)*gauss(y-.428,.042))
          +B.belly*gauss(y-.2,.1)*gauss(x,.15)+.0035*gauss(y-.598,.011)*gauss(ax-.07,.045)-.004*gauss(x,.012)*gauss(y-.28,.12)*smooth(.6,1,c));
        z-=back*(.007*gauss(ax-.085,.05)*gauss(y-.47,.06)+B.glute*gauss(ax-.074,.058)*gauss(y+.022,.055));
        z+=back*.006*gauss(x,.02)*smooth(.1,.24,y)*(1-smooth(.5,.6,y));
        // Armour: a breastplate and a back plate over a segmented belly.
        if(B.nano)z+=front*.017*smooth(.31,.37,y-.05*Math.min(1,ax/.16))*(1-smooth(.5,.6,y))-back*.008*smooth(.27,.36,y)*(1-smooth(.5,.59,y));
        else if(B.armor)z+=front*(.021*smooth(.315,.35,y-.05*Math.min(1,ax/.16))*(1-smooth(.525,.585,y))+.007*(1-smooth(.05,.075,ax))*smooth(.08,.12,y)*(1-smooth(.3,.33,y)))-back*(.016*smooth(.27,.31,y)*(1-smooth(.52,.59,y))+.006*(1-smooth(.035,.055,ax))*smooth(.08,.12,y));
        return [x,y,z];
      };
    });
  }
  // A garment or skin layer over the trunk between y0 and y1. `open` leaves a
  // gap at the front (radians either side), `flare` widens it towards y0.
  function layer(parent,m,B,y0,y1,off=.006,{flare=0,open=0,rows,cols}={}){
    const key=['layer',B.key,y0,y1,off,flare,open,LOD,rows,cols].join('/');
    const geo=shared(key,()=>{
      const shape=trunkShape(B),nr=rows||Math.max(2,Math.round(Math.abs(y1-y0)/(LOD?.09:.045))),nc=cols||(LOD?12:20);
      return grid(nc,nr,(u,v)=>{
        const th=open?open+u*(pi*2-2*open):u*pi*2,y=y1+(y0-y1)*v;
        return shape(th,y,off+flare*v*v);
      });
    });
    const o=mesh(parent,geo,m);
    if(open)o.material=sided(m);
    return o;
  }
  function sided(m){
    m=material(m);
    if(m.side===T.DoubleSide)return m;
    const key='ds'+m.uuid;
    if(!materials.has(key)){const d=m.clone();d.side=T.DoubleSide;materials.set(key,d);}
    return materials.get(key);
  }
  // Point on the trunk surface, in the trunk frame.
  function frontZ(B,x,y,off=0){
    const shape=trunkShape(B);let lo=0,hi=pi/2;
    for(let i=0;i<18;i++){const mid=(lo+hi)/2;if(shape(mid,y,off)[0]<Math.abs(x))lo=mid;else hi=mid;}
    return shape(lo,y,off)[2];
  }

  // ---------------------------------------------------------------- skin
  // Everything that is skin draws from one painted sheet: eight 512 px faces (stubble, lines, lips, brows, the
  // shadows of the lids and nose) and a plain patch for hands, arms, ears and necks. The sheet multiplies the
  // figure's skin colour, so one sheet serves every complexion and a scene can still recolour a figure by it.
  // Colours in the sheet are held below one; the vertices make up for it (SKIN_K), and carry the soft shading.
  const LITE=!!(window.LOOK&&LOOK.state&&LOOK.state.tier==='lite');
  const SKIN_K=1/.665, HAIR_K=1/.52;
  // White where a mesh drawn with a vertex-coloured material brings no colours of its own (three's own hook).
  if(!T.MeshStandardMaterial.prototype.defaultAttributeValues)T.MeshStandardMaterial.prototype.defaultAttributeValues={color:[1,1,1],uv:[0,0]};
  // Skin and hair shade a little differently from cloth: see the light patches below. The flag survives clone(),
  // so recoloured copies keep it.
  (()=>{
    const P=T.MeshStandardMaterial.prototype;if(P.nycPeople)return;P.nycPeople=true;
    const copy=P.copy;
    P.copy=function(s){copy.call(this,s);for(const k of ['NYC_SKIN','NYC_HAIR','NYC_CLOTH'])if(s.defines&&s.defines[k])this.defines[k]=s.defines[k];return this;};
    // Cloth, near by: threads two millimetres wide (1 woven, 2 twill, 3 a stretched knit, 4 hide: no threads, but worn smooth in
    // places), a colour that is not quite even, and the light its fluff catches at the edge. All of it fades out with distance.
    T.ShaderChunk.normal_fragment_maps+=`
#if defined( NYC_CLOTH ) && defined( USE_UV )
{
	vec2 nycQ = vUv * vec2( 520., 260. ), nycW = fwidth( nycQ ), nycC = vUv * vec2( 26., 13. ), nycI = floor( nycC ), nycF = nycC - nycI; nycF *= nycF * ( 3. - 2. * nycF );
	#define NYC_R( o ) fract( sin( dot( nycI + o, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 )
	float nycN = mix( mix( NYC_R( vec2( 0. ) ), NYC_R( vec2( 1., 0. ) ), nycF.x ), mix( NYC_R( vec2( 0., 1. ) ), NYC_R( vec2( 1. ) ), nycF.x ), nycF.y );
	float nycNear = smoothstep( .5, .16, max( nycW.x, nycW.y ) ), nycEdge = 1. - clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. );
	#if NYC_CLOTH == 4
		roughnessFactor = clamp( roughnessFactor * ( .78 + .5 * nycN ), .05, 1. );
	#else
		#if NYC_CLOTH == 2
			float nycT = sin( 6.2832 * ( nycQ.x + nycQ.y ) );
		#else
			float nycT = sin( 6.2832 * nycQ.x ) * sin( 6.2832 * nycQ.y );
		#endif
		diffuseColor.rgb *= ( .95 + .1 * nycN ) * ( 1. - nycNear * ( NYC_CLOTH == 3 ? .07 : .15 ) * ( .5 - .5 * nycT ) ) * ( 1. + ( NYC_CLOTH == 3 ? .12 : .4 ) * nycEdge * nycEdge * nycEdge );
	#endif
}
#endif`;
    // A strand of hair is lit as the lie of the hair is, whichever side of its ribbon is seen: turned over with the face it would be black against the sky.
    const over='normal = normal * faceDirection;',F0=T.ShaderChunk.normal_fragment_begin;
    if(F0.includes(over)&&!F0.includes('NYC_HAIR'))T.ShaderChunk.normal_fragment_begin=F0.replace(over,'#ifndef NYC_HAIR\n\t\t'+over+'\n\t\t#endif');
    const at='vec3 irradiance = dotNL * directLight.color;',C0=T.ShaderChunk.lights_physical_pars_fragment;
    if(!C0.includes(at))return;
    // Skin: light bleeds into the shadow edge, reddest last. Hair: two soft bands across the strands, one white
    // and one in the hair's own colour, instead of a plastic hot spot.
    T.ShaderChunk.lights_physical_pars_fragment=C0.replace(at,at+`
	#ifdef NYC_SKIN
		// (light that only grazes the skin is held back: there the steps of the shadow map would show on it as patches)
		irradiance = irradiance * mix( .3, 1., smoothstep( .02, .3, dotNL ) ) + directLight.color * vec3( .15, .045, .018 ) * exp( - dotNL * 4. ) * smoothstep( .02, .34, dotNL );
	#endif
	#if defined( NYC_HAIR ) && defined( USE_UV )
	{
		vec3 nycPx = dFdx( geometry.position ), nycPy = dFdy( geometry.position ); vec2 nycUx = dFdx( vUv ), nycUy = dFdy( vUv );
		vec3 nycTg = ( nycPx * nycUy.x - nycPy * nycUx.x ) * sign( nycUx.x * nycUy.y - nycUx.y * nycUy.x ); float nycTl = length( nycTg );
		if ( nycTl > 1e-9 ) {
			nycTg = normalize( nycTg / nycTl + geometry.normal * .12 );
			vec3 nycH = normalize( directLight.direction + geometry.viewDir );
			float nycTH = dot( nycTg, nycH ), nycS = sqrt( max( 0., 1. - nycTH * nycTH ) );
			reflectedLight.directSpecular += irradiance * ( .008 * pow( nycS, 80. ) + material.diffuseColor * .32 * pow( nycS, 24. ) );
		}
	}
	#endif`);
  })();
  // A normal map from a greyscale height canvas. `k` is the slope of a full step between neighbouring pixels.
  function normalFrom(canvas,k,wrap=true){
    const w=canvas.width,h=canvas.height,src=canvas.getContext('2d').getImageData(0,0,w,h).data;
    const out=document.createElement('canvas');out.width=w;out.height=h;
    const g=out.getContext('2d'),im=g.createImageData(w,h),d=im.data,H=new Float32Array(w*h);
    for(let i=0;i<w*h;i++)H[i]=src[i*4]/255*k;
    for(let y=0;y<h;y++){
      const yu=wrap?(y+h-1)%h:Math.max(0,y-1),yd=wrap?(y+1)%h:Math.min(h-1,y+1);
      for(let x=0;x<w;x++){
        const xl=wrap?(x+w-1)%w:Math.max(0,x-1),xr=wrap?(x+1)%w:Math.min(w-1,x+1);
        const nx=H[y*w+xl]-H[y*w+xr],ny=H[yd*w+x]-H[yu*w+x],l=1/Math.sqrt(nx*nx+ny*ny+1),o=(y*w+x)*4;
        d[o]=(nx*l*.5+.5)*255;d[o+1]=(ny*l*.5+.5)*255;d[o+2]=(l*.5+.5)*255;d[o+3]=255;
      }
    }
    g.putImageData(im,0,0);
    const t=tex(out,false);return t;
  }
  // ---------------------------------------------------------------- heads
  // A head is one sculpted sheet in canonical coordinates: q runs from the middle of the face (0) to the side (1)
  // and round to the back (2), y from chin to crown. Every feature, in the shape and in the paint, is placed in
  // those coordinates, and a person's own proportions are laid over them afterwards, so paint always meets form.
  const RINGS=[[.165,0,-.03,-.03],[.159,.047,.012,-.078],[.143,.079,.05,-.12],[.115,.103,.083,-.15],[.08,.114,.1015,-.165],[.04,.1165,.1085,-.1685],[.005,.1135,.1085,-.165],
    [-.03,.1085,.108,-.15],[-.06,.101,.1075,-.124],[-.09,.0905,.106,-.088],[-.115,.077,.104,-.056],[-.135,.061,.1005,-.03],[-.15,.043,.094,-.006],[-.16,.024,.082,.014],[-.166,0,.055,.055]];
  const ringAt=i=>spline(RINGS.map(k=>[-k[0],k[i]]));
  const rW=ringAt(1),rF=ringAt(2),rB=ringAt(3),HTOP=.165,HBOT=-.166;
  const headW=y=>Math.max(0,rW(-y));
  // Landmarks, in head units (one unit is about 70 cm).
  const EYE={x:.0455,y:.004,w:.0205,up:.0074,lo:.0054},MOUTH={y:-.0925,w:.0345};
  const lidUp=u=>EYE.y+.0012*u+EYE.up*Math.pow(Math.max(0,1-Math.abs(u)**2.1),.8)-.0012*u*u;
  const lidLo=u=>EYE.y+.0012*u-EYE.lo*Math.pow(Math.max(0,1-Math.abs(u)**2.6),.9);
  const noseH=spline([[-.036,.0025],[-.016,.0045],[-.004,.0062],[.012,.0125],[.028,.0195],[.041,.0262],[.0485,.0285],[.055,.0245],[.0605,.0135],[.066,.004],[.074,0]]);
  const noseHW=spline([[-.036,.02],[-.012,.0145],[.004,.013],[.02,.0142],[.036,.0155],[.048,.0165],[.06,.0165],[.074,.014]]);
  const FEAT={
    m:{brow:1,socket:1,cheek:1,nose:1,lip:1,jaw:1},f:{brow:.25,socket:.8,cheek:1.05,nose:.8,lip:1.25,jaw:.6},
    c:{brow:0,socket:.6,cheek:.5,nose:.6,lip:1.1,jaw:.2},h:{brow:1.9,socket:1.35,cheek:1.7,nose:.95,lip:1.25,jaw:2,ape:1},a:{brow:1.4,socket:1.8,cheek:2,nose:.42,lip:.35,jaw:1.2,ape:1.25,gaunt:1},
    k:{brow:1,socket:1,cheek:1,nose:1,lip:1,jaw:1,mask:1}
  };
  // Relief of the face at canonical (x, y): how far the skin stands forward of the bare skull.
  function relief(x,y,k){
    const ax=Math.abs(x);let z=0;
    // A face under stretched cloth: the brow, the nose, the cheekbones and the chin, drawn smooth between them.
    if(k.mask)return .006*gauss(y-.034,.018)*gauss(ax-.036,.042)-.0045*gauss(ax-.046,.024)*gauss(y-.002,.018)+.0155*Math.exp(-Math.pow(ax/.0175,2))*gauss(y+.044,.022)+.0085*Math.exp(-Math.pow(ax/.0135,2))*gauss(y+.008,.032)
      +.0055*gauss(ax-.07,.026)*gauss(y+.022,.02)-.005*gauss(ax-.07,.022)*gauss(y+.076,.024)+.0065*gauss(x,.04)*gauss(y+.09,.022)-.0022*gauss(y+.0935,.005)*gauss(x,.026)-.003*gauss(y+.118,.009)*gauss(x,.03)+.0095*gauss(x,.027)*gauss(y+.142,.017);
    z-=k.socket*.0125*gauss(ax-.044,.0245)*gauss(y-.007,.0175);
    // The eyeball under its lids, a fold above and a soft pouch below.
    z+=.0085*gauss(ax-EYE.x,.0185)*gauss(y-EYE.y,.0125);
    z+=.0022*gauss(ax-EYE.x,.019)*gauss(y-(lidUp((ax-EYE.x)/EYE.w)+.0035),.0026)-.0018*gauss(ax-EYE.x,.02)*gauss(y-.0215,.0035);
    z+=k.brow*(.0062*gauss(y-.031,.0125)*gauss(ax-.043,.031)+.003*gauss(x,.016)*gauss(y-.034,.012));
    z+=.004*gauss(ax-.045,.035)*gauss(y-.085,.03);
    // Nose: the bridge, the ball of the tip and the wings.
    const h=noseH(-y),w=noseHW(-y);
    z+=k.nose*(h*Math.exp(-Math.pow(ax/w,2.2))+.0125*gauss(ax-.0178,.0082)*gauss(y+.0525,.0092)+.003*gauss(x,.011)*gauss(y+.047,.009));
    z-=.0032*gauss(ax-.0285,.005)*gauss(y+.053,.013);
    // Cheekbone, the hollow under it, the fold from the nose to the corner of the mouth.
    z+=k.cheek*(.0062*gauss(ax-.074,.021)*gauss(y+.024,.0165)+.0045*gauss(ax-.05,.02)*gauss(y+.036,.017)-.0045*gauss(ax-.074,.019)*gauss(y+.074,.022));
    {const t=clamp01((-.056-y)/.04),d=ax-(.0265+.0165*t);z-=.0011*gauss(d,.0055)*smooth(-.05,-.06,y)*(1-smooth(-.092,-.105,y))*(1.1-k.jaw*.1);}
    // Mouth: the muzzle, both lips, the line between and the groove over the chin.
    const m=Math.max(0,1-(x/MOUTH.w)**2),bow=1-.32*gauss(x,.0045);
    z+=.0068*gauss(x,.037)*gauss(y+.088,.026)-.0014*gauss(x,.004)*gauss(y+.074,.007);
    z+=k.lip*(.0052*bow*Math.pow(m,.7)*gauss(y-(MOUTH.y+.0062),.0048)+.0066*Math.pow(m,.8)*gauss(y-(MOUTH.y-.0078),.0058));
    z-=.0046*Math.pow(m,.4)*gauss(y-MOUTH.y-.0012*Math.abs(x)/MOUTH.w,.0021)+.003*gauss(ax-MOUTH.w-.0015,.0045)*gauss(y-MOUTH.y,.0055);
    z-=.0052*gauss(y+.1175,.0068)*gauss(x,.029);
    z+=.0085*gauss(x,.0235)*gauss(y+.142,.0155)+k.jaw*.003*gauss(ax-.02,.012)*gauss(y+.144,.012);
    if(k.ape){
      // The giants: one bar of bone over both eyes, drawn down in a scowl; a broad muzzle and a slab of a chin.
      z+=k.ape*(.019*gauss(y-(.0225+.16*Math.max(0,ax-.012)-.9*Math.max(0,ax-.075)**1.3),.0088)*(1-smooth(.082,.1,ax))-.005*gauss(x,.0045)*gauss(y-.03,.012)-.004*gauss(y-.05,.009)*gauss(x,.06));
      z+=k.ape*(.0085*gauss(x,.045)*gauss(y+.088,.036)+.007*gauss(x,.036)*gauss(y+.142,.02)-.0045*gauss(ax-.05,.008)*gauss(y+.085,.03)+.005*gauss(ax-.0195,.011)*gauss(y+.0505,.011));
      if(k.gaunt)z+=-.008*gauss(ax-.07,.02)*gauss(y+.07,.026)+.004*gauss(ax-.03,.007)*gauss(y+.1,.05)-.0035*gauss(ax-.018,.007)*gauss(y+.12,.05)+.0035*gauss(y-.07-.4*ax,.006)+.0035*gauss(y-.092-.35*ax,.006);
    }
    return z;
  }
  const pow01=(v,e)=>Math.pow(Math.max(0,v),e);
  // Canonical head surface. s: 0 the middle of the face, 1 the side, 2 the back (signed).
  function headSheet(s,y,k){
    const a=Math.abs(s),sg=s<0?-1:1,w=headW(y),zf=rF(-y),zb=rB(-y),zc=(zf+zb)/2;
    if(a<=1){
      const n=y>.07?2.1:2.2-.1*smooth(-.06,-.13,y);
      const x=w*a,z=zc+(zf-zc)*pow01(1-Math.pow(a,n),1/n);
      return [sg*x,y,z+relief(sg*x,y,k)*(1-smooth(.78,1,a))];
    }
    const f=(a-1)*pi/2;
    return [sg*w*spow(Math.cos(f),2/2.15),y,zc+(zb-zc)*spow(Math.sin(f),2/2.15)];
  }
  // How far across the painted face a point sits (0 middle, 1 back of the head).
  const sheetU=a=>a<=1?.78*(.62*a+.38*Math.asin(Math.min(1,a))/(pi/2)):.78+.22*(a-1);
  const sheetV=y=>(y+.172)/.344;
  // A person: proportions laid over the canonical head. Six men, six women and two children are kept, so a crowd
  // shares its heads; heroes ask for one by number.
  const PEOPLE={m:6,f:6,c:2,h:1,a:1,k:1};
  // A face from core/people.js is asked for by a name instead of a number: 'thor@.803,.726,.765', whose it is and the scale of the head
  // it hangs from. Everything below that asks about a head (hair, beards, cowls, goggles) then gets that one's measure.
  const folk=()=>window.PEOPLE&&window.PEOPLE.on?window.PEOPLE:null,named=id=>typeof id==='string'&&folk();
  const seedOf=id=>{if(typeof id!=='string')return id;let h=7;for(let i=0;i<id.length;i++)h=h*31+id.charCodeAt(i)&65535;return h%97;};
  function realPerson(type,id){
    const [name,sc]=id.split('@'),H=folk(),face=H.face(name),n=sc.split(',').map(Number),scale=n.slice(0,3),R=H.radial(face.r,scale,n.slice(3,5),n[5]),e=2/2.35;
    const at=(a,y)=>{const r=R.at(y,a);return [Math.sin(a)*r,y,R.z+Math.cos(a)*r];};
    return {type,id,real:true,face,scale,R,k:FEAT[type],w:1,sheet:0,W:y=>R.at(y,pi/2),F:y=>R.z+R.at(y,0),K:y=>R.z-R.at(y,pi),
      // s: 0 the middle of the face, 1 the side, 2 the back
      at:(s,y)=>{const a=Math.abs(s);return at(Math.sign(s)*(a<=1?Math.asin(Math.pow(a,2.35/2)):pi/2*a),y);},
      front:(x,y)=>{let lo=0,hi=pi/2;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(at(m,y)[0]<Math.abs(x))lo=m;else hi=m;}return at(lo,y)[2];},e};
  }
  function person(type,id){
    return shared('person/'+type+id,()=>{
      if(named(id))return realPerson(type,id);
      const r=rng(type.charCodeAt(0)*131+id*977+5),j=a=>(r()*2-1)*a,f=type==='f',c=type==='c',h=type==='h'||type==='a',brute=type==='a';
      const p={type,id,k:{...FEAT[type]},w:(f?.945:c?.985:brute?.98:h?1.05:.975)+j(.022),jaw:(f?-.075:c?-.05:h?.1:.0)+j(.06),cheek:j(.025)+(f?.012:0),low:(f?-.05:c?-.13:h?.02:0)+j(.045),
        noseL:j(.004),noseW:h?.42:j(.16)+(f?-.08:0),eyeX:j(.0016),eyeY:j(.0012),tilt:j(.05)+(f?.05:0),ear:1+j(.09)-(f?.08:0),fore:(f?.004:c?.008:-.002)+j(.003),chin:(f?-.16:h?.7:0)+j(.18),heavy:Math.max(0,j(.05)),sheet:0};
      if(type==='k')Object.assign(p,{w:1,jaw:.03,cheek:0,low:0,noseL:0,noseW:0,eyeX:0,eyeY:0,tilt:0,fore:0,chin:0,heavy:0});
      p.k.nose*=1+j(.14);p.k.lip*=1+j(.2);p.k.brow*=1+j(.35);p.k.cheek*=1+j(.3);
      p.sheet=f?3+id%3:c?6:h?2:id%3;
      return p;
    });
  }
  function headPoint(P,s,y){
    if(P.real)return P.at(s,y);
    const q=headSheet(s,y,P.k),x0=q[0],ax=Math.abs(x0),front=1-smooth(.75,1.1,Math.abs(s));
    let x=x0*P.w*(1+P.jaw*gauss(y+.1,.045)+P.cheek*gauss(y+.02,.035)+P.heavy*gauss(y+.075,.04)*1.6),yy=y,z=q[2];
    x*=1+P.noseW*front*gauss(ax,.022)*gauss(y+.05,.018)+P.chin*front*gauss(y+.146,.02);
    x+=Math.sign(x0)*P.eyeX*front*gauss(ax-EYE.x,.03)*gauss(y,.03);
    yy+=P.eyeY*front*gauss(y,.03)+P.tilt*(ax-EYE.x)*front*gauss(ax-EYE.x,.03)*gauss(y,.022);
    yy-=P.noseL*front*gauss(ax,.026)*gauss(y+.05,.02);
    if(y<-.062)yy-=(y+.062)*-P.low;
    if(P.k.ape){x*=1+.17*gauss(y+.075,.085);yy-=P.k.ape*front*(.0085*gauss(y-.024,.0125)*gauss(ax-.035,.034)-.003*gauss(y+.012,.008)*gauss(ax-.046,.03));}
    z+=P.fore*front*gauss(y-.075,.035);
    return [x,yy,z];
  }
  // The older callers' view of a head: an angle from the front instead of a sheet coordinate.
  const sheetS=th=>{const t=Math.atan2(Math.sin(th),Math.cos(th)),a=Math.abs(t),sg=t<0?-1:1;return sg*(a<=pi/2?Math.pow(Math.sin(a),2/2.35):1+(a-pi/2)/(pi/2));};
  function headShape(type,id=0){
    return shared('headshape/'+type+id,()=>{
      const P=person(type,id),fn=(th,y)=>headPoint(P,sheetS(th),y);
      fn.top=HTOP;fn.bottom=HBOT;fn.width=y=>P.real?P.W(y):headW(y)*P.w;fn.P=P;
      fn.front=(x,y)=>P.real?P.front(x,y):headPoint(P,x/Math.max(.001,headW(y)*P.w),y)[2];
      return fn;
    });
  }
  // Columns of the sheet from the middle of the face to the back, and rows from crown to chin, by level of detail.
  const HCOL=[[0,.034,.07,.107,.146,.188,.234,.285,.34,.4,.46,.52,.585,.655,.73,.81,.89,.96,1.08,1.25,1.45,1.7,2],[0,.09,.17,.29,.42,.55,.7,.86,1.06,1.4,2],[0,.2,.45,.8,1.2,2]];
  const HROW=[[.165,.161,.15,.13,.105,.08,.06,.046,.037,.0285,.0215,.0165,.0118,.0065,.001,-.004,-.0095,-.017,-.026,-.035,-.043,-.0495,-.0555,-.061,-.067,-.074,-.0805,-.0862,-.0905,-.0932,-.0975,-.1025,-.109,-.117,-.126,-.136,-.146,-.155,-.162,-.166],
    [.165,.15,.12,.08,.045,.028,.012,-.002,-.018,-.034,-.048,-.06,-.072,-.086,-.094,-.104,-.118,-.138,-.156,-.166],[.165,.135,.07,.03,.004,-.03,-.05,-.075,-.105,-.145,-.166]];
  function headGeo(type,id=0){
    return shared('headgeo/'+type+id+LOD,()=>{
      const P=person(type,id),half=HCOL[LOD],cols=[...half.slice(1).reverse().map(v=>-v),...half],rows=HROW[LOD];
      const pos=[],uv=[],col=[],idx=[],n=cols.length,tile=P.sheet,k=P.k;
      rows.forEach(y=>cols.forEach(s=>{
        const p=headPoint(P,s,y),a=Math.abs(s),ax=headW(y)*Math.min(1,a);
        pos.push(p[0],p[1],p[2]);
        if(k.gaunt)uv.push(.5+s*.05,y*1.24);else uv.push((tile%4+.5+Math.sign(s)*.496*sheetU(a))/4,1-((tile>>2)+1-(.004+.992*sheetV(y)))/2);
        // Soft occlusion that no lamp in the scene provides: sockets, beside the nose, under the chin and jaw.
        let o=1-.2*(a<1?gauss(ax-.026,.012)*gauss(y-.012,.012):0)-.14*(a<1?gauss(ax-.03,.01)*gauss(y+.05,.012):0)-.42*smooth(-.142,-.166,y)-.25*smooth(1,1.4,a)*smooth(-.03,-.1,y);
        if(k.gaunt&&a<1)o*=1-.72*gauss(y-MOUTH.y,.0032)*(1-smooth(.04,.056,ax))-.5*gauss(ax-EYE.x,.026)*gauss(y-.004,.013)-.6*gauss(ax-.0098,.006)*gauss(y+.0585,.0045);
        col.push(SKIN_K*o,SKIN_K*o*(.985-.03*(1-o)),SKIN_K*o*(.97-.05*(1-o)));
      }));
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){
        const a=j*n+i,b=a+1,c=a+n,d=c+1;
        if(j>0)idx.push(a,c,b);if(j<rows.length-2)idx.push(b,c,d);
      }
      return weld(sheetGeo(pos,uv,col,idx));
    });
  }
  function sheetGeo(pos,uv,col,idx){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
  // The plain patch of the skin sheet: (u, v) in 0..1 lands inside it.
  const plainUV=(u,v)=>[(3+.06+.88*(u-Math.floor(u)))/4,(.06+.88*(v-Math.floor(v)))/2];
  // Give a plain geometry the skin sheet's coordinates and tints. tint(x, y, z) scales the colour per vertex.
  function skinned(geo,tint,su=3,sv=3){
    const P=geo.attributes.position,uv=new Float32Array(P.count*2),col=new Float32Array(P.count*3);
    for(let i=0;i<P.count;i++){
      const x=P.getX(i),y=P.getY(i),z=P.getZ(i),t=tint?tint(x,y,z):1,m=Array.isArray(t)?t:[t,t,t],q=plainUV(.5+Math.max(-.49,Math.min(.49,(x+z)*su)),.5+Math.max(-.49,Math.min(.49,y*sv)));
      uv.set(q,i*2);col.set([SKIN_K*m[0],SKIN_K*m[1],SKIN_K*m[2]],i*3);
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('color',new T.BufferAttribute(col,3));return geo;
  }
  // An ear: a dished shell with a rolled rim, a bowl and a lobe.
  function earGeo(type,id=0){
    return shared('ear/'+type+id+LOD,()=>{
      const P=person(type,id),parts=[],na=LOD?7:14,nr=LOD?2:5,H=.043*P.ear;
      for(const s of sides){
        const pos=[],uv=[],col=[],idx=[];
        for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){
          const a=i/na*pi*2,r=j/nr,ca=Math.cos(a),sa=Math.sin(a);
          // Taller than wide, fuller at the top back, drawn in at the lobe.
          const up=sa*H*r*(sa<0?1.02:1),w=.0255*P.ear*(1-.3*smooth(0,-1,sa))*(1+.12*sa),back=-ca*w*r;
          const rim=gauss(r-.86,.13)*(1-.75*smooth(-.35,-.9,sa)),bowl=gauss(r-.28,.3)*gauss(sa+.12,.75);
          const out=.004*r+.0085*rim-.008*bowl+.0045*gauss(r-.58,.11)*smooth(-.2,.6,sa)*(1-rim);
          pos.push(s*out,up,back);uv.push(...plainUV(.3+.4*r,.5+.4*sa*r));
          const o=1-.62*bowl-.34*gauss(r-.7,.09)*(1-smooth(-.3,-.8,sa));col.push(SKIN_K*o*1.04,SKIN_K*o*.9,SKIN_K*o*.87);
        }
        const n=na+1;for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;s>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c);}
        const g=sheetGeo(pos,uv,col,idx),c=headPoint(P,s*1.03,-.014);
        // The front edge is sunk in the head; the back stands off it.
        parts.push([g,mat4([c[0]+s*.001,c[1],c[2]-.012],[.12,-s*.5,0])]);
      }
      return merge(parts);
    });
  }
  // With a hairline, the scalp under the hair is darkened, so that the hair thins out over it instead of over bare skin.
  function faceGeo(type,id=0,line){
    return shared('face/'+type+id+LOD+line,()=>{
      let g=headGeo(type,id);
      if(line){
        g=g.clone();const P=g.attributes.position,C=g.attributes.color,L=spline(hairlines[line]);
        for(let i=0;i<P.count;i++){
          const h=P.getY(i)-L(Math.abs(Math.atan2(P.getX(i),P.getZ(i)-SC[2]))),k=smooth(-.006,.012,h);
          C.setXYZ(i,C.getX(i)*(1-.42*k),C.getY(i)*(1-.47*k),C.getZ(i)*(1-.5*k));
        }
      }
      return LOD>1?g:merge([[g],[earGeo(type,id)]]);
    });
  }
  // The eyes: a curved patch each, cut to the lids, over the socket. White, iris, pupil and lashes are painted.
  function eyeGeo(type,id=0,iris=0){
    if(LOD>1)return null;
    return shared('eyes/'+type+id+iris+LOD,()=>{
      const P=person(type,id),nu=LOD?4:10,nv=LOD?2:4,pos=[],uv=[],col=[],idx=[];
      for(const s of sides){
        const o=pos.length/3;
        for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
          const u=-1.08+2.16*i/nu,t=j/nv,c=Math.max(-1,Math.min(1,u)),x=EYE.x+u*EYE.w,y=(lidUp(c)+.0011)*(1-t)+(lidLo(c)-.0006)*t;
          const p=headPoint(P,s*x/headW(y),y);
          // The ball is rounder than the skin over it, and sits just behind the lid's edge.
          const ball=.0021*(1-u*u)*Math.sin(pi*t);
          pos.push(p[0],p[1],p[2]+.0007+ball);uv.push((iris+.5+s*u*.46)/4,1-(.06+.88*((lidUp(0)+.0011-y)/(lidUp(0)-lidLo(0)+.0017))));col.push(1,1,1);
        }
        const n=nu+1;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*n+i,b=a+1,c=a+n,d=c+1;s>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c);}
      }
      return sheetGeo(pos,uv,col,idx);
    });
  }
  // ---------------------------------------------------------------- the painted sheet
  const SHEET=[{age:.15,beard:.12},{age:.4,beard:.75},{age:1,beard:.35},{f:1,age:.05},{f:1,age:.35,make:.5},{f:1,age:.9},{c:1,age:0}];
  function paintSkin(){
    return shared('skinsheet',()=>{
      const N=LITE?256:512,R=rng(4021),C1=cv(N*4,N*2,()=>{}),H1=cv(N*2,N,()=>{}),g=C1.getContext('2d'),h=H1.getContext('2d');
      const BASE='rgb(212,212,212)';
      g.fillStyle=BASE;g.fillRect(0,0,N*4,N*2);h.fillStyle='#808080';h.fillRect(0,0,N*2,N);
      const each=(t,fn)=>{
        const ox=(t%4)*N,oy=(t>>2)*N,px=(x,y)=>{const w=headW(y)||.001;return [ox+(.5+Math.sign(x)*.496*sheetU(Math.min(1.99,Math.abs(x)/w)))*N,oy+(1-(.004+.992*sheetV(y)))*N];};
        for(const [c,m] of [[g,1],[h,.5]]){c.save();c.scale(m,m);c.beginPath();c.rect(ox,oy,N,N);c.clip();}
        fn(px,ox,oy);g.restore();h.restore();
      };
      const S=N/512;   // brush sizes below are in pixels of a 512 sheet
      const blot=(c,p,rx,ry,col,a,rot=0)=>{   // a soft patch
        c.save();c.translate(p[0],p[1]);c.rotate(rot);c.scale(rx*S,ry*S);
        const q=c.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(${col},${a})`);q.addColorStop(.5,`rgba(${col},${a*.55})`);q.addColorStop(1,`rgba(${col},0)`);
        c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore();
      };
      const line=(c,pts,w,style)=>{c.strokeStyle=style;c.lineWidth=w*S;c.lineCap=c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();};
      const soft=(c,pts,w,col,a)=>{for(let i=0;i<4;i++)line(c,pts,w*(1.9-i*.45),`rgba(${col},${a*.34})`);};
      const span=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
      // Mottling and pores, over the whole sheet: no skin is one flat colour.
      g.globalCompositeOperation='multiply';
      for(let i=0;i<260;i++)blot(g,[R()*N*4,R()*N*2],18+R()*55,18+R()*55,R()<.55?'255,196,180':'222,214,190',.05+R()*.1);
      g.globalCompositeOperation='source-over';
      for(let i=0;i<5200;i++){const v=R();g.fillStyle=v<.6?`rgba(150,92,72,${.05+R()*.08})`:`rgba(255,244,232,${.05+R()*.07})`;const s=(.7+R()*1.3)*S;g.fillRect(R()*N*4,R()*N*2,s,s);}
      for(let i=0;i<9000;i++){h.fillStyle=R()<.62?`rgba(60,60,60,${.1+R()*.2})`:`rgba(190,190,190,${.08+R()*.14})`;const s=(.7+R()*.9)*S;h.fillRect(R()*N*2,R()*N,s,s);}
      SHEET.forEach((o,t)=>each(t,px=>{
        const {f,c:kid}=o,age=o.age,mir=[-1,1],mul=fn=>{g.globalCompositeOperation='multiply';fn();g.globalCompositeOperation='source-over';};
        mul(()=>{
          // Blood under the skin: cheeks, nose, ears' side, chin; yellower brow; cooler jaw on men; tired eyes.
          for(const s of mir){
            blot(g,px(s*.062,-.034),58,46,'255,150,132',f||kid?.22:.15);
            blot(g,px(s*.04,-.012),34,15,'205,158,160',.3+.35*age);
            blot(g,px(s*.027,.006),13,20,'196,140,128',.55);
            blot(g,px(s*.044,.0235),42,14,'216,170,150',.42);
          }
          blot(g,px(0,-.044),26,24,'255,156,136',.28);blot(g,px(0,.08),110,44,'255,236,206',.35);blot(g,px(0,-.144),34,22,'255,168,148',.3);
          // Shade where form turns under: below the nose, the lower lip, beside the wings.
          blot(g,px(0,-.0655),24,9,'150,96,80',.62);blot(g,px(0,-.1125),34,9,'178,120,100',.55);
          for(const s of mir){blot(g,px(s*.0285,-.056),9,13,'168,108,90',.55);blot(g,px(s*.036,-.093),9,9,'160,100,86',.45);}
          if(o.beard){
            blot(g,px(0,-.125),120,58,'150,146,150',.5*o.beard);for(const s of mir)blot(g,px(s*.07,-.105),52,58,'150,146,150',.55*o.beard);blot(g,px(0,-.0755),46,11,'150,146,150',.55*o.beard);
          }
        });
        // Lips: a shape with a bow above and a fuller roll below.
        const M=MOUTH,lw=M.w,top=u=>M.y+.0105*Math.pow(Math.max(0,1-Math.abs(u)**1.7),.85)*(1-.3*gauss(u,.13))*(f?1.12:1),bot=u=>M.y-.0135*Math.pow(Math.max(0,1-Math.abs(u)**2.2),.85)*(f?1.1:1),mid=u=>M.y+.0012*Math.abs(u)-.0006*gauss(u,.2);
        const lip=(a,b)=>{g.beginPath();span(-1,1,26,u=>px(u*lw,a(u))).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));span(1,-1,26,u=>px(u*lw,b(u))).forEach(p=>g.lineTo(...p));g.closePath();};
        mul(()=>{
          const col=o.make?'228,140,136':f?'238,176,166':kid?'244,186,174':'230,188,172';
          for(let i=0;i<3;i++){g.save();g.filter=`blur(${(2.4-i*.8)*S}px)`;g.fillStyle=`rgba(${col},${f?.5:.4})`;lip(top,bot);g.fill();g.restore();}
          g.save();g.filter=`blur(${1.6*S}px)`;g.fillStyle='rgba(206,150,142,.5)';lip(top,mid);g.fill();g.restore();
        });
        soft(g,span(-.96,.96,18,u=>px(u*lw,mid(u))),2.2,'70,26,22',.8);line(g,span(-.86,.86,18,u=>px(u*lw,mid(u))),1.3,'rgba(48,14,12,.75)');
        blot(g,px(0,M.y-.0075),26,5,'255,236,230',.2);
        for(let i=0;i<34;i++){const u=(R()*2-1)*.85,a=R()<.5?[top(u)-.0008,mid(u)+.001]:[mid(u)-.0012,bot(u)+.0015];line(h,[px(u*lw,a[0]),px(u*lw*1.02,a[1])],1,'rgba(70,70,70,.35)');}
        soft(h,span(-1,1,18,u=>px(u*lw,mid(u))),4,'20,20,20',.5);
        // Nostrils and the crease round each wing.
        for(const s of mir){
          g.save();g.filter=`blur(${1.3*S}px)`;g.fillStyle='rgba(46,18,14,.85)';const n=px(s*.0098,-.0592);g.beginPath();g.ellipse(n[0],n[1],7.6*S,3.5*S,s*-.35,0,7);g.fill();g.restore();
          const wing=span(-1.9,1.35,12,a=>px(s*(.0182+.0098*Math.cos(a)),-.0518+.0098*Math.sin(a)));
          soft(g,wing.slice(1),2,'120,64,50',.42);soft(h,wing,3.5,'30,30,30',.4);
          // The fold of the upper lid, the lashes' root, the lower rim.
          const lid=span(-1.04,1.04,20,u=>px(s*(EYE.x+u*EYE.w),lidUp(Math.max(-1,Math.min(1,u)))+.0052-.0012*u*u)),rim=span(-1.02,1.02,20,u=>px(s*(EYE.x+u*EYE.w),lidUp(Math.max(-1,Math.min(1,u)))+.0008)),low=span(-1,1,20,u=>px(s*(EYE.x+u*EYE.w),lidLo(u)-.0006));
          soft(g,lid,2.4,'112,62,48',.6);soft(h,lid,4,'24,24,24',.5);
          soft(g,rim,3.4,f?'34,16,14':'62,34,28',f?.9:.62);soft(g,low,2,'120,66,56',.5);
          if(f)for(let i=0;i<22;i++){const u=-.7+1.75*i/21,p=px(s*(EYE.x+u*EYE.w),lidUp(Math.min(1,u))+.0004),q=px(s*(EYE.x+(u+.12+.1*u)*EYE.w),lidUp(Math.min(1,u))+.0036+.0012*u);line(g,[p,q],1.1,'rgba(26,14,12,.7)');}
          if(o.make)mul(()=>blot(g,px(s*(EYE.x+.004),.0145),34,13,'150,100,96',.5));
          // Brows: single hairs, lying outwards along an arch.
          const by=u=>(f?.0305:.0275)+(f?.0062:.0052)*Math.sin(Math.min(1,u*1.12)*pi*.6)-(f?.0052:.0042)*Math.pow(u,2.6);
          for(let i=0;i<(f?170:330);i++){
            const u=Math.pow(R(),.85),half=(f?.0023:.0043)*(1-.72*Math.pow(u,1.6))*(.55+.45*smooth(0,.14,u)),v=(R()*2-1)*half,x=.0205+u*.0475,len=.0052+R()*.003;
            const p=px(s*x,by(u)+v),q=px(s*(x+len*(.75+.35*u)),by(u)+v+len*(.62-1.05*u)-(v>0?.0012:-.0008));
            line(g,[p,q],1.15,`rgba(${kid?'96,66,50':'62,40,30'},${(kid?.28:.36)+R()*.28})`);if(i%2)line(h,[p,q],1,'rgba(190,190,190,.5)');
          }
          // Lines that come with age: the fold by the mouth, crow's feet, under the eyes.
          const fold=span(0,1,10,k=>px(s*(.0265+.0185*k+.004*Math.sin(k*pi)),-.054-.043*k));
          soft(g,fold,3.4,'132,80,64',.07+.2*age);soft(h,fold,5,'40,40,40',.08+.25*age);
          const bag=span(-.9,.95,12,u=>px(s*(EYE.x+u*EYE.w*1.02),lidLo(u*.8)-.0075-.002*(1-u*u)));soft(g,bag,2.2,'132,86,76',.12+.3*age);soft(h,bag,4,'30,30,30',.12+.36*age);
          if(age>.5)for(const k of [-.5,.15,.8]){const cf=span(0,1,5,q=>px(s*(EYE.x+EYE.w*1.12+q*.017),EYE.y+k*.009*(.4+q)));soft(g,cf,1.4,'128,82,70',.14);soft(h,cf,3,'40,40,40',.2);}
        }
        if(age>.3)for(let i=0;i<3;i++){const fr=span(-1,1,18,u=>px(u*(.062-.008*i),.064+i*.0155+.003*Math.cos(u*3+i)));soft(g,fr,2,'140,92,76',.1*age+.02);soft(h,fr,5,'50,50,50',.16*age);}
        for(const s of mir)if(age>.3){const gl=span(0,1,4,q=>px(s*(.0085+.001*q),.027+.017*q));soft(g,gl,1.8,'132,84,70',.18*age);soft(h,gl,4,'40,40,40',.2*age);}
        // Stubble: short dark dots over the lip, chin, jaw and down the sideburns.
        if(o.beard)for(let i=0;i<9000*o.beard;i++){
          const x=(R()*2-1)*.098,ax=Math.abs(x),y=-.166+R()*.17,edge=ax<.03?-.0655:-.0655+(ax-.03)*.62-.018*gauss(ax-.045,.014);
          if(y>edge||(ax<MOUTH.w*.9&&y>-.111&&y<-.081)||(ax<.018&&y>-.12&&y<-.108&&R()<.6))continue;
          if(R()>smooth(edge,edge-.014,y))continue;const p=px(x,y),s=(.7+R()*.5)*S;g.fillStyle=`rgba(48,36,34,${.12+.24*R()})`;g.fillRect(p[0],p[1],s,s*1.3);
        }
        // Freckles and a mole or two.
        if(t===3||kid)for(let i=0;i<90;i++){const x=(R()+R()-1)*.085,p=px(x,-.018-.03*R()+.012*gauss(x,.02));blot(g,p,2.6,2.2,'150,84,58',.3+.25*R());}
        for(let i=0;i<3;i++)blot(g,px((R()*2-1)*.08,-.1+R()*.18),2.4,2.4,'84,44,34',.75);
      }));
      const map=tex(C1),nor=normalFrom(H1,LITE?1.6:3.2,false);
      for(const m of [map,nor]){m.wrapS=m.wrapT=T.ClampToEdgeWrapping;m.anisotropy=8;}
      return {map,nor};
    });
  }
  let CLOSE=false,MID=false;const near=()=>LOD||(CLOSE?-1:MID?.5:0);
  // The skin and the eyes of core/people.js: painted once (core/people-skin.js), worn in every complexion.
  function realSkin(color){
    if(typeof color!=='string')return color;
    const key='realskin'+color;
    if(!materials.has(key)){
      const s=shared('realsheet',()=>{const p=folk().paint.skin(LITE?1024:2048),map=tex(p.color),nor=normalFrom(p.height,LITE?1.2:2.2,false),rough=tex(p.rough,false);for(const m of [map,nor,rough]){m.wrapS=m.wrapT=T.ClampToEdgeWrapping;m.anisotropy=8;}return {map,nor,rough};});
      const m=std(color,.8,0,{map:s.map,normalMap:s.nor,normalScale:new T.Vector2(.24,.24),roughnessMap:s.rough,vertexColors:true});m.defines.NYC_SKIN=1;materials.set(key,m);
    }
    return materials.get(key);
  }
  // What two cowls leave open, on the undistorted head of core/people.js (units of 10 cm: eyes at y 7.3, x .31; ears at x .7; chin 6.15).
  // The captain's: open from the brows down between the cheek guards, and round the ears; a strap runs under the chin.
  function capCowl(x,y,z){
    const a=Math.abs(x),nose=.1*Math.max(0,1-a/.13),brow=7.5-.16*Math.max(0,1-a/.16)+.02*smooth(.2,.5,a)-nose,side=.53-.1*smooth(7.1,6.5,y)+.04*smooth(6.5,6.2,y);
    const open=Math.min(brow-y,side-a,z-.2),ear=1-Math.hypot((z-.45)/.24,(y-7.14)/.33);
    return Math.max(-.6,Math.min(-open,a>.55?-ear*.3:1,y-6.02+.35*smooth(.9,.3,z)));
  }
  // The devil's: down to the tip of the nose, over the cheeks and behind the jaw.
  function hornCowl(x,y,z){const a=Math.abs(x);return Math.min(y-(6.84+.14*smooth(.15,0,a)-.75*smooth(.42,.74,a)*smooth(.75,.2,z)),1);}
  function realEyes(){
    if(!materials.has('realeyes'))materials.set('realeyes',(()=>{const map=tex(folk().paint.eyes(LITE?128:256));map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=8;const m=std('#ffffff',.08,0,{map,vertexColors:true});m.envMapIntensity=1;return m;})());
    return materials.get('realeyes');
  }
  function skinMat(color){
    if(typeof color!=='string')return color;
    const key='skin'+color;
    if(!materials.has(key)){
      const s=paintSkin(),m=std(color,.5,0,{map:s.map,normalMap:s.nor,normalScale:new T.Vector2(.55,.55),vertexColors:true});
      m.defines.NYC_SKIN=1;materials.set(key,m);
    }
    return materials.get(key);
  }
  // Four pairs of eyes on one strip: brown, hazel, blue and dark.
  function eyeMat(){
    if(!materials.has('eyes'))materials.set('eyes',(()=>{
      const N=LITE?96:192,map=tex(cv(N*4,N,g=>{
        const R=rng(88);
        ['92,54,30','104,86,48','84,116,140','48,30,22'].forEach((c,k)=>{
          const ox=k*N,cx=ox+N/2,cy=N*.45,r=N*.185,E=2.5,S=N/192;
          g.save();g.beginPath();g.rect(ox,0,N,N);g.clip();
          const w=g.createLinearGradient(ox,0,ox+N,0);w.addColorStop(0,'#c49a90');w.addColorStop(.18,'#d9cec6');w.addColorStop(.5,'#ece6de');w.addColorStop(.82,'#d9cec6');w.addColorStop(1,'#c49a90');g.fillStyle=w;g.fillRect(ox,0,N,N);
          g.strokeStyle='rgba(170,60,50,.22)';g.lineWidth=S;for(let i=0;i<14;i++){const s=R()<.5?-1:1,y=N*(.25+R()*.5);g.beginPath();g.moveTo(cx+s*N*.5,y);g.quadraticCurveTo(cx+s*N*.4,y+(R()-.5)*20*S,cx+s*N*.31,y+(R()-.5)*26*S);g.stroke();}
          const q=g.createRadialGradient(cx,cy+r*.25,r*.2,cx,cy,r);q.addColorStop(0,`rgb(${c.split(',').map(v=>Math.min(255,v*1.75|0))})`);q.addColorStop(.62,`rgb(${c})`);q.addColorStop(.86,`rgb(${c.split(',').map(v=>v*.7|0)})`);q.addColorStop(1,'rgb(22,16,16)');
          g.fillStyle=q;g.save();g.translate(cx,cy);g.scale(1,E);g.translate(-cx,-cy);g.beginPath();g.ellipse(cx,cy,r,r,0,0,7);g.fill();
          for(let i=0;i<70;i++){const a=R()*7;g.strokeStyle=R()<.5?'rgba(255,240,210,.16)':'rgba(10,6,4,.22)';g.lineWidth=1.2*S;g.beginPath();g.moveTo(cx+Math.cos(a)*r*.42,cy+Math.sin(a)*r*.44);g.lineTo(cx+Math.cos(a)*r*.9,cy+Math.sin(a)*r*.94);g.stroke();}
          g.fillStyle='#070506';g.beginPath();g.ellipse(cx,cy,r*.4,r*.4,0,0,7);g.fill();g.restore();
          g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(cx+r*.34,cy-r*.62,r*.17,r*.36,0,0,7);g.fill();
          // The upper lid's shadow over the ball.
          const l=g.createLinearGradient(0,0,0,N);l.addColorStop(0,'rgba(24,10,8,.96)');l.addColorStop(.13,'rgba(40,20,16,.8)');l.addColorStop(.36,'rgba(60,34,30,.42)');l.addColorStop(.62,'rgba(70,40,34,0)');l.addColorStop(.9,'rgba(120,70,60,0)');l.addColorStop(1,'rgba(120,66,58,.8)');
          g.fillStyle=l;g.fillRect(ox,0,N,N);g.restore();
        });
      }));
      map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
      const m=std('#e4ddd0',.13,0,{map,vertexColors:true});m.envMapIntensity=.8;return m;
    })());
    return materials.get('eyes');
  }
  // ---------------------------------------------------------------- the body
  // Torso, sleeves and trousers are one surface: a distance field made of the trunk and the limbs as they are
  // posed, blended where they meet, with patches (torso, seat, arms, legs) laid on it by rays. Neighbouring
  // patches land on the same surface with the same normals, so a shoulder, an elbow or a hip shows no joint.
  // A figure is built with the patches of its rest pose, which bend with the joints (userData.flex, read by the
  // batcher in lib.js); once it stands still, settle() lays them again on the pose it ended in.
  const sminK=(a,b,k)=>{const h=k-Math.abs(a-b);return h>0?Math.min(a,b)-h*h/(4*k):Math.min(a,b);};
  const table=(fn,n=48)=>{const t=new Float32Array(n+2);for(let i=0;i<=n;i++)t[i]=fn(i/n);t[n+1]=t[n];return v=>{const x=(v<0?0:v>1?1:v)*n,i=x|0;return t[i]+(t[i+1]-t[i])*(x-i);};};
  // The trunk as a radius about its axis, sampled once per build.
  const TY0=-.13,TY1=.656,TZ=-.008,TA=56,TH=72;
  function trunkTable(B){
    return shared('trunktable/'+B.key,()=>{
      const shape=trunkShape(B),R=new Float32Array((TA+1)*(TH+1)),S=new Float32Array((TA+1)*(TH+1));
      for(let j=0;j<=TH;j++){
        const y=TY0+(TY1-TY0)*j/TH,pts=[];
        for(let i=0;i<=96;i++){const p=shape(i/96*pi*2,y);pts.push([Math.atan2(p[0],p[2]-TZ),Math.hypot(p[0],p[2]-TZ)]);}
        let k=0;
        for(let i=0;i<=TA;i++){
          const a=i/TA*pi*2,A=a>pi?a-2*pi:a;let best=null;
          for(let q=0;q<96;q++){const m=(k+q)%96;let a0=pts[m][0],a1=pts[m+1][0];if(a1<a0-pi)a1+=2*pi;let t=A;if(t<a0-1e-6)t+=2*pi;if(t<=a1+1e-6){best=pts[m][1]+(pts[m+1][1]-pts[m][1])*(a1-a0>1e-9?(t-a0)/(a1-a0):0);k=m;break;}}
          R[j*(TA+1)+i]=best==null?pts[0][1]:best;
        }
      }
      for(let j=0;j<=TH;j++)for(let i=0;i<=TA;i++){const a=R[Math.min(TH,j+1)*(TA+1)+i]-R[Math.max(0,j-1)*(TA+1)+i];S[j*(TA+1)+i]=1/Math.sqrt(1+(a/(2*(TY1-TY0)/TH))**2);}
      return {R,S};
    });
  }
  function trunkField(B,cloth){
    const {R,S}=trunkTable(B),A=cloth?cloth.trunk:0;
    return (x,y,z)=>{
      const v=y<TY0?0:y>TY1?TH:(y-TY0)/(TY1-TY0)*TH,j=Math.min(TH-1,v|0),fv=v-j;
      let a=Math.atan2(x,z-TZ);if(a<0)a+=2*pi;
      const u=a/(2*pi)*TA,i=Math.min(TA-1,u|0),fu=u-i,o=j*(TA+1)+i,p=o+TA+1;
      let r=(R[o]*(1-fu)+R[o+1]*fu)*(1-fv)+(R[p]*(1-fu)+R[p+1]*fu)*fv;
      const s=S[o]*(1-fv)+S[p]*fv,rho=Math.sqrt(x*x+(z-TZ)*(z-TZ));
      // Loose cloth gathers over the belt and hangs in soft folds from the chest.
      if(A&&y>.06&&y<.5){const w=smooth(.5,.2,y)*smooth(.06,.13,y);r+=A*w*(1.1+.75*Math.sin(a*5+y*11+1.3*Math.sin(y*17)));}
      let d=(rho-r)*s;
      if(y>TY1)d=Math.max(d,y-TY1);else if(y<TY0)d=Math.max(d,TY0-y);
      return d;
    };
  }
  const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vlen=a=>Math.hypot(a[0],a[1],a[2]),
    vcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vadd=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],vnorm=a=>{const l=vlen(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
  // Two bones and the frame that follows them round the joint.
  function limbPath(P,hint){
    const Y0=vnorm(vsub(P[1],P[0])),Y1=vnorm(vsub(P[2],P[1])),L0=vlen(vsub(P[1],P[0])),L1=vlen(vsub(P[2],P[1]));
    let Z0=vadd(hint,Y0,-vdot(hint,Y0));if(vlen(Z0)<.15)Z0=vadd([0,Y0[2]>0?1:-1,0],Y0,-Y0[1]*(Y0[2]>0?1:-1));Z0=vnorm(Z0);
    const c=vdot(Y0,Y1),ax=vcross(Y0,Y1),s=vlen(ax);let Z1=Z0;
    if(s>1e-5){const k=vnorm(ax),kd=vdot(k,Z0),kc=vcross(k,Z0);Z1=[0,1,2].map(i=>Z0[i]*c+kc[i]*s+k[i]*kd*(1-c));}
    // Which way the joint folds, seen from the limb: folds gather on that side.
    const inn=s>1e-3?vnorm(vsub(Y1,vadd([0,0,0],Y0,c))):Z0;
    return {P,Y:[Y0,Y1],Z:[Z0,Z1],X:[vcross(Y0,Z0),vcross(Y1,Z1)],L:[L0,L1],bend:Math.acos(Math.max(-1,Math.min(1,c))),inn};
  }
  // The inside of the thigh is flatter than the outside, so that daylight shows between the legs from high up.
  const inseam=(t,o)=>o<0?-.021*o*o*Math.exp(-(((t-.36)/.27)**2)):0;
  const limbForms={
    // Radii along a bone, and how much deeper than wide it is in front (f) and behind (b).
    armSkin:[{r:[[0,.079],[.16,.084],[.42,.0805],[.7,.071],[.9,.0625],[1,.061]],f:[[0,.02],[.45,.14],[.8,.02],[1,0]],b:[[0,.05],[.35,.12],[.75,.03],[1,.06]]},{r:[[0,.061],[.14,.069],[.3,.0685],[.6,.054],[.86,.042],[1,.0395]],f:[[0,0],[.25,.06],[.6,0],[1,-.12]],b:[[0,.05],[.25,.03],[.7,0],[1,-.12]]}],
    armCloth:[{r:[[0,.083],[.18,.087],[.45,.083],[.75,.077],[1,.0725]],f:[[0,.02],[.45,.08],[.9,0]],b:[[0,.04],[.4,.09],[1,.04]]},{r:[[0,.0725],[.2,.073],[.5,.0645],[.8,.055],[.95,.0525],[1,.0505]],f:[[0,0],[1,0]],b:[[0,.04],[.4,.02],[1,0]]}],
    legSkin:[{m:inseam,r:[[0,.094],[.14,.104],[.34,.104],[.6,.092],[.84,.075],[1,.0715]],f:[[0,.02],[.35,.09],[.7,.04],[1,.05]],b:[[0,.1],[.3,.06],[.75,.02],[1,-.03]]},{r:[[0,.0715],[.12,.0715],[.3,.0765],[.5,.069],[.76,.052],[.92,.0455],[1,.046]],f:[[0,.05],[.2,-.02],[1,0]],b:[[0,-.02],[.16,.07],[.34,.17],[.58,.08],[.85,.03],[1,.08]]}],
    legCloth:[{m:inseam,r:[[0,.099],[.14,.1075],[.36,.107],[.65,.098],[.88,.0885],[1,.086]],f:[[0,.02],[.35,.07],[.8,.02],[1,.03]],b:[[0,.09],[.3,.05],[.8,0],[1,0]]},{r:[[0,.086],[.25,.0845],[.55,.0785],[.85,.0745],[1,.0745]],f:[[0,.03],[.3,0],[1,.03]],b:[[0,0],[.25,.07],[.55,.05],[1,.05]]}]
  };
  // A giant's limbs carry their muscles as relief: m(t, how far outward, how far forward) in metres.
  const up2=v=>v>0?v*v:0;
  limbForms.armGiant=[{r:[[0,.118],[.18,.127],[.42,.114],[.7,.095],[.9,.084],[1,.083]],f:[[0,0],[1,0]],b:[[0,.03],[1,0]],
      m:(t,o,z)=>.016*gauss(t-.17,.2)*up2(.6+.4*o)-.013*gauss(t-.47-.12*Math.abs(z),.055)*smooth(-.2,.6,o)+.027*gauss(t-.62,.19)*up2(z)+.024*gauss(t-.52,.24)*up2(-z)-.009*gauss(z,.25)*smooth(.45,.6,t)*(1-smooth(.88,1,t))},
    {r:[[0,.083],[.15,.098],[.32,.099],[.6,.076],[.86,.056],[.95,.05],[1,.04]],f:[[0,0],[1,0]],b:[[0,.04],[1,0]],
      m:(t,o,z)=>.016*gauss(t-.17,.17)*up2(.72*o+.68*z)+.013*gauss(t-.26,.2)*up2(-.8*o+.5*z)+.009*gauss(t-.3,.25)*up2(-z)-.007*gauss(o-.05,.2)*smooth(-.1,.5,z)*gauss(t-.3,.3)+.005*gauss(o+.1,.16)*up2(z)*smooth(.55,.75,t)}];
  limbForms.legGiant=[{r:[[0,.118],[.14,.132],[.34,.132],[.6,.116],[.84,.095],[1,.089]],f:[[0,.02],[.35,.08],[.7,.05],[1,.05]],b:[[0,.1],[.3,.06],[.75,.03],[1,0]],
      m:(t,o,z)=>.014*gauss(t-.72,.13)*up2(-.7*o+.7*z)+.012*gauss(t-.55,.22)*up2(.75*o+.65*z)-.008*gauss(o,.18)*smooth(.2,.8,z)*gauss(t-.62,.2)},
    {r:[[0,.089],[.1,.089],[.3,.097],[.5,.088],[.76,.067],[.92,.058],[1,.052]],f:[[0,.06],[.2,0],[1,0]],b:[[0,0],[.16,.08],[.34,.16],[.58,.08],[.85,.03],[1,.08]],
      m:(t,o,z)=>.01*gauss(t-.3,.16)*up2(-.6*o-.8*z)+.007*gauss(t-.34,.18)*up2(.6*o-.8*z)-.007*gauss(o,.16)*smooth(.2,.8,-z)*gauss(t-.34,.2)+.006*gauss(t-.03,.09)*up2(z)}];
  // Armour: straight-sided plates that step down to the joints.
  limbForms.armPlate=[{r:[[0,.086],[.2,.09],[.5,.0845],[.78,.079],[.85,.07],[1,.0665]],f:[[0,0],[.45,.08],[.85,0]],b:[[0,.03],[.4,.07],[.85,0]]},{r:[[0,.0665],[.08,.068],[.13,.079],[.34,.081],[.62,.072],[.9,.062],[.96,.06],[1,.052]],f:[[0,0],[1,0]],b:[[0,0],[.25,.04],[.7,0]]}];
  limbForms.legPlate=[{r:[[0,.097],[.14,.108],[.36,.1065],[.66,.095],[.84,.087],[.9,.077],[1,.0755]],f:[[0,.02],[.35,.08],[.8,.03],[1,.03]],b:[[0,.09],[.3,.05],[.8,0],[1,0]]},{r:[[0,.0755],[.07,.0765],[.12,.0865],[.34,.089],[.6,.079],[.84,.064],[.95,.0585],[1.1,.058]],f:[[0,.05],[.2,.03],[1,.04]],b:[[0,0],[.16,.05],[.34,.11],[.6,.06],[1,.05]]}];
  // The nanotech suit follows the muscles under it.
  limbForms.armNano=[{r:[[0,.085],[.18,.09],[.42,.0845],[.7,.073],[.9,.066],[1,.065]],f:limbForms.armSkin[0].f,b:limbForms.armSkin[0].b},{r:[[0,.065],[.14,.0735],[.32,.075],[.6,.062],[.86,.052],[1,.05]],f:limbForms.armSkin[1].f,b:limbForms.armSkin[1].b}];
  limbForms.legNano=[{r:[[0,.097],[.14,.108],[.34,.107],[.6,.094],[.84,.079],[1,.075]],f:limbForms.legSkin[0].f,b:limbForms.legSkin[0].b},{r:[[0,.075],[.12,.0755],[.3,.082],[.5,.0755],[.76,.0595],[.9,.0545],[.97,.058],[1.06,.066],[1.14,.069]],f:limbForms.legSkin[1].f,b:limbForms.legSkin[1].b}];
  const formTab=n=>shared('form/'+n,()=>limbForms[n].map(q=>({r:table(spline(q.r)),f:table(spline(q.f)),b:table(spline(q.b)),m:q.m})));
  // Distance to a posed limb. `c` is how the garment behaves: {fold: metres, bulk}.
  function limbField(path,form,bulk,c,seed=0,side=1){
    const F=formTab(form),{P,Y,X,Z,L,bend,inn}=path,fold=c.fold||0,leg=form[0]==='l',kj=.03+.02*Math.min(1.5,bend);
    const arc=Math.min(1.2,.35+bend);
    const seg=(k,x,y,z)=>{
      const o=P[k],rx=x-o[0],ry=y-o[1],rz=z-o[2],Yk=Y[k],h=(rx*Yk[0]+ry*Yk[1]+rz*Yk[2])/L[k],t=h<0?0:h>1?(k?Math.min(h,1.35):1):h;
      const qx=rx-Yk[0]*t*L[k],qy=ry-Yk[1]*t*L[k],qz=rz-Yk[2]*t*L[k],d=Math.sqrt(qx*qx+qy*qy+qz*qz)||1e-6;
      const cz=(qx*Z[k][0]+qy*Z[k][1]+qz*Z[k][2])/d,cx=(qx*X[k][0]+qy*X[k][1]+qz*X[k][2])/d;
      let r=F[k].r(t)*bulk*(1+(cz>0?F[k].f(t):F[k].b(t))*cz*cz);
      if(F[k].m)r+=F[k].m(t,-side*cx,cz);
      if(fold&&!(c.to<k+t)){
        const s=k+t,j=Math.exp(-((s-1)*(s-1))/.075),ci=(qx*inn[0]+qy*inn[1]+qz*inn[2])/d;
        // Folds gather in the crook, run slantwise down the limb and stack up over the cuff or the shoe.
        r+=fold*(j*arc*(.35+.65*Math.max(0,ci))*1.5*Math.sin((s-1)*21+1.7*cx+seed)+.5*Math.sin(s*8.5+2.1*cx-1.3*cz+seed*1.7)*(.4+.6*smooth(.1,.5,s))
          +(leg?1.5:1.05)*smooth(1.56,1.86,s)*Math.sin(s*(leg?25:27)+1.4*cx+.8*cz+seed*2.3));
      }
      return d-r;
    };
    const f=(x,y,z)=>sminK(seg(0,x,y,z),seg(1,x,y,z),kj);
    // Where along the limb a point lies: 0 the root, 1 the joint, 2 the wrist or ankle.
    f.at=(x,y,z)=>{const o=P[0],h=((x-o[0])*Y[0][0]+(y-o[1])*Y[0][1]+(z-o[2])*Y[0][2])/L[0];if(h<.75)return h;const q=P[1],g=((x-q[0])*Y[1][0]+(y-q[1])*Y[1][1]+(z-q[2])*Y[1][2])/L[1];return g>.25?1+g:Math.max(.75,Math.min(1.25,(h+1+g)/2));};
    f.root=(x,y,z)=>{const o=P[0];return ((x-o[0])*Y[0][0]+(y-o[1])*Y[0][1]+(z-o[2])*Y[0][2])/L[0];};
    f.path=path;f.r=(s,cz)=>{const k=s<1?0:1,t=s-k;return F[k].r(t)*bulk*(1+(cz>0?F[k].f(t):F[k].b(t))*cz*cz);};
    return f;
  }
  // The whole figure as a field. `J` holds the joints in the trunk's frame: arms and legs as three points each
  // with a front hint. `spec` holds the build and what is worn.
  function bodyField(J,spec){
    const {B}=spec,trunk=trunkField(B,spec.top),arms=J.arms.map((a,i)=>limbField(limbPath(a.p,a.z),spec.armForm,spec.armBulk,spec.sleeve,i*2.1+spec.seed,i?1:-1)),
      legs=J.legs.map((a,i)=>limbField(limbPath(a.p,a.z),spec.legForm,spec.legBulk,spec.trouser,i*1.7+spec.seed+.6,i?1:-1));
    const ks=spec.shoulderK||.085,more=spec.extra?spec.extra(J):null;
    const top=(x,y,z)=>{
      let d=trunk(x,y,z);
      for(const a of arms){let e=a(x,y,z);if(e<d+.09){const t=a.root(x,y,z);if(t>.7)continue;e+=.2*smooth(.36,.7,t);d=sminK(d,e,ks*(1-smooth(.1,.55,t))+.005);}}
      return more?sminK(d,more(x,y,z),spec.extraK||.03):d;
    };
    const seat=(x,y,z)=>{
      let d=trunk(x,y,z)-(spec.bare?0:.006);const a=legs[0](x,y,z),b=legs[1](x,y,z),l=sminK(a,b,.022)+(B.giant?.12*smooth(.0,.09,y):0);
      const t=Math.min(1,Math.max(0,a<b?legs[0].root(x,y,z):legs[1].root(x,y,z)));
      return sminK(d,l,.055*(1-smooth(.1,.5,t))+.006);
    };
    const side=arms.map(a=>(x,y,z)=>{const d=trunk(x,y,z),e=a(x,y,z);let q=e<d+.09?sminK(d,e,ks*(1-smooth(.1,.55,a.root(x,y,z)))+.005):Math.min(d,e);return more?sminK(q,more(x,y,z),spec.extraK||.03):q;});
    const wrap=(x,y,z)=>y>.36?top(x,y,z):sminK(trunk(x,y,z),seat(x,y,z),.012);
    // Chest and hips of a suit without a belt: one surface.
    const flow=(x,y,z)=>{const t=smooth(.08,.3,y);return t<=0?seat(x,y,z):t>=1?top(x,y,z):seat(x,y,z)*(1-t)+top(x,y,z)*t;};
    // Which surface a point belongs to where a limb leaves the trunk: 0 the trunk's, 1 the limb's.
    const own=(l,c)=>smooth(-.02,.04,trunk(c[0],c[1],c[2])-l(c[0],c[1],c[2]));
    const all=(x,y,z)=>Math.min(top(x,y,z),seat(x,y,z));all.deep=B.giant;
    return {trunk,arms,legs,top,seat,side,wrap,flow,own,all};
  }
  // Lay one vertex on a field: from c along n, near radius r. Returns the distance; beyond `ext` it stays inside.
  function onField(F,c,n,r,ext,sink){
    const at=t=>F(c[0]+n[0]*t,c[1]+n[1]*t,c[2]+n[2]*t)+sink;
    let hi=r+ext,fh=at(hi);if(fh<=0)return hi;
    let lo=r*.35,fl=at(lo);if(fl>=0)return lo;
    // Regula falsi, halving the stale end: four or five looks are enough.
    let side=0,t=lo;
    for(let i=0;i<9;i++){t=(lo*fh-hi*fl)/(fh-fl);const f=at(t);if(Math.abs(f)<2e-4)break;if(f>0){hi=t;fh=f;if(side===1)fl*=.5;side=1;}else{lo=t;fl=f;if(side===-1)fh*=.5;side=-1;}}
    return t;
  }
  // Normals and soft occlusion of a finished patch, straight from the field.
  function finishPatch(pos,uv,idx,F,all,tint){
    const n=pos.length/3,nor=new Float32Array(n*3),col=new Float32Array(n*3),e=.0045;
    for(let i=0;i<n;i++){
      const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
      let nx=F(x+e,y,z)-F(x-e,y,z),ny=F(x,y+e,z)-F(x,y-e,z),nz=F(x,y,z+e)-F(x,y,z-e);const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=l;ny/=l;nz/=l;
      nor[i*3]=nx;nor[i*3+1]=ny;nor[i*3+2]=nz;
      const under=all.deep?Math.min(0,all(x,y,z)):0,a=(all(x+nx*.028,y+ny*.028,z+nz*.028)-under)/.028,b=(all(x+nx*.075,y+ny*.075,z+nz*.075)-under)/.075;
      let o=clamp01(.5*Math.min(1,Math.max(0,a))+.5*Math.min(1,Math.max(0,b)));o=.36+.64*o;
      const t=tint?tint(x,y,z,i):1;
      if(Array.isArray(t)){col[i*3]=o*t[0];col[i*3+1]=o*t[1];col[i*3+2]=o*t[2];}else col[i*3]=col[i*3+1]=col[i*3+2]=o*t;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(idx);return g;
  }
  // How an edge dips to one side: a point there, a slight rise opposite.
  const dipTo=o=>o>0?Math.pow(o,1.6):.4*o;
  // Rings along the limb: [from, to] in limb units. Closed at either end on request.
  function limbPatch(body,limb,F,s0,s1,rings,around,{ext=.03,sink,cap0=false,cap1=false,region=0,tint,skin=false,band=0,dome=0,lip=0,rag=0,slant=0,arc,webbed,pad,vee,taper=0}={}){
    const {P,Y,X,Z,L}=limb.path,pos=[],uv=[],idx=[],cols=around+1;
    const centre=s=>{
      const b=.16,A=s<=1?vadd(P[0],Y[0],s*L[0]):vadd(P[1],Y[1],(s-1)*L[1]);if(Math.abs(s-1)>=b)return [A,s<1?0:1];
      const p=vadd(P[0],Y[0],(1-b)*L[0]),q=vadd(P[1],Y[1],b*L[1]),t=(s-1+b)/(2*b),u=1-t;return [[0,1,2].map(i=>u*u*p[i]+2*u*t*P[1][i]+t*t*q[i]),t];
    };
    const a0=i=>arc?arc[0]+(arc[1]-arc[0])*i/around:i/around*pi*2+pi;
    const ring=(S,squash=1,lift=0,tip=0,torn=0)=>{
      let s=S,[c,t]=centre(s),k=s>1-.16&&s<1+.16?t:s<1?0:1;const x=vnorm(vadd(vadd([0,0,0],X[0],1-k),X[1],k)),z=vnorm(vadd(vadd([0,0,0],Z[0],1-k),Z[1],k));
      for(let i=0;i<=around;i++){
        if(slant){s=S+slant*Math.sin(a0(i))*(1-(S-s0)/(s1-s0));[c,t]=centre(s);}
        if(vee){s=S+vee[0]*dipTo(Math.cos(a0(i)-vee[1]))*clamp01((S-s0)/(s1-s0));[c,t]=centre(s);}
        // A torn hem: tongues of cloth of uneven length.
        if(torn){const q=i%around;s=S+torn*(.5*Math.sin(q*2.4+S*9)+.35*Math.sin(q*5.3+1)+.3*(q%2?1:-1)*Math.sin(q*1.7+2));[c,t]=centre(s);}
        const o=pad?clamp01((S-s0)/(s1-s0)):0,a=a0(i)+(pad?(arc[0]+arc[1])/2-a0(i):0)*(pad===2?1-Math.min(1,.02+2*(1-Math.abs(2*o-1))):.42*Math.pow(o,1.8)+.25*Math.pow(1-o,3)),sn=Math.sin(a),cs=Math.cos(a),cb=Math.cos(tip),sb=Math.sin(tip),n=[0,1,2].map(q=>(x[q]*sn+z[q]*cs)*cb-Y[0][q]*sb),r=limb.r(Math.max(0,Math.min(2.3,s)),cs);
        const d=onField(F,c,n,r,ext,(sink?sink(vadd(c,n,r+.004)):0)+lift*(pad===1?Math.pow(Math.max(0,1-(2*i/around-1)**2),.6)*Math.pow(Math.max(0,1-(2*(S-s0)/(s1-s0)-1)**2),.45):1))*squash*(taper?1-taper*smooth(.06,.4,s):1);
        pos.push(c[0]+n[0]*d,c[1]+n[1]*d,c[2]+n[2]*d);
        const v=clamp01(s/2.12);uv.push(...(skin?plainUV(.08+.8*i/around,.08+.84*v):[region+.004+.242*i/around,(webbed?1.045+.05*tip:.99)-.98*v]));
      }
    };
    if(cap0)ring(s0,.02);
    for(let i=0;i<dome;i++)ring(0,1,0,pi/2*(1-i/dome));
    if(band&&!rag)ring(s0,1,band);
    for(let j=0;j<=rings;j++)ring(s0+(s1-s0)*j/rings,1,-band*(rag?Math.min(1,j/2):1)-(rag&&j===rings?.007:0),0,rag&&j===rings?rag:0);
    if(!rag&&(band||lip))ring(s1,1,(band||lip)+.001);
    if(cap1){ring(s1-.012,.72);ring(s1-.05,.3);}
    const rows=pos.length/3/cols;
    for(let j=0;j<rows-1;j++)for(let i=0;i<around;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,b,c,b,d,c);}
    return finishPatch(pos,uv,idx,F,body.all,tint);
  }
  // Rows round the trunk between two heights, from the top down.
  function trunkPatch(body,B,F,y0,y1,rows,around,{off=0,ext=.05,sink,region=.5,tint,flare=0,open=0,dip=0,close=false,hem=false,lean=0,tuck=null}={}){
    const shape=trunkShape(B),pos=[],uv=[],idx=[],cols=around+1,G=off?(x,y,z)=>F(x,y,z)-off:F;
    for(let j=0;j<=rows;j++){
      const v=j/rows,yv=y1+(y0-y1)*(y1>.55?Math.pow(v,1.25):v),row=[];
      for(let i=0;i<=around;i++){
        const th=open?open+(i/around)*(2*pi-2*open):i/around*pi*2+pi,y=yv-(dip?dip*Math.max(0,.4+.6*Math.cos(th))**2*(y1-y0<.1?1:(1-v)**3):0),q=shape(th,Math.max(-.124,y)),up=B.giant&&y1>.55?.2*smooth(.36,.5,y)*(1-smooth(.56,.64,y)):0,n=vnorm([q[0],up,q[2]-TZ]),r=Math.max(.02,Math.hypot(q[0],up,q[2]-TZ)),c=[0,y-up,TZ+lean*smooth(.52,.72,y)];   // a giant's shoulders are level: the rays climb to meet them
        const d=onField(G,c,n,r,ext+off,sink?sink(vadd(c,n,r+.01)):0)+flare*v*v;
        row.push({n,r,d,y:y-up,u:0,z:c[2]});uv.push(region+.5*(open?th/(2*pi):i/around),1-clamp01((.66-y)/.8));
      }
      if(hem&&row.some(p=>p.d>p.r+off+.045)){
        // A hem over a raised thigh rides up it, and hangs across from there rather than following the leg round.
        const near=k=>open?row[Math.max(0,Math.min(around,k))]:row[(k+around)%around],spread=(key,n)=>{for(let q=0;q<n;q++){const was=row.map((p,k)=>Math.max(p[key],(near(k-1)[key]+near(k+1)[key])/2));row.forEach((p,k)=>{p[key]=was[k];});}};
        for(const p of row)p.u=.55*Math.max(0,p.d-p.r-off-.03);
        spread('u',6);
        for(const p of row){p.y+=p.u;p.d=Math.max(p.d-p.u,onField(G,[0,p.y,TZ],p.n,p.r,ext+off,0)+flare*v*v);}
        spread('d',10);
      }
      // An edge turns under: a waistband in to the body beneath it (tuck), a hem to its own thickness. Neither shows its inside.
      const lip=top=>row.forEach((p,i)=>{const d=top?Math.min(p.d,onField(tuck,[0,p.y,p.z],p.n,p.r,ext,.012)):p.d-.05;pos.push(p.n[0]*d,p.y+p.n[1]*d+(top?-.004:.012),p.z+p.n[2]*d);uv.push(uv[uv.length-(cols-i)*2-i*2],uv[uv.length-(cols-i)*2-i*2+1]);});
      if(tuck&&!j&&LOD<2)lip(true);
      for(const p of row)pos.push(p.n[0]*p.d,p.y+p.n[1]*p.d,p.z+p.n[2]*p.d);
      if(j===rows&&LOD<2&&(hem||tuck&&!close))lip(!hem);
    }
    if(LOD<2)rows+=+!!tuck+ +(hem||!!tuck&&!close);
    if(B.giant)for(let i=0;i<=around;i++)for(let j=1,l=0;j<=rows;j++){const a=((j-1)*cols+i)*3,b=(j*cols+i)*3;l+=Math.hypot(pos[a]-pos[b],pos[a+1]-pos[b+1],pos[a+2]-pos[b+2]);uv[(j*cols+i)*2+1]=uv[i*2+1]-l*1.25;}
    if(close)for(let i=0,o=rows*cols;i<=around;i++){pos.push(pos[(o+i)*3]*.02,y0+.02,TZ);uv.push(uv[(o+i)*2],uv[(o+i)*2+1]);}
    for(let j=0;j<rows+(close?1:0);j++)for(let i=0;i<around;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,c,b,b,c,d);}
    const g=finishPatch(pos,uv,idx,G,body.all,tint);return g;
  }
  // ---------------------------------------------------------------- hair
  // Hair is a shell over the scalp with locks laid on it, both drawn with one sheet of painted strands: ragged at
  // the root end (the hairline), solid in the middle, ragged again at the tips. It grows from a whorl at the back
  // of the crown; phi runs round that whorl from the forehead, q from the whorl (0) to the hairline (1).
  // The hairline is [|angle from the front|, y] round the head: a soft corner at the temples, sideburns in front
  // of the ears, round the ear, the nape.
  const hairlines={
    m:[[0,.098],[.2,.1],[.42,.107],[.6,.107],[.75,.097],[.88,.08],[1.0,.064],[1.1,.044],[1.2,.014],[1.28,-.024],[1.36,-.03],[1.43,-.002],[1.5,.026],[1.72,.034],[1.98,.002],[2.3,-.052],[2.7,-.078],[pi,-.09]],
    f:[[0,.1],[.3,.1],[.55,.095],[.78,.079],[1.0,.06],[1.14,.034],[1.26,-.002],[1.36,-.012],[1.46,.018],[1.72,.032],[1.98,-.002],[2.35,-.06],[pi,-.092]],
    high:[[0,.11],[.35,.112],[.6,.105],[.85,.08],[1.08,.052],[1.24,.0],[1.34,-.024],[1.42,.0],[1.5,.026],[1.72,.036],[1.98,.0],[2.35,-.055],[pi,-.085]]
  };
  const PART=.62;
  // t: depth of the shell (phi, q); side/back: how closely the sides and nape are cut; flow: the way locks lie, as
  // [round, outwards] per step; locks: [count, length, width, lift off the head at the tip].
  const front=phi=>Math.max(0,Math.cos(phi)),wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const hairStyles={
    crew:{t:(f,q)=>.0065+.005*front(f)*gauss(q-.6,.35),line:'m',side:.62,back:.5,flow:f=>[.15,1],locks:[46,.022,.012,.0015]},
    short:{t:(f,q)=>.0105+.014*front(f)*gauss(q-.68,.34),line:'m',side:.66,back:.5,flow:f=>[.55+.3*Math.sin(f),1-.9*front(f)*.9],locks:[74,.05,.016,.005]},
    side:{t:(f,q)=>.0115+.017*front(f+.25)*gauss(q-.7,.36)+.005*gauss(wrapA(f-PART+.45),.4),line:'m',side:.62,back:.5,part:.8,flow:f=>{const d=wrapA(f-PART);return [d<0?-1.5:.8,d<0?-.25*front(f):.6];},locks:[78,.075,.017,.004]},
    swept:{t:(f,q)=>.0115+.024*front(f)*gauss(q-.74,.34),line:'m',side:.66,back:.45,flow:f=>[-.5*front(f)+.25*Math.sin(f),1-2.05*front(f)],locks:[80,.075,.018,.006]},
    messy:{t:(f,q)=>.0155+.011*front(f)*gauss(q-.65,.4)+.004*Math.sin(f*7+q*9)*Math.sin(f*5-q*13+1),line:'m',side:.45,back:.35,flow:(f,r)=>[(r()-.5)*2.4,1-.8*r()],locks:[120,.055,.017,.013]},
    crop:{t:(f,q)=>.0105+.005*Math.sin(f*9+q*11)*Math.sin(f*6-q*15+2),line:'m',side:.4,back:.4,flow:(f,r)=>[(r()-.5)*1.6,1],locks:[80,.034,.016,.008]},
    curly:{t:(f,q)=>.026*(1-.25*q)+.0065*Math.sin(f*13+q*8)*Math.sin(f*7-q*21+2)+.003*Math.sin(f*23+q*31),line:'m',side:.3,back:.2,curl:1,flow:(f,r)=>[(r()-.5)*5,(r()-.5)*4],locks:[90,.034,.02,.008]},
    long:{t:(f,q)=>.012+.004*gauss(q-.4,.4),line:'f',part:.75,fall:{len:.4,wave:.019,width:.021},flow:f=>[wrapA(f-PART)<0?-1.2:1,.5],locks:[0]},
    wavy:{t:(f,q)=>.015+.004*gauss(q-.4,.4),line:'f',part:.75,fall:{len:.2,wave:.03,width:.026},flow:f=>[wrapA(f-PART)<0?-1.2:1,.5],locks:[0]},
    slick:{t:(f,q)=>.0085+.006*gauss(q-.6,.4),line:'high',fall:{len:.27,wave:.011,width:.01,from:1.5},flow:f=>[Math.sin(f)*.7,1-2.05*front(f)],locks:[70,.1,.016,.002]},
    ponytail:{t:(f,q)=>.0085,line:'f',tail:true,flow:f=>[Math.sin(f)*.8,1-2*front(f)],locks:[44,.1,.014,.0015]},
    get lank(){return this.long;},
    get mane(){return this.slick;},
    bun:{t:(f,q)=>.0085,line:'f',bun:true,flow:f=>[Math.sin(f)*.8,1-2*front(f)],locks:[44,.1,.014,.0015]},
    bald:null
  };
  // The bare skull along a ray from inside the head.
  const SC=[0,.004,-.032],TILT=.46;
  function skullOut(P,d){
    let lo=.04,hi=.27;
    for(let i=0;i<15;i++){
      const t=(lo+hi)/2,y=SC[1]+d[1]*t,x=Math.abs(d[0]*t)/P.w,z=SC[2]+d[2]*t;let out=P.real?y>=P.R.crown||Math.hypot(x,z-P.R.z)>P.R.at(y,Math.atan2(x,z-P.R.z)):y>=HTOP||y<=HBOT;
      if(!out&&!P.real){const w=headW(y),zf=rF(-y),zb=rB(-y),zc=(zf+zb)/2,n=z>zc?2.2:2.15;out=Math.pow(x/w,n)+Math.pow(Math.abs(z-zc)/((zf-zb)/2),n)>1;}
      if(out)hi=t;else lo=t;
    }
    return [SC[0]+d[0]*lo,SC[1]+d[1]*lo,SC[2]+d[2]*lo];
  }
  function scalp(type,id,lineName){
    return shared('scalp/'+type+id+lineName,()=>{
      const P=person(type,id),line=spline(hairlines[lineName]),A=[0,Math.cos(TILT),-Math.sin(TILT)],F=[0,Math.sin(TILT),Math.cos(TILT)];
      const at=(phi,th)=>{const s=Math.sin(th),c=Math.cos(th),f=Math.cos(phi)*s,x=Math.sin(phi)*s,d=[x,A[1]*c+F[1]*f,A[2]*c+F[2]*f];return [skullOut(P,d),d];};
      const over=p=>p[1]-line(Math.abs(Math.atan2(p[0],p[2]-SC[2])));
      const E=[],N=96;
      for(let i=0;i<=N;i++){
        const phi=i/N*2*pi;let lo=.3,hi=2.7;for(let k=1;k<=30;k++){const t=.3+k*.08;if(over(at(phi,t)[0])<0){hi=t;lo=t-.08;break;}}
        for(let k=0;k<10;k++){const m=(lo+hi)/2;if(over(at(phi,m)[0])<0)hi=m;else lo=m;}E.push(lo);
      }
      const edge=phi=>{let v=phi/(2*pi);v=(v-Math.floor(v))*N;const i=Math.min(N-1,v|0);return E[i]+(E[i+1]-E[i])*(v-i);};
      return {P,edge,at:(phi,q,t=0)=>{const [p,d]=at(phi,q*edge(phi));return t?[p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t]:p;},dir:(phi,q)=>at(phi,q*edge(phi))[1]};
    });
  }
  // A lock: a ribbon along points, bowed across, facing away from the head. v runs from solid (.5) to ragged (1).
  function lock(out,pts,ups,width,shade,u0,v0=.04,v1=1,across=2){
    const {pos,uv,col,idx,nor}=out,o=pos.length/3,n=pts.length;
    for(let i=0;i<n;i++){
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],tg=vnorm(vsub(b,a)),up=vnorm(vadd(ups[i],tg,-vdot(ups[i],tg))),sd=vcross(tg,up),t=i/(n-1),w=width*(1-.45*t*t)*(.75+.5*Math.min(1,t*4)*.5);
      for(let k=0;k<=across;k++){
        const e=k/across*2-1,p=vadd(vadd(pts[i],sd,e*w/2),up,-e*e*w*.2),m=vnorm(vadd(vnorm(ups[i]),sd,e*.3));
        pos.push(p[0],p[1],p[2]);nor.push(m[0],m[1],m[2]);uv.push(u0+(k/across)*width*7,v0+(v1-v0)*t);const s=HAIR_K*shade*(.8+.25*t);col.push(s,s,s);
      }
    }
    const c=across+1;for(let j=0;j<n-1;j++)for(let i=0;i<across;i++){const a=o+j*c+i,b=a+1,q=a+c,d=q+1;idx.push(a,b,q,b,d,q);}
  }
  function hairGeo(type,style,id=0){
    return shared('hair/'+type+id+style+LOD,()=>{
      const S=hairStyles[style],C=scalp(type,id,S.line),R=rng(style.length*97+seedOf(id)*31+type.charCodeAt(0)),parts=[];
      const depth=(phi,q)=>{
        const p=C.dir(phi,q),sn=Math.abs(p[0]),bk=Math.max(0,-p[2]);let t=S.t(wrapA(phi),q);
        t*=1-(S.side||0)*smooth(.45,.95,q)*sn*sn;t*=1-(S.back||0)*smooth(.55,1,q)*bk;
        if(S.part)t*=1-.6*S.part*gauss(wrapA(phi-PART),.05)*smooth(.12,.35,q)*(1-smooth(.96,1,q));
        return t;
      };
      const nu=[40,16,9][LOD],nv=[9,5,3][LOD],t0=depth(0,.02);
      const pos=[],uv=[],col=[],idx=[],cols=nu+1;
      for(let j=0;j<=nv;j++){
        const q=1-Math.pow(1-j/nv,1.35);
        for(let i=0;i<=nu;i++){
          const phi=i/nu*2*pi,k=smooth(0,.2,q);let t=t0+(depth(phi,q)-t0)*k;
          // Thin at the edge, so that hair grows out of the skin instead of ending on it.
          t=Math.max(.0011,t*(1-.86*smooth(.86,1,q)))+.0012;
          const p=C.at(phi,Math.max(.0004,q),t);pos.push(p[0],p[1],p[2]);
          uv.push(i/nu*7+(S.curl?.35*Math.sin(q*17+i):0),LOD>1?.3:.5-.485*Math.pow(q,1.5)*(S.fall?1:1));
          const s=HAIR_K*(.92-.3*smooth(.8,1,q)*(p[2]<.03?1:.35)-(S.part?.42*gauss(wrapA(phi-PART),.045)*smooth(.1,.3,q):0));col.push(s,s,s);
        }
      }
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;if(j)idx.push(a,c,b);idx.push(b,c,d);}
      parts.push([weld(sheetGeo(pos,uv,col,idx))]);
      const L={pos:[],uv:[],col:[],idx:[],nor:[]};
      if(S.locks[0]&&!LOD){
        const [n,len,width,lift]=S.locks,N=LITE?n*.55|0:n;
        for(let i=0;i<N;i++){
          let phi=i<N*.5?(R()-.5)*2.2:R()*2*pi,q=i<N*.5?.45+.5*R():.15+.72*Math.sqrt(R());
          const fl=S.flow(wrapA(phi),R),l=len*(.65+.7*R()),pts=[],ups=[],steps=4,wob=(R()-.5)*.8;
          for(let k=0;k<=steps;k++){
            const t=k/steps,qq=Math.max(.03,Math.min(1.02,q)),d=C.dir(phi,qq);
            pts.push(C.at(phi,qq,depth(phi,Math.min(.9,qq))-.003+.0055*Math.min(1,t*2.5)+lift*t*t*(.4+R()*.3)));ups.push(d);
            const m=Math.hypot(fl[0],fl[1])||1,step=l/steps/.14;
            phi+=(fl[0]/m+wob*.15*(k-1))*step/Math.max(.45,Math.sin(qq*C.edge(phi)));q+=fl[1]/m*step/C.edge(phi);
          }
          lock(L,pts,ups,width*(.7+.6*R()),.86+.28*R(),R()*7);
        }
      }
      if(S.fall){
        // Long hair: one curtain from the parting round the back, with separate waves lying on it.
        const {len,wave,width,from=0}=S.fall,edge0=from?null:spline([[-.42,1.14],[-.25,1.1],[-.12,1.05],[-.02,1.03],[.04,.93],[.08,.72],[.112,.42],[.14,.15]]);
        const P=C.P,rad=(a,y,k)=>{
          // The hair hangs from the widest part of the head and closes in on the neck and shoulders.
          const yy=Math.max(-.03,y),w=P.real?P.W(yy):headW(yy)*P.w,zf=P.real?P.F(yy):rF(-yy),zb=P.real?P.K(yy):rB(-yy),zc=(zf+zb)/2,s=Math.sin(a),c=Math.cos(a),e=2/2.2;
          const dn=smooth(-.02,-.2,y),o=.0145+width*smooth(.08,-.06,y)+.012*dn-.012*smooth(-.2,-.42,y)+k;
          return [(w+o)*spow(s,e)*(1-.06*dn),y,zc+((zf-zb)/2+o)*spow(c,e)*(1-.12*dn)-.006*dn];
        };
        const sideAt=(i,n)=>i/n*2-1,topY=from?.02:.142;
        const nu=[34,16,8][LOD],nv=[12,6,3][LOD],pos=[],uv=[],col=[],idx=[],cols=nu+1;
        const curtain=(u,v,k=0,ph=0)=>{
          // u: -1 at the figure's right front edge, through the back, to 1 at the left front edge.
          const drop=(topY+len*(1-.1*Math.abs(u)))*v,y=topY-drop+.0,a0=from||edge0(y),side=u<0?-1:1,a=side*(pi-(pi-a0)*Math.abs(u));
          const wv=wave*smooth(.05,-.12,y)*Math.sin(y*25+a*2.2+ph),t=.0035*Math.sin(a*11+ph)*smooth(.1,-.05,y);
          const p=rad(a+wv*2.2,y,k+t+wv*.6-.02*smooth(.13+.05*Math.sin(a*9)+.03*Math.sin(a*17+1),0,v));if(y<-.24)p[2]+=.02*smooth(-.24,-.42,y)*(p[2]>-.03?1:-.4);return p;
        };
        for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
          const u=sideAt(i,nu),v=Math.pow(j/nv,.9),p=curtain(u,v);pos.push(p[0],p[1],p[2]);
          uv.push(i/nu*9,.5+.485*Math.pow(v,2.2)*(LOD>1?.5:1));const s=HAIR_K*(.95-.28*smooth(.35,.75,v)*(1-smooth(.8,1,v)*.4)-.25*smooth(.8,1,Math.abs(u))*smooth(.2,.5,v));col.push(s,s,s);
        }
        for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,b,c,b,d,c);}
        parts.push([sheetGeo(pos,uv,col,idx)]);
        if(!LOD)for(let i=0,n=LITE?12:26;i<n;i++){
          const u=i<8?(i%2?1:-1)*(.99-.05*(i>>1)):R()*1.8-.9,ph=R()*6,pts=[],ups=[],v0=.01+(i<14?.03:.2)*R(),v1=.86+.16*R();
          for(let k=0;k<=9;k++){const v=v0+(v1-v0)*k/9,p=curtain(u+.02*Math.sin(k+ph),v,.0045*Math.min(1,k),ph);pts.push(p);ups.push([p[0],.02*(1-v),p[2]+.03]);}
          lock(L,pts,ups,.03+.02*R(),.9+.28*R(),R()*7);
        }
      }
      if(L.idx.length){const g=sheetGeo(L.pos,L.uv,L.col,L.idx);g.setAttribute('normal',new T.Float32BufferAttribute(L.nor,3));parts.push([g]);}
      const strand=(geo,sh=1,ru=3,v0=.52,v1=.98)=>{const U=geo.attributes.uv,c=new Float32Array(U.count*3).fill(HAIR_K*sh);for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*ru,v0+(v1-v0)*U.getY(i));geo.setAttribute('color',new T.BufferAttribute(c,3));return geo;};
      if(S.tail){
        parts.push([strand(sweep([[0,.05,-.158],[0,.04,-.2],[0,-.03,-.235],[0,-.13,-.232],[0,-.23,-.205],[0,-.29,-.18]],t=>.018+.022*Math.sin(Math.min(1,t*1.5)*pi*.75)*(1-.55*t),LOD?5:9,{start:true}))]);
        parts.push([strand(new T.TorusGeometry(.018,.007,5,10),.4,1,.3,.4),mat4([0,.047,-.172],[.3,0,0])]);
      }
      if(S.bun)parts.push([strand(new T.SphereGeometry(1,LOD?8:16,LOD?6:10),.9,4,.3,.6),mat4([0,.085,-.158],[1.1,0,0],[.05,.04,.05])]);
      return merge(parts);
    });
  }
  // Beards: 'full', 'short' and the trimmed circle round the mouth ('goatee'). The mouth is left free.
  function beardGeo(type,style,id=0){
    return shared('beard/'+type+id+style+LOD,()=>{
      const P=person(type,id),goat=style==='goatee',full=style==='full',thick=full?.0135:goat?.003:.0042,pos=[],uv=[],col=[],idx=[];
      const xs=[0,.012,.024,.034,.042,.05,.06,.072,.084,.094,1],smax=goat?.42:1.2;
      const top=goat?spline([[0,-.114],[.16,-.113],[.28,-.104],[.35,-.09],[.42,-.088]]):spline([[0,-.1125],[.2,-.111],[.36,-.1],[.43,-.086],[.55,-.071],[.72,-.053],[.9,-.02],[1.05,.012],[1.2,.02]]);
      const bottom=goat?spline([[0,-.157],[.14,-.155],[.27,-.139],[.36,-.116],[.42,-.1]]):s=>-.166+.03*smooth(.8,1.2,Math.abs(s));
      const grid2=(nu,nv,f)=>{const o=pos.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const [p,u,v,s]=f(i/nu*2-1,j/nv);pos.push(...p);uv.push(u,v);col.push(HAIR_K*s,HAIR_K*s,HAIR_K*s);}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d);}};
      grid2(LOD?12:goat?20:34,LOD?4:8,(e,v)=>{
        const s=e*smax,a=Math.abs(s),y0=top(a),y1=bottom(a),y=y0+(y1-y0)*v,p=headPoint(P,s,y),edge=1-smooth(.9,1,Math.abs(e)),t=thick*smooth(0,.3,v)*(.35+.65*edge)*(1+(full?.9*gauss(s,.3)*v:0))+.0012,l=Math.hypot(p[0],p[1]*.8+.03,p[2]+.02)||1;
        const w=headW(Math.max(-.12,y));
        return [[p[0]+p[0]/l*t,p[1]+(p[1]*.8+.03)/l*t-(full?.006*v:0),p[2]+(p[2]+.02)/l*t],s*w*9,Math.min(.5,.02+.75*v*(.3+.7*edge)),.9-.25*v];
      });
      grid2(LOD?6:14,LOD?2:4,(e,w)=>{const v=goat?.55+(w-.55)*(1-.75*Math.abs(e)**5):w;
        // Moustache, parted under the nose and falling past the corners of the mouth.
        const x=e*.043,ax=Math.abs(x),y=(-.0685-.2*Math.pow(Math.max(0,ax-.02),1.1)*(goat?1.5:1.2))*(1-v)+(-.083-.62*Math.pow(Math.max(0,ax-.017),1.08))*v,p=P.real?[x,y,P.front(x,y)]:headPoint(P,x/headW(y),y),t=(full?.0062:goat?.003:.0042)*Math.sin(pi*Math.min(1,.15+v*.75))*(1-(goat?.95:.5)*e**4)*(1-.35*gauss(x,.004));
        return [[p[0],p[1],p[2]+t+.0009],x*12+.4*v*Math.sign(x),.03+.5*v*(1-e**6),.85];
      });
      return sheetGeo(pos,uv,col,idx);
    });
  }
  // Painted strands: colour and cover in one sheet, their relief in another.
  function hairMat(color){
    const key='hair'+color;
    if(materials.has(key))return materials.get(key);
    const s=shared('strands',()=>{
      const W=LITE?256:512,H=W/2,r=rng(77),C1=cv(W,H,()=>{}),H1=cv(W,H,()=>{}),g=C1.getContext('2d'),h=H1.getContext('2d');
      h.fillStyle='#555';h.fillRect(0,0,W,H);
      const n=W*1.15|0,wrap=(fn,x)=>{fn(x);if(x<10)fn(x+W);if(x>W-10)fn(x-W);};
      for(let i=0;i<n*3;i++){
        const layer=i/(n*3),x=r()*W,clump=.5+.5*Math.sin(x/W*pi*2*9+1.3*Math.sin(x/W*pi*2*4)),v=(.38+.2*layer+.2*(r()-.5))*(.84+.26*clump)*255|0,w=1+r()*1.5;
        // Canvas y runs from the tips (0) to the roots (H).
        const root=H*(1-.1*Math.pow(r(),.7)*(.35+.65*(1-clump))*(layer<.4?1.15:.9)),tip=H*.3*Math.pow(r(),1.2)*(.4+.6*(1-clump)),lean=(r()-.5)*7;
        wrap(X=>{for(const [c,s] of [[g,`rgb(${v},${v*.985|0},${v*.96|0})`],[h,`rgb(${v*1.25|0},${v*1.25|0},${v*1.25|0})`]]){c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.moveTo(X,root);c.quadraticCurveTo(X+lean,H*.5,X+lean*.3,tip);c.stroke();}},x);
      }
      const t=tex(C1),nm=normalFrom(H1,2.6);for(const m of [t,nm]){m.wrapS=T.RepeatWrapping;m.wrapT=T.ClampToEdgeWrapping;m.anisotropy=8;}
      return {map:t,nor:nm};
    });
    const m=std(color,.62,0,{map:s.map,normalMap:s.nor,normalScale:new T.Vector2(.8,.8),vertexColors:true,alphaTest:.42});
    m.side=T.DoubleSide;m.shadowSide=T.BackSide;m.defines.NYC_HAIR=1;materials.set(key,m);return m;
  }

  // The locks of core/people-hair.js: the same shading as the older strands, on a sheet of finer hairs.
  function lockMat(color){
    const key='locks'+color;
    if(!materials.has(key)){
      const s=shared('locks',()=>{const p=folk().paint.hair(LITE?512:1024),map=tex(p.color),nor=normalFrom(p.height,1.6,false);for(const m of [map,nor]){m.wrapS=m.wrapT=T.ClampToEdgeWrapping;m.anisotropy=8;}return {map,nor};});
      const m=std(color,.6,0,{map:s.map,normalMap:s.nor,normalScale:new T.Vector2(.6,.6),vertexColors:true,alphaTest:.36});
      m.side=T.DoubleSide;m.shadowSide=T.BackSide;m.defines.NYC_HAIR=1;materials.set(key,m);
    }
    return materials.get(key);
  }

  // ---------------------------------------------------------------- cloth
  // Creases for the laid garments: one sheet, a quarter each for sleeve and trouser leg, half for the torso.
  function creases(kind){
    // Two sheets do for everything: soft goods (cloth, denim) and hides (leather, stretch).
    kind=kind==='leather'||kind==='tight'?'leather':'cloth';
    return shared('creases/'+kind,()=>{
      const S=LITE?1:2,W=512*S,H=256*S,r=rng(311),soft=kind==='leather'?.85:1;
      const c=cv(W,H,()=>{}),g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,W,H);
      const fold=(x0,x1,pts,w,a)=>{   // a soft ridge with its valley beside it, clipped to its panel
        g.save();g.beginPath();g.rect(x0*W,0,(x1-x0)*W,H);g.clip();g.lineCap='round';
        for(const [d,col] of [[w*.55,'0,0,0'],[-w*.45,'255,255,255']])for(let i=0;i<5;i++){g.strokeStyle=`rgba(${col},${a*soft*.16})`;g.lineWidth=w*S*(1.5-i*.27);g.beginPath();pts.forEach(([x,y],k)=>{const X=(x0+x*(x1-x0))*W,Y=y*H+d*S;k?g.lineTo(X,Y):g.moveTo(X,Y);});g.stroke();}
        g.restore();
      };
      const bow=(x,y,l,tilt,sag)=>Array.from({length:9},(_,i)=>{const t=i/8-.5;return [x+l*t,y+tilt*t+sag*(1-4*t*t)];});
      // Sleeve and leg: y 0 at the top, .47 the elbow or knee, .94 the cuff or hem; x .5 in front.
      for(const [x0,x1,leg] of [[0,.25,0],[.25,.5,1]]){
        for(let i=0;i<26;i++){const y=.47+(r()-.5)*.24;fold(x0,x1,bow((leg?0:.5)+(r()-.5)*.5+(r()<.5&&leg?1:0),y,.35+r()*.35,(r()-.5)*.09,(r()-.5)*.03),4+r()*4,.8-2*Math.abs(y-.47));}
        for(let i=0;i<16;i++)fold(x0,x1,bow(r(),.05+r()*.35,.25+r()*.3,(r()<.5?-1:1)*(.08+r()*.12),.01),5+r()*5,.42);
        for(let i=0;i<18;i++)fold(x0,x1,bow(r(),.78+r()*.17,.3+r()*.45,(r()-.5)*.08,(r()-.3)*.02),3+r()*4,leg?.75:.5);
        // The seam down the back of the sleeve, the outside of the leg.
        fold(x0,x1,[[leg?.25:.97,0],[leg?.25:.97,1]],1.6,.8);if(leg)fold(x0,x1,[[.75,0],[.75,1]],1.6,.8);
      }
      // Torso: drag lines from the armpits, soft drapes to the waist, gathers above the belt. x 0 is the back, .5 the front.
      for(const x of [.25,.75])for(let i=0;i<15;i++){const s=r()<.5?-1:1,l=.12+r()*.2;fold(.5,1,bow(x+s*(.02+l*.45),.25+r()*.2,l,s*(.1+r()*.26),(r()-.5)*.03),3+r()*8,.16+.2*r());}
      // Long soft folds that hang from the chest and turn with the waist.
      for(let i=0;i<14;i++){const x=r(),y=.4+r()*.2,l=.2+r()*.25,d=(r()-.5)*.12;fold(.5,1,[[x,y],[x+d*.3,y+l*.35],[x+d*.8,y+l*.7],[x+d,y+l]],7+r()*9,.16+.14*r());}
      for(let i=0;i<22;i++)fold(.5,1,bow(r(),.62+r()*.13,.1+r()*.14,(r()-.5)*.09,(r()-.5)*.02),4+r()*4,.55);
      for(let i=0;i<12;i++){const x=r();fold(.5,1,[[x,.36],[x+.015*(r()-.5),.46],[x+.04*(r()-.5),.58]],5+r()*5,.32);}
      for(const x of [.25,.75])fold(.5,1,[[x,.3],[x,1]],1.4,.6);
      // Weave: a breath of grain, so the cloth never looks moulded.
      const im=g.getImageData(0,0,W,H),d=im.data,gr=kind==='leather'?14:7;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4,n=(r()-.5)*gr;d[o]=d[o+1]=d[o+2]=Math.max(0,Math.min(255,d[o]+n));}
      g.putImageData(im,0,0);
      const t=normalFrom(c,(kind==='leather'?2.7:3.2)*(LITE?.6:1),false);t.anisotropy=8;return t;
    });
  }
  // The laid version of a garment's material: the same colour and finish, with creases instead of a tiled weave.
  function cloth(m,kind='cloth'){
    m=material(m);
    if(m.type!=='MeshStandardMaterial'||m.map||m.isMeshBasicMaterial)return m;
    const key='laid'+m.uuid+kind;
    if(!materials.has(key)){
      const c=m.clone();c.bumpMap=null;c.bumpScale=1;c.normalMap=creases(kind);c.normalScale=new T.Vector2(.62,.62);c.vertexColors=true;c.defines={...c.defines,NYC_CLOTH:{denim:2,tight:3,leather:4}[kind]||1};
      if(kind==='cloth'||kind==='denim'){c.roughness=.86;c.metalness=0;}else{c.normalScale.multiplyScalar(kind==='tight'?.8:1.1);}
      materials.set(key,c);
    }
    return materials.get(key);
  }
  // ---------------------------------------------------------------- laying a figure's body
  // fig.rig.laid lists its patches; each is drawn in the frame of the joint it hangs from.
  const PATCH={ // [rows, around] by level of detail
    torso:[[17,34],[9,18],[5,10]],seat:[[8,30],[4,16],[3,10]],upper:[[11,15],[5,8],[3,6]],fore:[[10,15],[4,8],[3,6]],thigh:[[10,17],[5,9],[3,6]],shin:[[11,17],[5,9],[3,6]],band:[[3,34],[2,18],[1,10]]
  };
  const GIANT={torso:[[40,56],[18,26],[8,14]],upper:[[15,24],[7,12],[3,8]],fore:[[14,24],[6,12],[3,8]],thigh:[[12,24],[6,12],[3,8]],shin:[[14,24],[7,12],[3,8]]};
  const PLATES={torso:[[26,40],[12,20],[6,12]],upper:[[10,18],[5,10],[3,7]],fore:[[11,18],[5,10],[3,7]],thigh:[[10,20],[5,10],[3,7]],shin:[[12,20],[6,10],[3,7]]};
  function layPatch(p,body,spec,B){
    const g=layPatch0(p,body,spec,B);
    if(B.nano){
      // Its sleeves and legs are painted once, the outside to one hand: the other limb wears them mirrored.
      const x0=/upper|cap|fore/.test(p.k)||p.limb==='arm'?0:/thigh|shin/.test(p.k)||p.limb==='leg'?.25:-1,U=g.attributes.uv;
      if(p.i&&x0>=0)for(let i=0;i<U.count;i++)U.setX(i,2*x0+.25-U.getX(i));
    }else if(B.armor){const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setY(i,.5+.5*U.getY(i));}   // the body's half of the panel sheet
    return g;
  }
  // The skirt of a coat: it hangs from the widest part of the hips and rides over whatever the legs do.
  // `open`: half the gap at the front in radians; `len`: how far below the waist it ends.
  function skirtPatch(body,{open=.3,len=.4,y0=.125,flare=.16,wave=.011,arc,trim}){
    const nu=[34,16,10][LOD],nv=[13,7,4][LOD],R=[],F=(x,y,z)=>Math.min(body.all(x,y,z),body.trunk(x,y,z));
    const turn=i=>2*pi-open-(2*pi-2*open)*i/nu,fell=j=>y0-(len+y0)*j/nv;
    const reach=(a,y)=>{const x=Math.sin(a),z=Math.cos(a);let t=.62;while(t>.06&&F(x*t,y,TZ+z*t)>0)t-=.02;let lo=t,hi=t+.02;for(let i=0;i<5;i++){const c=(lo+hi)/2;if(F(x*c,y,TZ+z*c)>0)hi=c;else lo=c;}return hi;};
    // How far out the body is at each point; each point also clears what lies between it and its neighbours.
    const key=[open,len,y0,LOD].join(),far=(body.skirts||(body.skirts={}))[key]||(body.skirts[key]=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>reach(turn(i),fell(j)))));
    const clear=(i,j)=>{let b=far[j][i];if(fell(j)>-.02)return b;for(let q=-1;q<2;q++)for(let e=-1;e<2;e++){const n=far[j+q]&&far[j+q][i+e];if(n)b=Math.max(b,n-(LOD?.004:.01));}return b;};
    const g=grid(nu,nv,(u,v)=>{
      const j=Math.round(v*nv),i=Math.round(u*nu),a=turn(i),y=fell(j),b=clear(i,j)+.004+.009*smooth(0,.14,y0-y);
      const fall=Math.max(0,-.05-y),q=R[i]=j?Math.max(b,Math.min(R[i]+flare*(len+y0)/nv*(.5+.5*smooth(0,.1,fall)),b+.16)):b,w=wave*smooth(.02,.22,fall)*(1+Math.sin(a*9+.6));
      return [Math.sin(a)*(q+w),y,TZ+Math.cos(a)*(q+w)];
    });
    const P=g.attributes.position;
    if(trim)return merge([0,nu].map(i=>[new T.TubeGeometry(K.curve(Array.from({length:nv+1},(_,j)=>{const k=j*(nu+1)+i;return [P.getX(k),P.getY(k),P.getZ(k)];})),LOD?6:16,.0055,4)]));
    // A strip that lies on the skirt, such as the end of a sash: from where to where across it, and how far down.
    if(arc){
      const m=Math.ceil(nv*arc[2]),i0=Math.round(arc[0]*nu),n=Math.max(1,Math.round(arc[1]*nu)-i0);
      return grid(n,m,(u,v)=>{const k=Math.round(v*m)*(nu+1)+i0+Math.round(u*n),x=P.getX(k),z=P.getZ(k)-TZ,l=1+.009/Math.hypot(x,z);return [x*l,P.getY(k),TZ+z*l];});
    }
    const bill=P.clone();
    for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),v=clamp01((y0-y)/(len+y0)),k=v*v*.043;bill.setXYZ(i,x+k*.4,y+k*.2,z-k*(z>TZ?0:1+.45*Math.cos(12*x)));}
    g.morphAttributes.position=[bill];return g;
  }
  function layPatch0(p,body,spec,B){
    if(p.k==='skirt')return skirtPatch(body,p);
    const [rows,around]=((B.giant&&GIANT[p.k])||(B.armor&&PLATES[p.k])||PATCH[p.k]||PATCH.band)[LOD],skin=p.skin,i=p.i;
    const tc=p.tint,G=B.giant,over=v=>G?.02*smooth(.5,.95,v):v;
    // Where one patch disappears under its neighbour it sinks a few millimetres, so the two never fight.
    if(p.k==='torso')return trunkPatch(body,B,spec.bare?body.wrap:B.nano?body.flow:body.top,p.y0??.02,p.y1??.64,rows,around,{ext:B.giant?.16:.045,lean:B.lean,dip:p.dip,sink:c=>G?.02*smooth(.8,1,Math.max(body.own(body.arms[0],c),body.own(body.arms[1],c))):.0035*(p.seam||1)*Math.max(body.own(body.arms[0],c),body.own(body.arms[1],c)),tint:tc});
    if(p.k==='seat')return trunkPatch(body,B,body.seat,-.125,B.nano?.06:.093,rows,B.nano?PLATES.torso[LOD][1]:around,{ext:B.giant?.15:.075,close:true,tuck:G||B.nano||B.armor?null:body.top,sink:c=>(G?smooth(-.03,-.08,c[1]):.007)*over(Math.max(body.own(body.legs[0],c),body.own(body.legs[1],c))),tint:tc});
    if(p.k==='band')return trunkPatch(body,B,body.wrap,p.y0,p.y1,Math.max(1,Math.round((p.rows||rows)*(p.y0<.02&&!LOD?1.5:1)/(p.rows?1<<LOD:1))),around,{off:p.off,flare:p.flare||0,open:p.open||0,ext:p.y0<.02?.26:.09,hem:p.y0<.02,dip:p.dip,tuck:G||B.nano||B.armor||p.open||p.flare?null:body.top,tint:tc});
    if(p.k==='upper')return limbPatch(body,body.arms[i],body.side[i],0,1.0,rows,around,{ext:.03,region:0,skin,dome:[4,2,1][LOD],webbed:p.webbed,sink:c=>G?.02*smooth(.12,.55,1-body.own(body.arms[i],c)):.0035*(p.seam||1)*(1-body.own(body.arms[i],c)),tint:tc});
    if(p.k==='cap')return limbPatch(body,body.arms[i],body.side[i],0,p.s1||.2,[3,2,1][LOD]*(p.s1?2:1),(p.s1?[18,10,6]:[15,8,6])[LOD],{ext:.034+(p.off||0),dome:[4,2,1][LOD],webbed:p.webbed,lip:p.off||.0045,vee:p.vee,taper:p.taper,sink:c=>-(p.off||.0045)+.006*(p.off?2.5:1)*(1-body.own(body.arms[i],c)),tint:tc});
    if(p.k==='fore')return limbPatch(body,body.arms[i],body.side[i],1,p.end||1.985,rows,around,{region:0,skin,cap1:!skin,tint:tc});
    if(p.k==='cuff'){const leg=p.limb==='leg',L=leg?body.legs[i]:body.arms[i],near=p.s0<.6;return limbPatch(body,L,near&&!p.arc?(leg?body.seat:body.side[i]):L,p.s0,p.s1,p.pad===2?[4,4,2][LOD]:p.pad?[10,5,3][LOD]:Math.max(1,Math.ceil((p.s1-p.s0)*[9,5,3][LOD])),(p.pad===2?[4,3,2]:p.pad?[14,7,4]:p.arc?[7,4,3]:p.rag?[36,18,8]:B.armor?[20,10,7]:leg?[18,9,6]:[15,8,6])[LOD],{ext:.04,rag:p.rag,slant:p.slant,arc:p.arc,pad:p.pad,region:leg?.25:0,band:p.off,tint:tc});}
    if(p.k==='thigh')return limbPatch(body,body.legs[i],body.seat,G?.04:.1,1,rows,around,{ext:.035,region:.25,skin,sink:c=>(G?1:.006)*over(1-body.own(body.legs[i],c)),tint:tc});
    return limbPatch(body,body.legs[i],body.legs[i],1,p.end||2.04,rows,around,{region:.25,skin,cap1:p.hem,vee:p.vee,tint:tc});
  }
  const _im=new T.Matrix4(),_v3=new T.Vector3();
  // The joints of a posed figure, in its trunk's frame.
  function jointsOf(rig){
    rig.trunk.updateWorldMatrix(true,true);_im.copy(rig.trunk.matrixWorld).invert();
    const at=o=>_v3.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_im).toArray();
    const front=o=>{const e=_mm.multiplyMatrices(_im,o.matrixWorld).elements;return vnorm([e[8],e[9],e[10]]);};
    return {arms:rig.arms.map(a=>({p:[at(a.shoulder),at(a.elbow),at(a.hand)],z:[0,0,1]})),legs:rig.legs.map((h,i)=>({p:[at(h),at(rig.knees[i]),at(rig.feet[i])],z:front(h)}))};
  }
  const _mm=new T.Matrix4();
  function layBody(rig,J,own){
    const {spec,build:B}=rig,was=LOD;LOD=rig.lod;
    const body=bodyField(J,spec);
    for(const p of rig.laid){
      if(own){
        const g=layPatch(p,body,spec,B);
        _mm.copy(p.m.parent.matrixWorld).invert().multiply(rig.trunk.matrixWorld);g.applyMatrix4(_mm);
        if(p.own)p.m.geometry.dispose();p.m.geometry=g;p.own=true;
      }else p.m.geometry=shared(['rest',rig.restKey,p.k,p.i,LOD,p.y0,p.y1,p.off,p.flare,p.open,p.dip,p.skin,p.hem,p.end,p.seam,p.s0,p.s1,p.limb,p.slant,p.arc,p.webbed,p.pad,p.vee,p.len,p.wave,p.trim].join('/'),()=>layPatch(p,body,spec,B));
    }
    LOD=was;
  }
  // Scenes recolour a figure by putting other materials on it. A plain colour (or a copy, which three.js strips of
  // its defines) is worn as skin, hair or cloth again: the part's own material in the new colour and finish.
  function refit(rig){
    const parts=[...rig.laid,...rig.levels].map(p=>p.m),face=rig.levels.find(l=>l.m.parent===rig.head&&(l.m.userData.kit.defines||{}).NYC_SKIN);
    for(const o of parts){
      const was=o.userData.kit,now=o.material,D=was.defines||{};
      if(now===was||!was.vertexColors||now.type!=='MeshStandardMaterial'||now.transparent||Object.keys(now.userData).length||now.onBeforeCompile!==T.Material.prototype.onBeforeCompile)continue;
      if(now.map&&now.map!==was.map||now.metalness>.5||now.emissive.getHex()){o.userData.wide=!!(now.map||now.normalMap||now.bumpMap);continue;}
      const key=['refit',was.uuid,now.color.getHexString(),now.roughness,now.metalness].join('/');
      if(!materials.has(key)){
        const c=was.clone();c.defines={...D};c.color.copy(now.color);
        if(!D.NYC_SKIN&&!D.NYC_HAIR&&!was.map){c.roughness=now.roughness;c.metalness=now.metalness;}
        materials.set(key,c);
      }
      o.material=o.userData.kit=materials.get(key);
    }
    // Hair painted the colour of the face is a shaved head.
    if(face)for(const o of parts)if((o.userData.kit.defines||{}).NYC_HAIR&&o.material.color.getHex()===face.m.material.color.getHex())o.visible=false;
  }
  // Lay a figure's skin and clothes on the pose it stands in. For stills: call it once the pose is final.
  // `close`: large on the screen, so its face and hands are drawn finer still.
  const LEVEL=new WeakMap(),NECK=new WeakMap();   // NECK: the skin of a head of core/people.js => what a collar needs of its neck
  function settle(fig,lod,live,close){
    const rig=fig.rig;if(!rig||!rig.levels||rig.settled)return fig;
    // A head or a hand that a scene has taken over from another figure is drawn as finely as the rest of this one.
    fig.traverse(o=>{const l=LEVEL.get(o);if(l&&!rig.levels.includes(l))rig.levels.push(l);});
    if(close!==undefined)rig.close=close;
    if(!live||!lod)refit(rig);   // drawn one by one, the ones too far off to show it keep their plain colours
    if(lod!==undefined&&lod!==rig.lod){
      const was=LOD;LOD=rig.lod=lod;for(const l of rig.levels)if(!l.turns)l.m.geometry=l.make();LOD=was;
    }
    if(!rig.laid.length)for(const o of rig.plugs)o.visible=false;
    // Heads and hands of core/people.js: the neck runs from the shoulders to the head as it is held now.
    if(rig.levels.some(l=>l.turns)){const was=LOD;LOD=rig.lod;CLOSE=!!rig.close;MID=!!rig.mid;for(const l of rig.levels)if(l.turns||MID&&l.hand)l.m.geometry=l.make();LOD=was;CLOSE=MID=false;
      // Short hair lies on the skull, which casts the same shadow: only near heads, and hair that hangs clear of the head, are drawn into the sun's map a second time.
      if(rig.lod||rig.mid)for(const l of rig.levels)if(l.hair&&window.PEOPLE.hugs(l.hair))l.m.castShadow=false;}
    if(rig.laid.length){fig.updateWorldMatrix(true,true);layBody(rig,jointsOf(rig),true);for(const o of rig.plugs)o.visible=false;}
    // A scene's own patterned cloth repeats over a limb, where the sheets of this file cover the figure once.
    for(const p of rig.laid)if(p.m.userData.wide){const U=p.m.geometry.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*4,U.getY(i)*2.2);}
    // Buttons, cords and clasps nobody can see from here.
    if(rig.lod)fig.traverse(o=>{
      if(!o.isMesh||o.userData.keepSmall)return;const g=o.geometry;if(!g.attributes.position.count)return;if(!g.boundingSphere)g.computeBoundingSphere();
      if(g.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)<.011*rig.lod)o.visible=false;
    });
    if(rig.model&&window.RIGGED){
      fig.updateWorldMatrix(true,true);const J=jointsOf(rig),_i=new T.Matrix4().copy(rig.trunk.matrixWorld).invert(),rel=o=>new T.Matrix4().multiplyMatrices(_i,o.matrixWorld);
      for(const o of rig.own)o.visible=false;
      rig.trunk.add(...window.RIGGED.lay(rig.model,{arms:J.arms.map(a=>a.p),legs:J.legs.map(l=>l.p),head:rel(rig.head),palms:rig.arms.map(a=>rel(a.palm)),soles:rig.feet.map(rel)}));
    }
    rig.settled=true;return fig;
  }
  // How large a figure's head is drawn on a 1000 px high screen: in the still's own view, or, at half the weight,
  // from the closest its orbit allows. Phones on the lite look count it smaller.
  function size(S,fig,at){
    const C=S.cam,rig=fig.rig;if(!C||!C.p||!C.t||!rig.head)return null;
    const p=C.p.isVector3?C.p:_c1.fromArray(C.p),t=C.t.isVector3?C.t:_c2.fromArray(C.t),k=1000/(2*Math.tan((C.fov||50)*pi/360)),h=.33*Math.abs(rig.head.getWorldScale(_c3).y);
    if(at)_v3.set(at[0],at[1],at[2]);else rig.head.getWorldPosition(_v3);
    const d=_v3.distanceTo(p),reach=p.distanceTo(t),near=S.orbit&&S.orbit.dist?S.orbit.dist[0]:.8,close=Math.max(d*near*.8,d-(1-near)*reach,.4);
    _c3.subVectors(t,p).normalize();
    const ahead=_v3.sub(p).dot(_c3)/d>.45;rig.ahead=ahead;
    return Math.max(ahead?h*k/d:0,.5*h*k/close)/(LITE?1.9:1);
  }
  // Settles every figure under root (or in a list) that take() accepts: fine detail for the few largest in view,
  // less for those behind them, least for the far crowd.
  const FINE=LITE?8:16,CLOSEST=LITE?2:6,_c1=new T.Vector3(),_c2=new T.Vector3(),_c3=new T.Vector3();
  // Figures drawn one by one put their colours in the vertices, so that parts of one finish draw together whatever
  // their colour, across a whole crowd. People too far off to show a weave, a pore or a strand wear one matt finish.
  // The finishes are each scene's own, as scenes patch the materials they hold.
  const SHEETS=['map','bumpMap','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap'];
  function pool(S,fig,far){
    const kept=S._figFinish||(S._figFinish=new Map()),c=new T.Color();
    fig.traverse(o=>{
      const m=o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.material,g=o.geometry,D=m&&m.defines||{},ours=D.NYC_SKIN||D.NYC_HAIR;
      if(!m||m.type!=='MeshStandardMaterial'||m.transparent||m.emissive.getHex()||Object.values(m.userData).some(v=>typeof v==='object')||
        !(m.onBeforeCompile===T.Material.prototype.onBeforeCompile||m.onBeforeCompile.batchSafe)||g.morphAttributes.position||!g.attributes.normal||!g.attributes.position.count)return;
      const dull=far&&m.metalness<.5&&(ours||!m.map&&!m.alphaTest),sheets=SHEETS.filter(k=>m[k]),P=g.attributes.position,U=g.attributes.uv;
      if(!dull&&sheets.length&&!U)return;
      const patch=m.customProgramCacheKey()+JSON.stringify(m.userData),key=patch+(dull?'far':[Math.round(m.roughness*10),Math.round(m.metalness*5),m.side,+m.flatShading,m.envMapIntensity,m.bumpScale,m.normalScale.x,m.alphaTest,m.shadowSide,JSON.stringify(D),...SHEETS.map(k=>m[k]?m[k].uuid:'')].join('/'));
      if(!kept.has(key)){
        const n=dull?K.mat({roughness:.8,side:T.DoubleSide}):m.clone();if(!dull&&m.defines)n.defines={...D};
        n.color.set('#ffffff');n.vertexColors=true;Object.assign(n.userData,m.userData);
        if(m.onBeforeCompile.batchSafe){n.onBeforeCompile=m.onBeforeCompile;n.customProgramCacheKey=m.customProgramCacheKey;}
        kept.set(key,n);
      }
      const col=new Float32Array(P.count*3),paint=dull&&shade(m,g),C=m.vertexColors&&g.attributes.color,out=new T.BufferGeometry();
      for(let i=0;i<P.count;i++){c.copy(m.color);if(paint)paint(i,c);else if(C)c.setRGB(c.r*C.getX(i),c.g*C.getY(i),c.b*C.getZ(i));c.toArray(col,i*3);}
      out.setAttribute('position',P);out.setAttribute('normal',g.attributes.normal);out.setAttribute('color',new T.BufferAttribute(col,3));
      if(!dull&&sheets.length)out.setAttribute('uv',U);if(g.index)out.setIndex(g.index);
      o.geometry=out;o.material=kept.get(key);
    });
  }
  // What a head px high is worth: the first few in view are kept whole for longer. mid: a head this small shows no single
  // hair: four in ten of them, each nearly twice as wide, on a head and hands of a third of the triangles; 2, under 40 px: a quarter.
  const middle=(l,px)=>l===0&&px!==null&&px<80&&(px<40?2:1),detail=(px,first,room)=>px>=(first?22:42)&&room?0:px>=10?1:2;
  // For a scene that welds a figure into its own meshes, where settleAll no longer finds it: settles the figure as finely
  // as the view shows it, never finer than lod. view: { cam: { p, t, fov }, orbit }, when S has no camera yet; at: where its
  // head will be, when the figure is not in its place yet. With no camera to go by, the figure is as fine as lod says.
  function fit(S,fig,{lod=fig.rig&&fig.rig.lod||0,view=S,at}={}){
    if(!fig.rig||!fig.rig.levels||fig.rig.settled)return fig;fig.updateWorldMatrix(true,true);
    const px=size(view||{},fig,at),l=px===null?lod:Math.max(lod,detail(px,true,true));
    fig.rig.mid=middle(l,px);return settle(fig,l);
  }
  function settleAll(S,root,take,live){
    const all=[];
    for(const r of Array.isArray(root)?root:[root])if(r)r.traverse(o=>{if(o.rig&&o.rig.levels&&!o.rig.settled&&(!take||take(o))){o.updateWorldMatrix(true,true);all.push([o,size(S,o)]);}});
    // The five that are kept whole for longer are five the still shows: nobody behind the camera takes a place.
    let shown=0;
    all.sort((a,b)=>(b[1]??99)-(a[1]??99)).forEach(([o,px],i)=>{
      const lod=px===null?o.rig.lod:detail(px,o.rig.ahead&&shown++<5,i<FINE);
      o.rig.mid=middle(lod,px);
      try{settle(o,lod,live,lod===0&&i<CLOSEST&&px!==null&&px>=130);if(live)pool(S,o,lod===2);}catch(e){console.warn('settle',o.name,e);}
    });
  }
  // What the shader makes of a figure's vertex, for scenes that bake crowds to plain vertex colours: the material's
  // colour times the painted sheet at that vertex and the shading it carries. shade(m, geo)(i, colour) edits colour.
  function shade(m,geo){
    const C=m.vertexColors&&geo.attributes.color,U=geo.attributes.uv,D=m.defines||{},img=m.map&&!D.NYC_HAIR&&m.map.image;
    // A tiled print with no shading painted on it (Spider-Man's web): its average colour, or it would come out white.
    if(!C){
      if(!img||!img.getContext)return null;
      let q=means.get(img);
      if(!q){const p=img.getContext('2d').getImageData(0,0,img.width,img.height).data;q=[0,0,0];for(let i=0;i<p.length;i+=28)for(let j=0;j<3;j++)q[j]+=lin(p[i+j]);q=q.map(v=>v/Math.ceil(p.length/28));means.set(img,q);}
      return (i,c)=>{c.r*=q[0];c.g*=q[1];c.b*=q[2];return c;};
    }
    let px=null;
    if(img&&img.getContext){let q=sheets.get(img);if(!q)sheets.set(img,q=img.getContext('2d').getImageData(0,0,img.width,img.height).data);px=q;}
    return (i,c)=>{
      let a=1,b=1,d=1;
      if(D.NYC_HAIR)a=b=d=1/HAIR_K;
      else if(px){const x=Math.min(img.width-1,Math.max(0,U.getX(i)*img.width|0)),y=Math.min(img.height-1,Math.max(0,(1-U.getY(i))*img.height|0)),o=(y*img.width+x)*4;a=lin(px[o]);b=lin(px[o+1]);d=lin(px[o+2]);}
      c.r*=a*C.getX(i);c.g*=b*C.getY(i);c.b*=d*C.getZ(i);return c;
    };
  }
  const sheets=new Map(),means=new Map(),lin=v=>Math.pow(v/255,2.2);
  // A hood lying down: a roll of cloth round the neck, thin at the throat, full and hanging at the back.
  function hoodGeo(B){
    return shared('hood/'+B.key+LOD,()=>{
      const g=grid([26,14,8][LOD],[12,7,4][LOD],(u,v)=>{
        const a=(u*2-1)*2.75,b=v*2*pi,k=(1+Math.cos(a*1.14))/2,c=Math.cos(b),q=Math.sin(b),out=.02+.034*k,up=q>0?.016+.022*k:.018+.085*k*k;
        const fold=1+.09*Math.sin(a*5+b*2)*k,R=.074+.018*k;
        return [Math.sin(a)*(R+out*c*fold),.606-.03*(1-k)+up*q*fold-.012*k,-.022-Math.cos(a)*(R+.004+out*c*fold*(q<0?1.15:1))];
      });
      const n=g.attributes.position.count,col=new Float32Array(n*3),P=g.attributes.position;
      for(let i=0;i<n;i++){const o=.55+.45*smooth(.05,.12,Math.hypot(P.getX(i),P.getZ(i)+.02));col[i*3]=col[i*3+1]=col[i*3+2]=o;}
      g.setAttribute('color',new T.BufferAttribute(col,3));return g;
    });
  }
  // The neck: deeper than wide, leaning forward from the shoulders to the skull, with the two muscles that run
  // from behind the ears to the pit of the throat, and an Adam's apple on men.
  function neckGeo(B,man,bare){
    return shared('neck/'+B.key+man+bare+LOD,()=>{
      const k=B.neck,w=spline([[.54,.07],[.58,.066],[.615,.0615],[.66,.0585],[.71,.0585],[.78,.063]]),f=spline([[.54,.05],[.58,.05],[.615,.049],[.66,.05],[.7,.056],[.78,.05]]),b=spline([[.54,-.07],[.58,-.08],[.62,-.084],[.67,-.079],[.72,-.08],[.78,-.088]]);
      const g=grid([20,12,7][LOD],[10,5,2][LOD],(u,v)=>{
        const a=u*2*pi,y=.78-.24*v,s=Math.sin(a),c=Math.cos(a),W=w(y)*k,F=f(y)*(.55+.45*k),K=b(y)*(.4+.6*k),z0=(F+K)/2,t=(.775-y)/.17,d=Math.abs(Math.atan2(s,c));
        const cord=.0055*gauss(d-(1.42-1.12*clamp01(t)),.2)*smooth(-.1,.2,t)*(1-smooth(.95,1.1,t)),dip=-.004*gauss(d,.16)*smooth(.8,1.02,t),apple=man?.0055*gauss(d,.13)*gauss(y-.672,.013):0,r=1+(cord+dip+apple)/.06;
        return [W*spow(s,.93)*r,y,z0+(F-K)/2*spow(c,.93)*r];
      });
      return bare?skinned(g,(x,y,z)=>{const o=(.62+.38*smooth(.72,.655,y))*(.8+.2*smooth(.575,.64,y));return [o,o*.955,o*.92];}):g;
    });
  }
  // ---------------------------------------------------------------- hands
  // Canonical hand: wrist at the origin, fingers along -Y, palm facing +Z and
  // the thumb on the +X side for the figure's left hand (s = 1).
  const handPoses={
    relaxed:{f:[[.32,.42,.24],[.38,.48,.28],[.44,.54,.3],[.52,.6,.34]],spread:.06,thumb:[[.55,-.75,.38],[.45,-.7,.55],[.25,-.65,.72]]},
    fist:{f:[[1.5,1.75,.95],[1.5,1.8,.95],[1.5,1.8,.95],[1.45,1.75,.95]],spread:0,thumb:[[.3,-.7,.65],[-.45,-.35,.82],[-.8,-.15,.58]],wrap:[[.36,-.8,.48],[-.66,-.58,.48],[-.98,-.14,.02]]},
    grip:{f:[[1.15,1.4,.8],[1.15,1.45,.85],[1.15,1.45,.85],[1.1,1.4,.8]],spread:0,thumb:[[.4,-.6,.7],[-.2,-.45,.87],[-.55,-.3,.78]],wrap:[[.42,-.66,.62],[-.2,-.62,.76],[-.78,-.5,.38]]},
    // Round a thick handle, such as Mjolnir's: open just as far as haftCentre and a radius of 18 mm ask.
    haft:{f:[[.9,.7,1.2],[1,1,.6],[.9,.8,.75],[.5,.6,.75]],spread:0,thumb:[[.3,-.35,.88],[-.2,-.5,.84],[-.3,-.95,.05]]},
    open:{f:[[.08,.1,.05],[.06,.08,.04],[.08,.1,.05],[.1,.12,.06]],spread:.13,thumb:[[.78,-.58,.22],[.82,-.52,.22],[.82,-.55,.18]]},
    flat:{f:[[0,.02,0],[0,.02,0],[0,.02,0],[0,.02,0]],spread:.02,thumb:[[.42,-.88,.2],[.32,-.94,.12],[.25,-.96,.1]]},
    point:{f:[[.05,.06,.03],[1.5,1.8,.95],[1.5,1.8,.95],[1.45,1.75,.95]],spread:.02,thumb:[[.3,-.7,.65],[-.4,-.4,.82],[-.75,-.2,.62]],wrap:[[.28,-.78,.56],[-.5,-.62,.6],[-.93,-.36,-.06]]},
    cast:{f:[[.05,.08,.04],[1.1,1.45,.8],[1.15,1.5,.85],[.1,.12,.06]],spread:.16,thumb:[[.8,-.55,.2],[.84,-.5,.2],[.84,-.52,.16]]},
    thwip:{f:[[.05,.05,.03],[1.55,1.8,1],[1.55,1.8,1],[.08,.08,.05]],spread:.14,thumb:[[.8,-.55,.2],[.84,-.5,.22],[.84,-.5,.18]]}
  };
  const fingerSpec=[[.027,-.094,.073,.0099],[.009,-.098,.081,.0103],[-.009,-.096,.076,.0097],[-.026,-.089,.059,.0087]];
  function handGeo(style,s,nude,big,who='m0'){
    const H=!big&&folk();if(H)return H.hand({recipe:H.face(who).r,side:s,name:style,pose:handPoses[style]||handPoses.relaxed,lod:near(),gloved:!nude,puff:nude?0:.0016});
    if(nude)return shared('hand/nude'+style+s+LOD+big,()=>skinned(handGeo(style,s,false,big).clone(),(x,y,z)=>{const o=y<-.088?.94:1,p=z>.006?1.05:1;const q=p*(big?.86:1);return [o*1.02*q,o*(.93-.05*smooth(-.1,-.17,y))*q,o*(.9-.05*smooth(-.1,-.17,y))*q];}));
    return shared('hand/'+style+s+LOD+big,()=>{
      const P0=handPoses[style]||handPoses.relaxed,P=big&&style==='fist'?{...P0,thumb:[[.4,-.8,.4],[-.25,-.75,.45],[-.75,-.55,.1]]}:P0,parts=[],G=big?1.36:1;
      const palmLen=.096;
      parts.push([grid(LOD?6:8,LOD?3:5,(u,v)=>{
        const a=u*pi*2,sn=Math.sin(a),c=Math.cos(a),e=(1-Math.pow(Math.abs(2*v-1),5))**.2;
        const y=.012-(palmLen+.006)*v,w=(.036+.008*v)*e*(big?1.16:1),d=(c>0?.0185:.0145)*e*G;
        let x=w*spow(sn,2/3),z=d*spow(c,2/2.4)+.002;
        if(c>0)z+=.008*gauss(x-s*.022,.017)*gauss(y+.032,.024)*c+.004*gauss(x+s*.026,.014)*gauss(y+.05,.03)*c;
        return [x,y,z];
      })]);
      const Z=vec([0,0,1]);
      const fingers=LOD?[[0,-.095,.075,.034]]:fingerSpec;
      fingers.forEach(([fx,fy,len,r],i)=>{
        const curl=LOD?P.f[1]:P.f[i],spread=LOD?0:(1.5-i)*P.spread*s;
        const d0=vec([Math.sin(spread),-Math.cos(spread),0]),pts=[vec([fx*s*(big?1.17:1),fy+.016,.001]),vec([fx*s*(big?1.17:1),fy,.002])];
        let c=0;
        [.46,.3,.24].forEach((k,j)=>{
          c+=curl[j];
          const d=d0.clone().multiplyScalar(Math.cos(c)).addScaledVector(Z,Math.sin(c));
          const p=pts[pts.length-1].clone().addScaledVector(d,len*k);
          if(!LOD&&j<1)pts.push(pts[pts.length-1].clone().lerp(p,.5));
          pts.push(p);
        });
        parts.push([sweep(pts,t=>G*r*(1-.22*t),LOD?4:5,{flat:LOD?.38:.92})]);
      });
      const th=P.thumb.map(d=>vec([d[0]*s,d[1],d[2]]).normalize());
      const tp=[vec([s*.02,-.012,.006]),vec([s*.028,-.026,.012])];
      [.03,.032,.027].forEach((k,j)=>{
        const p=tp[tp.length-1].clone().addScaledVector(th[j],k);
        if(!LOD&&j===1)tp.push(tp[tp.length-1].clone().lerp(p,.5));
        tp.push(p);
      });
      parts.push([sweep(tp,t=>G*(.0125-.003*t),LOD?4:6)]);
      return merge(parts);
    });
  }
  const gripCentre=vec([0,-.07,.022]),haftCentre=vec([0,-.095,.042]);
  // Put a tool with a thick handle (about 18 mm in radius) into a hand made with the grip 'haft'. Its handle is along +y with the fist at its
  // origin, the head up. It then goes where the hand goes. palm: which way the palm faces, in the trunk's frame (none: as the pose has it).
  function wield(arm,o,{tilt=.38,slant=.14,palm}={}){
    arm.hand.add(o);arm.grip.copy(haftCentre);if(palm)arm.wrist.hint=palm;
    arm.wrist.axis=null;arm.wrist.tool={o,at:haftCentre,tilt,slant};arm.orient();return o;
  }

  // ---------------------------------------------------------------- shoes
  // Heel at z = -.075, toe at z = .195, sole on y = 0 (in the foot frame).
  function shoeGeo(kind){
    return shared('shoe/'+kind+LOD,()=>{
      const bare=kind==='bare',sole=kind==='sole';
      if(!bare){
        // A last seen from above: a round heel, a waist, the ball of the foot and a blunt toe.
        const half=spline([[-.078,.0],[-.074,.018],[-.06,.034],[-.035,.0405],[.02,.0385],[.07,.044],[.115,.0505],[.15,.047],[.178,.034],[.19,.017],[.195,0]]),rim=u=>{const a=u*2*pi,z=.0585-Math.cos(a)*.1365;return [Math.sign(Math.sin(a))*half(z),z];};
        const top=spline([[-.08,.088],[-.04,.105],[.02,.092],[.07,.068],[.12,.048],[.16,.037],[.2,.03]]);
        if(sole)return grid(LOD?12:24,3,(u,v)=>{const [x,z]=rim(u),k=[[0,.001],[1.05,.001],[1.05,.017],[0,.017]][Math.round(v*3)];return [x*k[0]+(k[0]>1?Math.sign(x)*.0015:0),k[1]+(z>.11?(z-.11)*.09:0),k[0]?.0585+(z-.0585)*1.018:.0585+(z-.0585)*.9];});
        return grid(LOD?12:24,LOD?3:6,(u,v)=>{
          const [x,z]=rim(u),t=v,m=Math.max(-.042,Math.min(.155,z)),zz=z+(m-z)*t,lift=z>.11?(z-.11)*.09:0;
          return [x*(1-Math.pow(t,1.9)),.012+lift+(top(zz)-.012)*Math.pow(Math.sin(Math.min(1,t*1.06)*pi/2),.75),zz];
        });
      }
      const Wd=spline([[0,.04],[.15,.046],[.45,.047],[.68,.054],[.88,.048],[1,.03]]);
      const Hd=spline([[0,.06],[.2,.075],[.5,.055],[.8,.035],[1,.025]]);
      return grid(LOD?8:10,LOD?4:8,(u,v)=>{
        const a=u*pi*2,s=Math.sin(a),c=Math.cos(a),e=Math.pow(1-Math.pow(Math.abs(2*v-1),2.6),1/2.6);
        const z=-.075+.27*(1-v),t=1-v;
        const w=Wd(t)*Math.max(.15,e),h=Hd(t)*Math.max(.25,Math.sqrt(e));
        const x=w*spow(s,2/3),y=c<0?h*.5*(1+spow(c,2/3)*.92):h*.5*(1+spow(c,2/2.2));
        return [x,Math.max(.004,y),z];
      });
    });
  }
  // The Mark L's boot: plates that lap one over the next towards the toe, each a little proud where it ends (part 0),
  // with the dark gaps under their edges and the steel that sweeps round the heel (part 1).
  function sabaton(part){
    return shared('sabaton/'+part+LOD,()=>{
      const half=spline([[-.08,0],[-.076,.02],[-.062,.0365],[-.035,.043],[.02,.0415],[.07,.047],[.115,.0525],[.15,.049],[.178,.036],[.191,.018],[.197,0]]),top=spline([[-.08,.05],[-.072,.082],[-.055,.108],[-.03,.12],[0,.114],[.03,.099],[.07,.075],[.12,.053],[.16,.042],[.185,.033],[.197,.02]]);
      const on=(z,a,o)=>{const h=Math.max(0,half(z)),t=top(z),k=h>.004?o*smooth(.12,.45,Math.sin(a)):0,lift=z>.11?(z-.11)*.09:0;return [(h+k)*spow(Math.cos(a),.72),.003+lift+(t-.003+k)*Math.pow(Math.max(0,Math.sin(a)),.8),z];};
      // The edges bow forward over the instep.
      const bow=(z,a)=>z+.02*smooth(-.04,.02,z)*(1-smooth(.13,.17,z))*(Math.sin(a)-.55),n=[16,10,6][LOD];
      if(!part){
        const Z=[[[-.08,0],[-.0785,0],[-.072,0],[-.058,0],[-.035,.001],[-.005,.002],[.024,.006],[.0262,.0005],[.048,.002],[.068,.006],[.0702,.0005],[.09,.002],[.112,.0065],[.1142,.0005],[.135,.001],[.155,.001],[.174,0],[.187,0],[.1945,0],[.197,0]],[[-.08,0],[-.076,0],[-.058,0],[-.01,.002],[.025,.005],[.028,0],[.068,.005],[.071,0],[.112,.006],[.115,0],[.155,0],[.187,0],[.197,0]],[[-.08,0],[-.07,0],[0,0],[.08,0],[.16,0],[.197,0]]][LOD];
        return grid(n,Z.length-1,(u,v)=>{const a=pi*(1-u),[z,o]=Z[Math.round(v*(Z.length-1))];return on(bow(z,a),a,o);});
      }
      const L=[];
      if(LOD<2)for(const z of [.0255,.0695,.1135])L.push([grid(n,1,(u,v)=>{const a=pi*(.96-.92*u);return on(bow(z+.0045*v,a),a,.0014);})]);
      // The sweep: high behind the heel, down to the sole and over a small hump, by height above the ground.
      const m=[20,8,4][LOD],Y=t=>.016+.046*Math.pow(1-t,2.2)+.014*gauss(t-.66,.13),wide=t=>.013*Math.pow(Math.sin(pi*(.06+.88*t)),.5);
      for(const s of sides)L.push([grid(m,1,(u,v)=>{const z=-.069+.125*u,y=Y(u)+(s>0?v-.5:.5-v)*wide(u),a=Math.asin(Math.min(1,Math.pow(Math.max(0,y-.003)/(top(z)-.003),1.25)));const q=on(z,s>0?a:pi-a,0);return [q[0]+s*(.0025+.004*smooth(-.01,.02,z)),q[1],q[2]-.002*(1-smooth(-.069,-.04,z))];})]);
      return merge(L);
    });
  }
  // A giant's bare foot: heel, arch, the ball of the foot and five toes with their nails.
  function footGeo(s){
    return shared('barefoot'+s+LOD,()=>{
      const W=spline([[-.09,.0],[-.082,.028],[-.055,.047],[-.01,.046],[.05,.053],[.1,.063],[.13,.058],[.15,.03]]),top=spline([[-.09,.09],[-.04,.125],[.01,.115],[.06,.078],[.11,.05],[.15,.034]]),nu=LOD?10:20;
      const parts=[[skinned(grid(nu,LOD?3:7,(u,v)=>{const a=u*2*pi,z=.03-Math.cos(a)*.12,x=Math.sign(Math.sin(a))*W(z),m=Math.max(-.045,Math.min(.11,z)),q=z+(m-z)*v;return [x*(1-Math.pow(v,2.1))+s*.006*smooth(.05,.13,z),.004+(top(q)-.004)*Math.pow(Math.sin(Math.min(1,v*1.06)*pi/2),.7),q];}),(x,y,z)=>(y<.02?.6:.86)*(1-.25*smooth(.09,.13,y)),3,3)]];
      if(LOD<2)for(let i=0;i<5;i++){
        const x=-s*(.043-[0,.031,.054,.074,.09][i]),r=[.0205,.0145,.0135,.0125,.0125][i],z=[.142,.146,.138,.125,.108][i];
        parts.push([skinned(sweep([[x*.92,.026,z-.035],[x,.027,z],[x*1.02,.021,z+.03-i*.003],[x*1.02,.0165,z+.046-i*.004]],t=>r*(1-.12*t),LOD?4:7,{flat:.95}),(a,b)=>b<.012?.56:.86)]);
        if(!LOD)parts.push([skinned(sphere(6).clone(),()=>[1.35,1.3,1.1]),mat4([x*1.02,.0165+r*.72,z+.045-i*.004],[.35,0,0],[r*.62,r*.22,r*.7])]);
      }
      return merge(parts);
    });
  }
  // A mask of stretch cloth over the whole head.
  function maskGeo(){
    return shared('maskgeo'+LOD,()=>{
      const H=headShape('k'),ys=[[.165,.162,.152,.134,.112,.09,.07,.054,.042,.032,.022,.011,0,-.011,-.022,-.032,-.041,-.05,-.059,-.069,-.08,-.091,-.102,-.114,-.127,-.14,-.152,-.161,-.166],[.165,.155,.125,.085,.05,.03,.008,-.015,-.035,-.05,-.07,-.095,-.12,-.145,-.166],[.165,.13,.07,.02,-.04,-.1,-.145,-.166]][LOD],nu=[36,18,10][LOD];
      return grid(nu,ys.length-1,(u,v)=>{
        // Columns crowd towards the face.
        const k=u*2-1,th=pi*Math.sign(k)*Math.pow(Math.abs(k),1.35),p=H(th,ys[Math.round(v*(ys.length-1))]);return vadd(p,vnorm([p[0],p[1],p[2]+.03]),.0035);
      });
    });
  }
  // The white hood of the winged suit: the sides and back of the head, open at the face and the crown.
  function hoodCowl(type,id){
    return shared('hoodcowl/'+type+id+LOD,()=>{
      const H=headShape(type,id),n=LOD?14:30,top=bent([[0,.052],[.6,.085],[1.6,.098],[2.3,.1]]),low=bent([[0,-.128],[.35,-.152],[2.3,-.162]]);
      return grid(n,8,(u,v)=>{const q=(u*2-1)*(pi-.98),a=pi+q,d=pi-.98-Math.abs(q),k=[0,.02,.12,.3,.5,.7,.88,.98,1][Math.round(v*8)],y=top(d)+(low(d)-top(d))*k,p=H(a,Math.max(-.165,y)),e=(v===0||v===1||u===0||u===1)?.001:.0105+.006*smooth(.5,1.6,d)+(folk()?.017*gauss(d-1.42,.36)*gauss(y+.02,.085):0);return vadd(p,vnorm([p[0],p[1]*.3,p[2]+.03]),e);});
    });
  }
  // A steel helmet over a cowl: a dome with a rolled edge, lower at the back and over the ears.
  // Over a head of core/people.js it follows that head.
  const domeOn=H=>(a,y)=>{const p=H(a,Math.min(H.top-.0008,y)),q=vadd(p,vnorm([p[0],Math.max(0,p[1])*.8,p[2]+.02]),LOD?.016:.0125);return [q[0],H.top+.0075-.012*Math.log(1+Math.exp((H.top+.0075-q[1])/.012))+.0083,q[2]];};
  function domeGeo(type,id){
    if(named(id))return shared('dome/'+type+id+LOD,()=>{
      const H=headShape(type,id),on=domeOn(H);
      return grid(LOD?16:36,LOD?7:14,(u,v)=>{
        const a=u*2*pi,edge=.05-.022*smooth(.4,-.5,Math.cos(a)),t=Math.min(1,v/.86),q=v>.86?(v-.86)/.14:0,y=edge+(H.top-.0008-edge)*Math.pow(Math.cos(t*pi/2),.85);
        // the rolled edge: out a little, then under and in to the cowl
        const p=on(a,y),d=vnorm([p[0],0,p[2]+.02]);return vadd([p[0],p[1]-.005*Math.sin(q*pi/2),p[2]],d,q?.004*Math.sin(q*pi)-.0065*q:0);
      });
    });
    return shared('dome'+LOD,()=>grid(LOD?14:30,LOD?6:12,(u,v)=>{
      const a=u*2*pi,c=Math.cos(a),edge=.058-.03*smooth(.4,-.5,c),t=Math.min(1,v/.9),b=t*pi/2,rx=.1385,rz=.166,q=v>.9?(v-.9)/.1:0,k=Math.pow(Math.sin(b),.9)*(1+.035*Math.sin(q*pi)-.02*q);
      return [Math.sin(a)*rx*k,edge+(.186-edge)*Math.pow(Math.cos(b),.85)-.006*Math.sin(q*pi/2),-.022+c*rz*k];
    }));
  }
  // A knitted balaclava, open across the eyes: a cap and a lower part, each with its hem turned in to the skin,
  // less far where the few faces it has cut the corners of the head.
  function balaGeo(type,id){
    return shared('bala/'+type+id+LOD,()=>{
      const H=headShape(type,id),up=spline([[0,.021],[.25,.03],[.5,.029],[.72,.016],[.84,.002],[1,.001],[pi,.001]]),lo=spline([[0,-.03],[.2,-.029],[.45,-.026],[.68,-.013],[.84,.001],[1,0],[pi,0]]);
      const hem=LOD?.0036:.0006,nu=LOD?14:32,part=(nv,row)=>grid(nu,nv,(u,v)=>{
        const k=u*2-1,th=pi*Math.sign(k)*Math.pow(Math.abs(k),1.5),[y,t]=row(Math.abs(th),v),p=H(th,y);return vadd(p,vnorm([p[0],p[1],p[2]+.02]),t+(t>.004?.0065*gauss(y+.083,.02)*gauss(p[0],.035):0));
      });
      return merge([[part(LOD?3:6,(a,v)=>{const q=Math.min(1,v*(LOD?1.5:1.2));return [H.top-.001+(up(a)-H.top)*q,v===1?hem:.0052];})],
        [part(LOD?6:14,(a,v)=>{const q=Math.max(0,(v-.07)/.93);return [lo(a)+(H.bottom+.003-lo(a))*q,v===0?hem:.0052];})]]);
    });
  }
  // What make() gives at medium detail or better.
  const nearer=make=>{const was=LOD;LOD=Math.min(LOD,1);try{return make();}finally{LOD=was;}};
  // The face under it: what the cloth hides is drawn in, so nothing comes through.
  const underGeo=(type,id)=>shared('under/'+type+id+LOD,()=>{
    const g=headGeo(type,id).clone(),P=g.attributes.position;
    for(let i=0;i<P.count;i++){const y=P.getY(i),a=Math.atan2(Math.abs(P.getX(i)),P.getZ(i)),low=-.029+.015*smooth(.42,.68,a),k=1-Math.max(.1*smooth(low,low-.015,y),.1*smooth(.034,.048,y),.03*smooth(.74,.9,a));P.setX(i,P.getX(i)*k);P.setZ(i,P.getZ(i)*k);}
    return g;
  });
  // A ballistic helmet: cut high over the ears for the headset, low at the back, with a rolled edge.
  function helmGeo(){
    return shared('ballistic'+LOD,()=>grid(LOD?14:28,LOD?5:10,(u,v)=>{
      const a=u*2*pi,c=Math.cos(a),edge=.05-.018*smooth(.72,.2,c)-.062*smooth(-.25,-.8,c),q=v>.9?(v-.9)/.1:0,b=Math.min(1,v/.9)*pi/2,k=Math.pow(Math.sin(b),.86)*(1+.03*Math.sin(q*pi)-.035*q);
      return [Math.sin(a)*.1465*k,edge+(.19-edge)*Math.pow(Math.cos(b),.82)-.005*Math.sin(q*pi/2),-.018+c*(c>0?.166:.172)*k];
    }));
  }
  // A block with rounded edges, one unit across: pouches, pads, housings.
  const cushGeo=()=>shared('cush'+LOD,()=>{const f=v=>.5*Math.sign(v)*Math.pow(Math.abs(v),.38);return grid(LOD?8:12,LOD?4:8,(u,v)=>{const a=(u+.0625)*2*pi,b=v*pi,q=Math.sin(b);return [f(Math.sin(a)*q),f(Math.cos(b)),f(Math.cos(a)*q)];});});
  // A horn: broad at the skull, hooked a little forward.
  const hornGeo=()=>shared('devilhorn'+LOD,()=>{const n=LOD?6:12;return grid(n,LOD?4:9,(u,v)=>{const a=u*2*pi,t=1-v,q=.0235*Math.pow(1-t,.75)*(1+.4*Math.pow(1-t,7))+.0006;return [Math.sin(a)*q,.1*t-.026,Math.cos(a)*q+.02*t*t];});});
  // A fabric cowl over the head, open below `cut` at the front (head frame).
  // cut: a number is a straight brow line (Daredevil); 'eyes' is Captain
  // America's cowl, down over the nose bridge with open almond eye holes and
  // the edge running under the eyes along the cheekbones.
  function cowlGeo(type,cut,id=0){
    return shared('cowl/'+type+cut+id+LOD,()=>{
      const H=headShape(type,id),edge=spline(cut==='eyes'?
        [[0,-.012],[.09,-.004],[.19,.016],[.31,.029],[.43,.024],[.53,.004],[.63,-.026],[.78,-.05],[.98,-.074],[1.25,-.11],[1.6,-.16],[pi,-.16]]:
        [[0,cut],[.16,cut+.001],[.3,cut+.002],[.5,cut-.008],[.85,cut-.04],[1.25,-.11],[1.6,-.16],[pi,-.16]]);
      const cols=[];
      if(cut==='eyes'&&!LOD){for(let i=0;i<=32;i++)cols.push(-1.1+i*2.2/32);for(let i=1;i<=8;i++){const v=1.1+i*(pi-1.1)/8;cols.push(v,-v);}cols.sort((a,b)=>a-b);}
      if(cut!=='eyes'&&!LOD){for(let i=0;i<=26;i++)cols.push(-1.1+i*2.2/26);for(let i=1;i<=8;i++){const v=1.1+i*(pi-1.1)/8;cols.push(v,-v);}cols.sort((a,b)=>a-b);}
      const nu=cols.length?cols.length-1:12,nv=LOD?8:cut==='eyes'?18:26;
      const shell=grid(nu,nv,(u,V)=>{
        // The last row turns the hem in against the skin.
        const hem=V===1,v=Math.min(1,V*nv/(nv-1));
        const th=cols.length?cols[Math.round(u*nu)]:u*pi*2,a=Math.abs(Math.atan2(Math.sin(th),Math.cos(th))),y=H.top-.0005+(Math.max(H.bottom+.004,edge(a))-H.top)*v;
        const p=H(th,y),dx=p[0],dy=p[1],dz=p[2]+.02,l=Math.hypot(dx,dy,dz)||1,t=hem?.0008:.0062;
        return [p[0]+dx/l*t,p[1]+dy/l*t,p[2]+dz/l*t];
      });
      if(cut!=='eyes')return shell;
      // The helmet covers the ears.
      const parts=[[shell]],ex=H.width(.012)+.001;
      for(const s of sides)parts.push([sphere(LOD?8:16),mat4([s*ex,-.012,-.022],[0,s*.42,s*.06],[.0165,.036,.029])]);
      return merge(parts);
    });
  }
  const EMPTY=new T.BufferGeometry();for(const [n,k] of [['position',3],['normal',3],['uv',2],['color',3]])EMPTY.setAttribute(n,new T.Float32BufferAttribute([],k));
  const flesh=()=>[SKIN_K,SKIN_K*.985,SKIN_K*.965];
  const hideTint=brute=>(x,y,z)=>{
    const a=Math.sin(x*17+3*Math.sin(y*9))*Math.sin(y*14+z*11+1),b=Math.sin(x*31-y*23+2)*Math.sin(z*29+y*19),k=SKIN_K*(1+(brute?.1:.05)*a+.04*b),w=(brute?.07:.03)*a;return [k*(1+w),k,k*(.97-w)];
  };
  // How far a band stands off the limb: a little, and more where the costume asked for a wider one.
  const cuffOff=(r,lo,hi,r0,r1)=>r===.085||r===.075?.002:Math.max(.004,Math.min(.016,.006+.5*(r-(r0+(r1-r0)*(lo+hi)/2))));
  const pulse=(t,center,width)=>Math.exp(-(((t-center)/width)**2));
  // Height with bare feet and head, in metres; the models are 1.85 before scaling.
  const STATURE={cap:1.86,'cap-ww2':1.86,ironman:1.93,'ironman-mk50':1.87,thor:1.93,'thor-street':1.93,loki:1.88,'loki-muzzled':1.88,'loki-suit':1.88,blackwidow:1.65,katebishop:1.68,
    hawkeye:1.76,'hawkeye-2021':1.76,strange:1.84,wong:1.76,docock:1.76,falcon:1.79,daredevil:1.79,bullseye:1.79,sentry:1.86,kingpin:1.97,'spiderman-tasm':1.79};
  function figure(S,kind,x,z,{ry=0,y=0,scale=1,pose='stand',phase=0,carry=false,armor='',outfit='',
    externalArms=false,spiderLegs=false,targets=[],build:buildOpt='',hair:hairOpt='',beard:beardOpt,hands:handOpt='',hood=true,hatted=false,hairTone='',sleeves='',coat=null,skirt:gown=null,lod}={}){
    // hairTone: the colour of the hair, the brows and the scalp under it, instead of the figure's own.
    // Clothes a scene may ask for on a civilian: sleeves:'short' (bare arms below a T-shirt's sleeve), coat:{len,open,flare} (a
    // suit's jacket goes on down as an overcoat; outfit 'longcoat' is one in leather over a roll-neck), skirt:{len,color,hose} (on a female build).
    // hatted: true grows no hair where a hat will sit (WEAR.hat).
    const tees=kind==='civilian'&&sleeves==='short',roll=outfit==='longcoat';if(kind!=='civilian')coat=gown=null;else if(roll)coat={len:.7,open:.2,flare:.2,...coat};
    if(!kinds.includes(kind))throw new RangeError('Unknown figure '+kind);
    // Crowds: past CH.autoLod civilians in one scene, the rest use the light build.
    if(lod===undefined&&kind==='civilian'&&S){const n=(crowdCount.get(S)||0)+1;crowdCount.set(S,n);lod=K.still||n>api.autoLod?1:0;}
    LOD=lod?1:0;
    const root=new T.Group();root.name=kind;root.position.set(x,y,z);root.rotation.y=ry;S.add(root);
    const R=rng(Math.round(x*937+z*7919)+123), pick=a=>a[Math.floor(R()*a.length)];
    const is=(...names)=>names.includes(kind), monster=is('hulk','abomination'), king=is('kingpin'),
      voided=is('void'), spidey=kind.startsWith('spiderman'), iron=is('ironman','ironman-mk50'), cap=is('cap','cap-ww2'),
      archer=is('hawkeye','hawkeye-2021','katebishop'), woman=is('blackwidow','katebishop')||outfit==='mj'||buildOpt==='female', ww=is('cap-ww2');
    const given=arguments[4]||{};   // head: whose face (core/people-faces.js), face: its expression
    const mk50=is('ironman-mk50'),lokian=is('loki','loki-muzzled'),bound=is('loki-muzzled'),
      coatSuit=is('loki-suit','thor-street'),brute=is('abomination'),sam=is('falcon'),
      homemade=is('spiderman-homemade'),raimi=is('spiderman-raimi'),ironSpider=is('spiderman-iron'),
      integrated=is('spiderman-integrated'),tasm=is('spiderman-tasm'),ffh=is('spiderman-ffh');
    // Style choices use their own stream, so colours chosen by R stay as before.
    const R2=rng(Math.round(x*613+z*3301)+57),R3=rng(Math.round(x*389+z*2207)+211),civ=is('civilian'),pick2=a=>a[Math.floor(R2()*a.length)];
    const btype=builds[buildOpt]?buildOpt:woman?'female':is('cap','cap-ww2','ironman','ironman-mk50','thor','thor-street','hawkeye','hawkeye-2021','daredevil','falcon','sentry','bullseye')?'heroic':
      spidey||lokian||is('loki-suit','void')?'slim':is('docock','wong')?'stocky':civ&&scale<.8?'child':
      civ&&(!outfit||outfit==='crew'||outfit==='uniform'||outfit==='tactical')?pick2(['average','average','average','slim','heavy','heroic']):'average';
    // Real people differ in height; a scene that sets a scale of its own means it.
    const tall=STATURE[kind]||(spidey?1.75:civ?scale===1&&!buildOpt.includes('child')?(woman?1.66:1.78)+.11*(rng(Math.round(x*271+z*5393)+91)()-.5):woman?1.72:1.85:1.85);
    root.scale.setScalar(scale*(brute?1.62:monster?1.41:voided?1.23:tall/1.85));
    if(is('shadow-burn')){burn(root,R);return root;}
    const g=group(root,0,0,0);
    g.scale.x=brute?1.09:monster?1.22:king?1.24:woman?.81:voided?.85:spidey?.825:.875;
    g.scale.z=monster?1.19:king?1.24:spidey?.86:.92;
    const skin=voided?'#020204':monster?(brute?'#5e5d38':'#304a22'):is('falcon')?'#774835':
      is('civilian')?pick(['#d6956e','#704634','#bf805d','#e7b990']):is('wong')?'#bd805f':'#dba27e';
    const scarlet=raimi?'#93182a':ironSpider?'#ae1723':tasm?'#ee2038':'#d51b2c';
    const web=homemade?finish('#b92132'):spidey?webbing(scarlet,raimi,ironSpider):red;
    const spiderBase=finish(ffh?'#101114':ironSpider?'#101a2e':raimi?'#13224a':
      homemade?'#235490':tasm?'#12378a':integrated?'#17171c':'#143a80',ironSpider?'nano':'knit');
    const ferrySuit=is('ironman')&&(armor==='xlvi'||!armor&&pose==='weld');
    const shell=ferrySuit?material('#ce2030',.36):mk50?nanoPlain('#7c0c1b'):lacquer,plated=iron&&(mk50?nanoSkin():armour(shell)),gilt=iron&&(mk50?nanoPlain('#b48c48'):armour(gold)),joint=iron&&cloth(material('#1d2126',.4),'tight');
    const pelt=monster&&hideSkin(brute);
    const suit=spidey?web:iron?shell:lokian?finish('#1d1f1d','leather'):coatSuit?onyx:({
      cap:finish('#203c69'),'cap-ww2':finish('#1a3351','leather'),hulk:pelt,abomination:pelt,
      thor:material('#272a31',.41),blackwidow:onyx,hawkeye:finish('#18171b','leather'),
      'hawkeye-2021':finish('#17161b'),katebishop:finish('#1b1920'),
      strange:finish('#152e4a'),wong:finish('#5a2833'),docock:finish('#30352f','leather'),falcon:finish('#f2eee9'),
      daredevil:finish('#7a1019'),bullseye:finish('#0d0f12'),kingpin:'#f3eee2',sentry:finish('#c08a1c'),void:skin,
      civilian:roll?finish('#17171a','leather'):outfit?finish(({mj:'#282b39',student:'#747b89',casual:'#e4e0d8',tailored:'#323541',crew:'#be6e1f',uniform:'#645e48',tactical:'#1d2026',longcoat:'#17171a'})[outfit]||'#39353c'):pick(['#ac5237','#c59949','#58848b','#43556f','#927593','#383b40'])
    })[kind];
    const legs=gown?finish(gown.hose||'#a97f66'):is('hulk')?finish('#392745'):spidey?spiderBase:is('falcon')?navy:
      is('thor-street')?finish('#314057'):is('strange')?'#1a2233':is('wong')?'#382226':
      civ&&outfit==='casual'?finish(DENIM,'denim'):lokian||archer||is('thor','docock','civilian')?black:suit;
    const boot=monster||voided?skin:iron?shell:cap?(ww?hide:finish('#7d1c28','leather')):spidey?web:
      is('thor-street')?brown:is('sentry')?navy:onyx;
    const tac=civ&&outfit==='tactical',gloves=tac?onyx:monster||voided||coatSuit||lokian||is('civilian','kingpin','strange','wong','thor','docock','sentry')?skin:boot;
    const crouch=pose==='crouch',run=pose==='run',fight=pose==='fight',fly=pose==='fly',walk=pose==='walk';
    const pull=pose==='web-pull',swing=pose==='swing',passenger=pose==='cling',fall=pose==='fall',
      casting=pose==='cast',weld=pose==='weld',hover=pose==='hover',punch=pose==='punch',
      throwing=pose==='throw',arching=pose==='shoot-bow',hold=pose==='hold',braced=fight||casting||punch||throwing||arching;
    const hip=crouch?.57:run?.88:braced?.851:.94;
    const trunk=group(g,0,hip,0);trunk.rotation.x=crouch?.51:run?.26:swing?-.27:passenger?-.13:braced?.095:weld?.12:walk?.045:0;
    if(brute)trunk.rotation.x+=.33;
    // Skin, clothes and armour are laid over the joints as one surface.
    // A giant's skin is one piece from the neck to the toes (core/people.js), so none of its patches are laid.
    let mine=null;const laid=[],plugs=[],soles=[],flesh=monster&&folk();
    const wide=mk50?.236:monster?.302:king?.264:woman?.215:builds[btype].wide;
    const B={...builds[btype],...(mk50?{waist:.88}:{}),...(iron?{neck:1.06}:{}),type:monster?(brute?'blonsky':'banner'):btype,giant:monster,armor:iron,nano:mk50,lean:brute?.125:.045,wide,king,zf:king?.85:iron?.78:.70};
    B.laid=true;B.deep=civ?.86:.95;
    B.key=[B.type,wide,king,B.zf,B.deep,iron,mk50].join();
    const dressing=m=>iron?(m===gun?joint:armour(m)):cloth(m,'tight');
    const lay=(parent,m,p)=>{const o=mesh(parent,EMPTY,m);o.userData.kit=o.material;if(!flesh)laid.push({m:o,...p});return o;};
    // Heads, hair and hands are drawn at the level of detail the figure ends up with (see settle).
    const levels=[],at=(parent,make,m)=>{const o=mesh(parent,make(),m);o.userData.kit=o.material;const l={m:o,make};levels.push(l);LEVEL.set(o,l);return o;};
    const band=(m,y0,y1,off,o={})=>lay(trunk,o.open?sided(cloth(m)):cloth(m),{k:'band',y0,y1,off,...o});
    const plug=o=>{plugs.push(o);return o;};
    // The torso and mask have their own raised radial pattern. Reserve the
    // tiled relief for small panels so the two web patterns never overlap.
    const fabric=spidey&&!homemade?finish(scarlet,ironSpider?'nano':'knit'):suit;
    const garb=!civ?'':outfit==='tailored'||roll?'suit':outfit==='uniform'?'uniform':tac?'tactical':outfit==='student'?'hoodie':outfit==='casual'?'tee':
      outfit==='mj'?'top':outfit==='crew'?'crew':outfit?'plain':pick2(['suit','sweater','sweater','polo','tee']);
    const weave=roll?'leather':civ||is('kingpin','loki-suit','docock','wong','strange','thor-street')?'cloth':is('blackwidow','hawkeye','thor','loki','loki-muzzled')?'leather':'tight';
    const jeans=civ&&outfit==='casual',baggy=civ&&!gown||is('kingpin','loki-suit','docock','thor-street','wong','strange');
    const top=iron?plated:monster?pelt:cloth(fabric,weave),trews=iron?plated:brute?pelt:cloth(legs,jeans?'denim':monster?'cloth':weave),raw=monster?{tint:hideTint(brute)}:{};
    const seamed=is('thor','cap','cap-ww2','falcon','hawkeye')||spidey;
    const torso=monster?lay(trunk,top,{k:'torso',y1:brute?.755:.785,y0:.03,...raw}):lay(trunk,top,{k:'torso',y1:garb==='suit'||king?.6:civ?.624:mk50?.617:.644,y0:.05,dip:garb==='suit'||king?.03:civ?.022:mk50?.02:0,seam:seamed?4:1});
    trunk.scale.y=1.012;
    // Trousers over the shirt tail, with the seat and the crotch closing between the thighs.
    lay(trunk,trews,{k:'seat',...(brute?raw:{})});
    if(!monster&&!voided&&!spidey&&!iron&&!coatSuit&&!is('civilian','kingpin','docock')){
      band(ww?hide:cap?navy:is('strange','wong')?hide:black,.049,.095,.011);
      if(!is('blackwidow','sentry'))box(trunk,is('loki','wong')?gold:steel,0,.072,.129,.077,.058,.019);
    }
    const holds=s=>s<0?is('thor','thor-street')||archer:king;
    const handStyle=s=>is('thor')&&s<0?'haft':holds(s)?'grip':casting?(is('strange')?'cast':'open'):iron&&(hover||weld||fly)?'flat':fall?'open':
      pose==='gesture'&&s>0?'open':spidey&&crouch&&s<0?'thwip':monster||fight||punch||swing||pull||throwing||arching?'fist':
      passenger||hold||run||crouch?'grip':'relaxed';
    const hands=[],arms=[],hips=[],knees=[],feet=[],gear=[];let patch;
    slim.clear();
    let volley,thrown,drape,wrapCloak;
    const wings=[],tentacles=[];
    const waldoes=ironSpider&&spiderLegs?spiderLimbs(trunk):[];
    for(const s of sides){
      const thigh=[s*(monster?.108:woman?.104:.096),0,0],knee=[s*(crouch?.3:braced?.235-(monster?0:.024):monster?.178:.13),-hip*.46,crouch?.28:braced?s*.1+.11:.048],
        ankle=[s*(braced?.312:crouch?.32:monster?.22:.145),-hip+.092,braced?s*.218:crouch?s*.113-.064:0];
      if(swing||fall||passenger){
        knee.splice(0,3,s*.208,s<0?-.09:-.34,s<0?.372:.207);
        ankle.splice(0,3,s*.263,s<0?-.42:-.637,s<0?.118:-.09);
      }else if(pull||hover||weld){
        knee.splice(0,3,s*(pull?.285:.174),s<0?-.318:-.39,s<0?.23:.087);
        ankle.splice(0,3,s*(pull?.417:.196),s<0?-.64:-.775,s<0?-.024:-.07);
      }
      // Expo attaches its sole markers to the original 90 cm leg frames.
      const frame=group(g,0,hip-.04,0);
      const hipJoint=pivot(group(frame,0,.04,0),thigh),upperLeg=hipJoint.bind;
      const shin=pivot(upperLeg,knee),leg=shin.bind,foot=pivot(leg,ankle);
      foot.joint.scale.set(monster?.92:iron?1.2:woman?1.02:1.08,1,monster?.94:iron?1.06:woman?.98:1.06);
      hips.push(hipJoint.joint);knees.push(shin.joint);feet.push(foot.joint);
      const lb=monster?1:B.leg;
      const trousered=!monster&&!tac&&(civ||is('kingpin','loki-suit','docock','thor-street'));
      const li=+(s>0);if(tac)gear.push({s,upperLeg,leg,thigh,knee,ankle});
      lay(upperLeg,trews,{k:'thigh',i:li,...(brute?raw:{})});const over=trousered&&!is('thor-street');lay(leg,monster?pelt:trews,{k:'shin',i:li,hem:over,end:over?2.11:monster?2.16:tac?1.66:mk50?2.05:2.0,...(mk50?{vee:[.07,0]}:{}),...raw});
      if(is('hulk'))lay(leg,sided(trews),{k:'cuff',limb:'leg',i:li,s0:.86,s1:1.3,off:.009,rag:.085});
      slim.set(upperLeg,(m,lo,hi,r)=>lay(upperLeg,dressing(m),{k:'cuff',limb:'leg',i:li,s0:lo,s1:hi,off:cuffOff(r,lo,hi,.106,.088)}));
      slim.set(leg,(m,lo,hi,r)=>lay(leg,dressing(m),{k:'cuff',limb:'leg',i:li,s0:1+lo,s1:1+hi,off:cuffOff(r,lo,hi,.092,.06)}));
      // The knee is exactly as wide as the thigh and shin it joins.
      const kb=(monster?1.15:homemade?1.09:1)*lb;
      plug(ball(leg,trews,...knee,(trousered?.0795:.0745)*kb,.076*kb,(trousered?.0785:.076)*kb,trousered&&!LOD?12:undefined)).scale.multiplyScalar(.93);
      if(brute){
        const [x,y,z]=knee;
        horns(leg,'knee'+s,[[[x,y+.03,z+.075],[s*.2,.45,1],.13,.05,.35],[[x+s*.07,y-.005,z+.05],[s*.8,.3,.7],.07,.03]],skin);
      }
      if(!monster&&!homemade&&!voided&&!king&&!is('civilian','loki-suit','docock')&&!mk50){
        section(leg,boot,knee,ankle,ww?.11:.31,.56,.09,.086);
        section(leg,boot,knee,ankle,.56,1,.086,.061);
      }
      if(!monster)ball(leg,boot,...ankle,.051*lb,.053,.053*lb,8);
      if(iron){
        // Gold over red on thigh and calf, dark joints between the plates.
        const trim=(on,leg,s0,s1,off,slant=0)=>lay(on,gilt,{k:'cuff',limb:leg?'leg':'arm',i:li,s0,s1,off,slant});
        // The outside of the limb is at the angle -s*a.
        if(mk50){lay(leg,shell,{k:'cuff',limb:'leg',i:li,s0:.8,s1:1.13,off:.015,arc:[-1.1,1.1],pad:1});lay(upperLeg,light,{k:'cuff',limb:'leg',i:li,s0:.24,s1:.34,off:.005,arc:[-s*.96-.09,-s*.96+.09],pad:2});}
        else{
        trim(upperLeg,1,.24,.86,.0035,s*.13);trim(leg,1,1.13,1.19,.003);
        section(upperLeg,gun,thigh,knee,.9,1,.085);section(leg,gun,knee,ankle,0,.09,.085);
        const o=at(leg,cushGeo,shell);o.position.set(knee[0],knee[1]-.004,knee[2]+.062);o.scale.set(.105,.15,.058);const q=at(leg,cushGeo,gilt);q.position.set(knee[0],knee[1]+.052,knee[2]+.074);q.scale.set(.062,.03,.05);}
        if(weld||hover||fly)jet(S,foot.bind,ankle,s);
        if(!mk50||weld||hover||fly)ball(foot.bind,light,ankle[0],ankle[1]-.093,ankle[2]+.049,mk50?.03:.047,.006,mk50?.05:.077);
      }
      if(spidey&&!homemade)section(leg,ironSpider||integrated?gold:onyx,knee,ankle,.29,.334,.092);
      if(is('sentry'))section(leg,gold,knee,ankle,.285,.325,.096);
      if(homemade){
        section(leg,spiderBase,knee,ankle,.76,.931,.081,.072);
        section(leg,web,knee,ankle,.915,1,.071);
        ball(foot.bind,white,ankle[0],ankle[1]-.075,ankle[2]+.051,.076,.017,.142);
      }
      if(cap)section(leg,boot,knee,ankle,ww?.09:.27,ww?.17:.36,.093);
      if(is('daredevil','bullseye'))ball(leg,onyx,knee[0],knee[1],knee[2]+.034,.06,.08,.05);
      const shoeAt=[ankle[0],ankle[1]-.092,ankle[2]];
      if(mk50)at(foot.bind,()=>sabaton(1),nanoPlain('#474b53')).position.set(...shoeAt);
      if(flesh)soles.push({bind:foot.bind,at:ankle.slice(),high:.092});else at(foot.bind,()=>monster?footGeo(s):mk50?sabaton(0):shoeGeo(voided?'bare':'shoe'),monster?skinMat(skin):boot).position.set(...shoeAt);
      if(!monster&&!voided&&!mk50)at(foot.bind,()=>shoeGeo('sole'),homemade?white:iron?gun:spidey&&!homemade?boot:'#1d1b1a').position.set(...shoeAt);
      // Rest pose: upper arms hang close to the ribs, elbows soft, hands by the thighs.
      const sx=wide*(monster?.95:king?.92:.845),a=[s*sx,monster?.512:.488,0],e=monster?[s*.425,.235,.02]:[s*(sx+.04),.228,-.028],w=monster?[s*.425,-.014,.11]:[s*(sx+.05),-.07,.05];
      if(fly){
        if(sam){e.splice(0,3,s*.469,.303,.025);w.splice(0,3,s*.555,.031,.112);}
        else if(iron&&s<0){e.splice(0,3,s*.374,.25,.037);w.splice(0,3,s*.49,-.023,.082);}
        else {e.splice(0,3,s*.27,.81,.04);w.splice(0,3,s*.26,1.09,.045);}
      }
      if(hover||weld){e.splice(0,3,s*.38,.248,-.03);w.splice(0,3,s*.5,-.015,.036);}
      if(voided){e[0]=s*.36;w[0]=s*.46;}
      if(bound){w.splice(0,3,s*.077,.115,.33);e.splice(0,3,s*.242,.25,.083);}
      if(hold&&(bound||s>0)){e.splice(0,3,s*.234,.237,.132);w.splice(0,3,s*.077,.295,.395);}
      if(passenger){e.splice(0,3,s*.26,.576,.24);w.splice(0,3,s*.1,.495,.48);}
      if(swing&&carry&&s<0){e.splice(0,3,-.362,.255,.103);w.splice(0,3,-.348,.217,.4);}
      const arm=armRig(trunk,a,e,w,s),{upper,fore,hand}=arm;
      arm.bindA=a.slice();arm.bindE=e.slice();arm.bindW=w.slice();
      // The middle of the closed hand, in the palm's frame: where the middle of what it holds goes. A giant's fist closes further out.
      arm.grip=monster&&folk()?new T.Vector3(0,-.092,.032):gripCentre.clone();
      arms.push(arm);hands.push(hand);
      const bulky=(monster?1.34:woman?.85:spidey?.89:B.arm)*(monster||iron?1:.86);
      const sleeve=is('thor')?finish('#929399','mail'):is('wong')?finish('#2d2a4c'):spidey?(homemade||ffh||integrated?spiderBase:web):is('hawkeye')||tees?skin:is('hawkeye-2021')?finish('#2c1f42'):is('katebishop')?finish('#45286a'):suit;
      // A small round fills the socket when the arm lifts; the deltoid rides on the arm.
      const blended=!monster&&!iron&&!spidey&&!is('thor');
      plug(ball(trunk,suit,a[0]-s*(blended?.022:.012),a[1]-(blended?.02:.006),a[2],.074*bulky,.074*bulky,.08*bulky,8)).scale.multiplyScalar(.8);
      const foreM=sam?navy:homemade||ffh||integrated?spiderBase:is('sentry')?navy:is('hawkeye-2021','katebishop','wong')?sleeve:cap||spidey?boot:is('thor')?gun:is('hawkeye')||tees?skin:suit;
      // A short sleeve stands open round the arm, so its inside shows.
      const lined=m=>{const key='lined'+m.uuid;if(!materials.has(key)){const c=m.clone();c.side=T.DoubleSide;if(m.defines)c.defines={...m.defines};c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;materials.set(key,c);}return materials.get(key);};
      const ai=+(s>0),dressed=m=>m===skin?skinMat(skin):cloth(m,weave),bare=m=>m===skin?{skin:true,tint:flesh}:{},skinArm=sleeve===skin&&foreM===skin&&!monster&&folk();
      if(!skinArm)lay(upper,monster?pelt:iron?plated:dressed(sleeve===suit&&!spidey?fabric:sleeve),{k:'upper',i:ai,webbed:sleeve===web,seam:seamed?4:1,...bare(sleeve),...raw});if(!skinArm)lay(fore,monster?pelt:iron?plated:dressed(foreM),{k:'fore',i:ai,...bare(foreM),...raw});
      if(sleeve!==suit&&!spidey||ffh||integrated)lay(upper,tees?lined(cloth(fabric,weave)):cloth(spidey?web:fabric,weave),{k:'cap',i:ai,webbed:spidey,...(tees?{s1:.5,off:.0075,taper:woman?.2:btype==='heroic'?.2:.27}:{})});
      // The dark cloth of the sides runs on down the inside of the sleeve.
      const inside=(m,s0,s1,mid,half)=>lay(upper,cloth(m,weave),{k:'cuff',limb:'arm',i:ai,s0,s1,off:.002,arc:[mid-half,mid+half]});
      if(spidey&&!homemade&&!ffh&&!integrated)inside(spiderBase,.3,1,s*1.45,.8);
      if(cap&&!ww)inside(finish('#8b929b'),.8,1.17,s*.35,.85);
      slim.set(upper,(m,lo,hi,r)=>lay(upper,dressing(m),{k:'cuff',limb:'arm',i:ai,s0:lo,s1:hi,off:cuffOff(r,lo,hi,.095,.083)}));
      slim.set(fore,(m,lo,hi,r)=>lay(fore,dressing(m),{k:'cuff',limb:'arm',i:ai,s0:1+lo,s1:1+hi,off:cuffOff(r,lo,hi,.081,.05)}));
      plug(ball(fore,sleeve,...e,.066*bulky,.067*bulky,.066*bulky)).scale.multiplyScalar(.88);
      if(iron){
        const trim=(on,s0,s1,off)=>lay(on,gilt,{k:'cuff',limb:'arm',i:+(s>0),s0,s1,off});
        if(mk50)lay(upper,light,{k:'cuff',limb:'arm',i:+(s>0),s0:.615,s1:.725,off:.005,arc:[-s*1.12-.115,-s*1.12+.115],pad:2});
        else{trim(upper,.34,.85,.0035);trim(fore,1.14,1.24,.003);trim(fore,1.82,1.88,.003);section(upper,gun,a,e,.89,1,.075);section(fore,gun,e,w,0,.09,.075);}
        if(mk50)for(const [s1,off,dip] of [[.26,.01,.19],[.15,.017,.15]])lay(upper,plated,{k:'cap',i:+(s>0),s1,off,vee:[dip,-s*1.4]});
        else lay(upper,plated,{k:'cap',i:+(s>0),s1:.31,off:.014});
      }
      if(spidey){
        if(homemade)section(fore,black,e,w,.016,.066,.083);
        if(ffh||integrated){section(fore,web,e,w,.42,1,.083,.066);section(fore,integrated?gold:black,e,w,.4,.44,.086);}
        if(integrated)section(upper,gold,a,e,.2,.235,.104);
        if(homemade){
          section(fore,web,e,w,.487,1,.091,.069);
          section(fore,onyx,e,w,.63,.84,.089);
          section(fore,steel,e,w,.697,.76,.092);
        }else if(!raimi&&!tasm){
          if(ironSpider)for(const t of [.42,.6])section(upper,gold,a,e,t,t+.03,.1);
          section(fore,ironSpider?gold:black,e,w,.73,.849,.069,.064);
          const emitter=vec(e).lerp(vec(w),.8);
          ball(fore,gun,emitter.x,emitter.y,emitter.z+.055,.037,.025,.024);
        }
      }
      if(cap&&!ww){
        section(fore,suit,e,w,0,.26,.078,.088);
        for(const t of [.42,.68])section(fore,hide,e,w,t,t+.09,.085,.075);
      }
      if(is('daredevil','bullseye')){
        const red=is('daredevil');
        section(upper,red?finish('#4a0a12'):onyx,a,e,.23,red?.27:.47,.103);
        section(fore,onyx,e,w,red?.62:.49,.93,.081,.059);
        if(red){
          section(upper,finish('#4a0a12'),a,e,.69,.73,.09,.084);
          section(upperLeg,onyx,thigh,knee,.2,.25,.115);
        }
      }
      // Loki's shoulders: two gold plates, one over the other.
      if(lokian){lay(upper,gold,{k:'cap',i:ai,s1:.27,off:.014,vee:[.09,-s*1.1]});lay(upper,gold,{k:'cap',i:ai,s1:.15,off:.021,vee:[.07,-s*1.1]});}
      if(is('blackwidow')){
        section(fore,gun,e,w,.52,.94,.071);
        for(let i=0;i<5;i++)section(fore,steel,e,w,.55+i*.08,.578+i*.08,.073);
      }
      if(lokian&&!bound){section(fore,gold,e,w,.2,.9,.077,.057);section(fore,gold,e,w,.2,.29,.09);}
      if(is('strange','wong'))for(let j=0;j<4;j++)section(fore,is('wong')?'#7f9db0':hide,e,w,.28+j*.16,.41+j*.16,.078-j*.004);
      if(brute)horns(fore,'elbow'+s,[[[e[0]+s*.02,e[1]+.01,e[2]-.07],[s*.35,.35,-1],.17,.05,-.3],[vadd(vadd(e,vsub(w,e),.28),[s*.075,0,-.03]),[s*.9,.5,-.5],.085,.032],[vadd(vadd(e,vsub(w,e),.55),[s*.062,0,-.02]),[s*.9,.5,-.5],.065,.026]],skin);
      if(is('sentry'))for(const t of [.02,.85])section(fore,gold,e,w,t,t+.1,.081-.021*t);
      if(sam){
        section(upper,navy,a,e,.26,.69,.105,.098);
        section(upper,red,a,e,.64,.74,.102);
        section(fore,suit,e,w,.82,.96,.067,.059);
      }
      if(is('blackwidow','daredevil','bullseye')){
        box(trunk,onyx,s*.152,.06,.013,.03,.08,.08);
        section(upperLeg,onyx,thigh,knee,.42,.52,.115);
      }
      if(is('hawkeye')&&s<0)section(fore,onyx,e,w,.06,.9,.082,.062);
      if(bound)section(fore,steel,e,w,.73,1,.078);
      // A real hand: palm, thumb and four fingers in the pose's grip.
      const palm=group(hand,0,0,0);
      palm.scale.setScalar((monster?1.62:iron?1.06:woman?.9:1)*(btype==='child'?.94:1)*(monster?1:Math.sqrt(bulky/(iron?.96:.83))));
      const style=handOpt||handStyle(s);
      const nude=gloves===skin&&!voided;
      if(skinArm){
        // A bare arm is one skin from under the sleeve to the fingertips, on the pose the figure ends in.
        const f=folk(),face=f.face(kind),get=()=>{
          root.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(trunk.matrixWorld).invert(),at3=o=>new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).toArray(),L=[at3(arm.shoulder),at3(arm.elbow),at3(arm.hand)],P=new T.Matrix4().multiplyMatrices(inv,palm.matrixWorld).elements.slice(),q=.108*bulky,h=.1*palm.scale.x;
          return f.arm({recipe:face.r,side:s,gloved:!nude,lod:mine?near():2,j:{arms:[L,L]},palms:[P,P],hands:[handPoses[style],handPoses[style]].map(p=>p||handPoses.relaxed),wide:[g.scale.x,g.scale.z],girth:{arm:q*(tees&&btype==='heroic'?1.2:1),fore:q*(tees&&btype==='heroic'?1.08:1),thigh:.1,shin:.1,hand:h,foot:.1},chest:[[.1,.1],[.1,.1]],scale:[1,1,1],gain:1.25});
        };
        at(trunk,get,realSkin(skin));levels[levels.length-1].turns=true;
        if(!nude)at(palm,()=>f.hand({recipe:face.r,side:s,name:style,pose:handPoses[style]||handPoses.relaxed,lod:near(),gloved:true,puff:.0024}),gloves),levels[levels.length-1].hand=true;   // the glove over it
      }else if(!flesh)at(palm,()=>handGeo(style,s,nude,monster||iron,civ?(btype==='child'?'c0':woman?'f0':'m0'):kind),nude?(folk()&&!monster&&!iron?realSkin(skin):skinMat(skin)):gloves),levels[levels.length-1].hand=folk()&&!monster&&!iron;
      arm.palm=palm;arm.style=style;
      if(casting||fall)arm.wrist.hint=[s*.25,.1,1];
      else if(punch&&s>0||throwing&&!(is('thor')&&s<0))arm.wrist.hint=[0,-1,.2];
      else if(pose==='gesture'&&s>0)arm.wrist.hint=[-s*.3,1,.3];
      else if(iron&&(hover||weld||fly))arm.wrist.hint=[0,0,1];
      else if(swing||pull||passenger)arm.wrist.hint=[0,0,1];
      arm.orient();
      if(iron)for(const [m,r,z] of [[gun,.03,.018],[light,.022,.024]])ball(palm,m,0,-.052,z,r,r,.007);
      if(mk50)at(palm,()=>shared('hand/gold'+LOD,()=>{
        // Gold over the back of the hand: narrow at the wrist, cut into four over the knuckles.
        const back=(u,v,o)=>{const k=2*u-1,w=.021+.016*smooth(0,.7,v),tip=v>.7?(v-.7)/.3*(.006-.012*Math.abs(Math.sin(pi*4*u+pi/2))):0;return [k*w,-.03-.062*v+tip,-.0215-.0035*Math.sin(pi*Math.min(1,v*.8+.1))+.009*k*k-o];};
        return grid([16,8,4][LOD],[6,3,2][LOD],(u,v)=>back(1-u,v,v===0||v===1||u===0||u===1?-.004:.0015));}),gilt);
      if(iron&&(hover||weld&&s<0||fly))hand.rotation.x=pi/2;
      if(iron&&weld&&s>0)K.glow({add:o=>hand.add(o)},'#c1fbff',.31,0,0,.082,.79);
      if(casting){
        const color=is('wong')?'#ffaf42':'#ff8227';
        const disc=K.spell({add:o=>hand.add(o),up:f=>S.up?.(f)},0,.028,.137,.401,
          {col:color,spin:s*(is('wong')?.84:1.24)});
        const rim=mesh(disc,shared('spell-rim',()=>new T.TorusGeometry(.38,.006,6,60)),K.emis(color,2.7));
        rim.castShadow=false;
      }
    }
    // The joints as they were built, in the trunk's frame: the pose the shared patches are laid on.
    const restJ={arms:arms.map(q=>({p:[q.bindA,q.bindE,q.bindW],z:[0,0,1]})),legs:hips.map((h,i)=>({p:[h.position.toArray(),knees[i].position.toArray(),feet[i].position.toArray()],z:[0,0,1]}))};
    const loose=garb==='hoodie'||garb==='sweater'||garb==='plain'||garb==='top'&&0||garb==='crew'?.0075:garb==='tee'?.0055:0,cl=weave==='cloth'||baggy;
    const spec={B,top:{trunk:loose},sleeve:{fold:tees?.0006:civ||king||is('loki-suit','docock','wong','strange','thor-street')?garb==='suit'?.0026:.0036:is('thor','loki','loki-muzzled','hawkeye')?.0012:.0006},trouser:{fold:baggy?garb==='suit'||king?.0026:.0036:.0008},armForm:mk50?'armNano':iron?'armPlate':monster?'armGiant':weave==='cloth'&&!tees?'armCloth':'armSkin',legForm:mk50?'legNano':iron?'legPlate':monster?'legGiant':baggy?'legCloth':'legSkin',
      armBulk:B.arm*(woman?.79:weave==='cloth'&&!tees?.81:btype==='heroic'?.88:.82)*(king?1.25:1),legBulk:B.leg*(baggy?.9:btype==='heroic'?.94:.9)*(king?1.12:1),seed:R3()*6|0};
    if(iron)Object.assign(spec,{sleeve:{fold:0},trouser:{fold:0},armBulk:B.arm,legBulk:B.leg,shoulderK:.05});
    if(monster){
      Object.assign(spec,{bare:brute,top:{trunk:0},sleeve:{fold:0},trouser:{fold:brute?0:.0045,to:1.02},armBulk:1,legBulk:1,shoulderK:.07,extraK:.055,
        // The neck, and the slope of muscle from it to the shoulders.
        extra:()=>{const z=B.lean,cap=(a,b,p,q)=>{const d=vsub(b,a),l=vdot(d,d);return (x,y,w)=>{const u=x-a[0],v=y-a[1],k=w-a[2],t=clamp01((u*d[0]+v*d[1]+k*d[2])/l);return Math.hypot(u-d[0]*t,v-d[1]*t,k-d[2]*t)-(p+(q-p)*t);};};
          const N=[cap([0,.5,-.01],[0,.79,z-.008],.112,.06),...sides.map(s=>cap([s*.03,.672,z*.6-.05],[s*.25,.572,-.03],.05,.064)),...sides.map(s=>cap([s*.058,.76,z-.035],[s*.02,.585,.07+z*.35],.02,.017))];
          return (x,y,w)=>{if(y<.4)return 9;let d=N[0](x,y,w);for(let i=1;i<5;i++)d=sminK(d,N[i](x,y,w),i<3?.06:.022);return d;};}});
    }
    const rest=bodyField(restJ,spec);
    // The point of the laid body in the direction of (x, z) at height y: what costume seams and badges are pinned to.
    const hug=(x,y,z,off=0,F=rest.top)=>{const n=vnorm([x,0,z-TZ]),d=onField(F,[0,y,TZ],n,Math.max(.06,Math.hypot(x,z-TZ)*.95),.07,-off);return [n[0]*d,y,TZ+n[2]*d];};
    // The front of the laid body at (x, y), and what is cut to lie on it: panels (rows of [y, left, right]) and straps.
    const lie=(x,y,off=0,F=rest.top)=>{
      let z=hug(0,y,1,off,F)[2];for(let i=0;i<8;i++){const p=hug(x,y,z,off,F),d=Math.abs(p[0]-x);z=p[2];if(d<.0008)break;}
      return z;
    };
    // The same behind; and both as points, for emblems.
    const lieBack=(x,y,off=0)=>{let z=hug(0,y,-1,off)[2];for(let i=0;i<8;i++){const p=hug(x,y,z,off),d=Math.abs(p[0]-x);z=p[2];if(d<.0008)break;}return z;};
    const onto=(x,y,off)=>[x,y,lie(x,y,off)],ontoBack=(x,y,off)=>[x,y,lieBack(x,y,off)];onto.side=1;ontoBack.side=-1;
    // The skirt of a coat (see skirtPatch), in the pose of the legs; `trim` runs a cord down its front edges.
    const skirt=(m,p,trim)=>{
      const o=lay(trunk,sided(m),{k:'skirt',...p});o.morphTargetInfluences=[0];
      if(trim)lay(trunk,trim,{k:'skirt',...p,trim:true});
      return o;
    };
    if(coat)skirt(cloth(suit,weave),{open:.12,len:.6,flare:.16,...coat});
    if(gown)skirt(cloth(finish(gown.color||'#4a4f5c')),{open:.0,len:gown.len||.52,flare:gown.flare??.16,wave:.016});
    const cut=(m,rows,off,depth=.007,side=1,cols=6)=>{
      const out=[rows[0]];
      for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],n=Math.max(1,Math.ceil(Math.abs(b[0]-a[0])/(lod?.09:.035)));for(let k=1;k<=n;k++)out.push(a.map((v,q)=>v+(b[q]-v)*k/n));}
      return shellPanel(trunk,m,out,(x,y)=>lie(x,y,off),depth,side,cols);
    };
    const strap=(m,path,w=.036,off=.004,t=.006)=>{
      const c=K.curve(path),n=lod?6:14,E=[[1,-.004],[1,t],[.8,t+.0012],[-.8,t+.0012],[-1,t],[-1,-.004]];
      return mesh(trunk,grid(5,n,(u,v)=>{
        const p=c.getPoint(v),q=c.getTangent(v),N=vnorm([p.x,0,p.z-TZ]),S=vnorm([q.y*N[2]-q.z*N[1],q.z*N[0]-q.x*N[2],q.x*N[1]-q.y*N[0]]),[e,h]=E[Math.round(u*5)];
        return hug(p.x+S[0]*e*w/2,p.y+S[1]*e*w/2,p.z+S[2]*e*w/2,off+h);
      }),m);
    };
    // The knitted band round the neck of a pullover.
    // Round the neck of the head the figure wears, which a scene may have taken from another figure, it keeps clear of the skin, and is made
    // again when the head turns. Without such a head it is the plain collar.
    let neckOf=null,tucked=0;
    const round=(m,make)=>{tucked=.22;const o=at(trunk,()=>make(neckOf&&neckOf()),m);if(neckOf)levels[levels.length-1].turns=true;return o;};
    const rib=(m,h=.012,off=.004)=>round(m,N=>grid(LOD?12:28,4,(u,v)=>{
      const th=-u*2*pi,c=Math.cos(th),j=Math.round(v*4),k=[[-h,-.001],[-h*.8,off],[h*.5,off],[h*.8,off*.3],[h*.3,-.004]][j],y=.622-.022*Math.max(0,.4+.6*c)**2+k[0];
      const p=hug(.07*Math.sin(th),y,TZ+.07*c,k[1]);if(!N)return p;
      const a=Math.atan2(p[0],p[2]-TZ),r=Math.hypot(p[0],p[2]-TZ),n=N(a,y),want=n+[.001,.0035,.0035,.002,-.003][j];return want>r||j===4&&n>.03?[p[0]*want/r,y,TZ+(p[2]-TZ)*want/r]:p;
    }));
    // A turned-down collar round the neck: a stand, a fold and a leaf that ends in two points. fall: how far it comes down.
    const collar=(m,{y=.64,fall=.034,gap=.2,point=.018,r=.004,lean=.012}={})=>{
      const nk=B.neck,build=N=>grid(LOD?12:28,5,(u,v)=>{
        const th=Math.min(2*pi-gap,Math.max(gap,gap+(2*pi-2*gap)*u)),c=Math.cos(th),q=Math.sin(th),f=Math.max(0,c),tip=Math.pow(f,5)*point;
        const top=y+.014*(1-c)/2-.012*f,k=[[-.03,-.001],[0,0],[.0045,.004],[-fall*.3-tip*.3,.0075],[-fall*.75-tip*.7,.0075+lean*.7],[-fall-tip,.0085+lean]][Math.round(v*5)];
        const rx=.0635*nk+r+k[1],zf=.0515*(.55+.45*nk)+r+k[1]+.006*f,zb=.084*(.4+.6*nk)+r+k[1],zc=(zf-zb)/2,rz=(zf+zb)/2,p=[q*rx,top+k[0],zc+c*rz];if(!N)return p;
        const a=Math.atan2(p[0],p[2]-TZ),d=Math.hypot(p[0],p[2]-TZ),want=N(a,p[1])+k[1]+.0035;return want>d?[p[0]*want/d,p[1],TZ+(p[2]-TZ)*want/d]:p;
      }),o=gap>.3?mesh(trunk,build(),m):round(m,build);
      o.material=o.material.clone();o.material.side=T.DoubleSide;return o;
    };
    // Standing at ease: weight on one leg, the other knee soft, hips tilted
    // over the supporting leg and the arms hanging loosely.
    const atEase=(pose==='stand'||pose==='watch')&&!monster&&!voided&&!iron;
    if(atEase){
      const f=R2()<.5?0:1,sf=f?1:-1;
      hips[f].rotation.set(-.07,0,sf*.045);knees[f].rotation.x=.16;feet[f].rotation.x=-.06;
      hips[1-f].rotation.z=sf*.012;
      trunk.rotation.z=-sf*.02;
      for(const s of sides)if(!(bound||hold&&s>0))arms[+(s>0)].reach(s*(wide*(king?.92:.845)+(woman?.05:.04)+.025*R2()),-.108+.03*R2(),.015+.045*R2(),s*.22,-.1,-1);
    }
    if(bound)bone(trunk,gun,[-.125,hold?.278:.145,hold?.33:.284],[.125,hold?.278:.145,hold?.33:.284],.021);
    // Everyone whose own face shows has a head from core/people.js, when its numbers are in; the bare neck comes with it.
    let hairdo=null,beardDo=null,necked=true;const real=!iron&&!voided&&!spidey&&!monster&&!tac&&!is('bullseye')&&folk();
    if(!monster){const neckMat=iron&&!mk50?gun:mk50?shell:spidey||voided||is('bullseye','daredevil')||tac?suit:skin;
      const bare=neckMat===skin&&!voided;necked=bare;if(!(bare&&real))at(trunk,()=>{const g=neckGeo(B,!woman&&btype!=='child',bare);return bare||!real?g:shared('neck/low'+B.key+LOD,()=>{const n=g.clone(),P=n.attributes.position;for(let i=0;i<P.count;i++)P.setXYZ(i,P.getX(i)*.95,.54+(P.getY(i)-.54)*.86,P.getZ(i)*(P.getZ(i)<0?.68:.9));n.computeVertexNormals();return n;});},bare?skinMat(skin):mk50?material('#17131a',.45):cloth(neckMat,'tight'));
    }
    const head=group(trunk,0,brute?.724:monster?.792:iron?.784:.777,brute?.171:monster?.064:iron?.018:.026);head.rotation.x=fly?-1.15:casting?-.36:-trunk.rotation.x*.75;
    if(sam&&fly){head.rotation.x=-1.56;head.position.z=-.064;}
    if(mk50){head.scale.set(.815,.715,.785);head.position.y-=.006;}else head.scale.set(monster?.66:king?.665:iron?.84:spidey?.85:woman?.79:.803,monster?.625:iron?.745:woman?.72:.726,monster?.66:iron?.785:.765);
    const mask=cap||iron||spidey||is('daredevil','bullseye');
    const htype=brute?'a':monster?'h':btype==='child'?'c':woman?'f':'m',cowl=cap||is('daredevil');
    // No two of a crowd have quite the same hair or complexion. The materials keep their plain colours, which
    // scenes look figures up by; a still mixes these in when it bakes the figure (stillkit.js).
    const tinted=(o,t)=>{if(t){o.userData.tint=t;o.userData.tintOf=o.material;}return o;};
    // Whose face it is: civilians draw one from the crowd's, each hero has their own. The young outfits (mj, student) never draw one of the old faces.
    const cast=PEOPLE[htype],crowdFace=civ?(n=>htype==='f'&&outfit==='mj'?[0,1,3,3,4,0][n]:htype==='m'&&outfit==='student'?[0,1,4,3,4,0][n]:n)(R3()*cast|0):(({thor:1,'thor-street':1,loki:3,'loki-muzzled':3,'loki-suit':3,hawkeye:2,'hawkeye-2021':2,strange:5,wong:4,docock:2,falcon:0,kingpin:4,sentry:3,cap:0,'cap-ww2':0,daredevil:3,blackwidow:1,katebishop:0})[kind]||0)%cast;
    const big=flesh?brute?1.04:1.15:woman?.96:1,who=real||flesh?(given.head||(civ?htype+crowdFace+(['#704634','#bf805d'].includes(skin)?'/af':''):kind))+'@'+[...head.scale.toArray(),g.scale.x,g.scale.z,big].map(v=>+v.toFixed(4)).join():crowdFace;
    const iris=monster?1:civ?(['#704634','#bf805d'].includes(skin)?(R3()<.7?3:0):R3()*3.4|0):is('thor','thor-street','sentry','cap','cap-ww2','strange','loki','loki-muzzled','loki-suit')?2:is('blackwidow','hawkeye','hawkeye-2021')?1:is('falcon','wong')?3:0;
    const shade=!civ?null:(()=>{const v=R3(),k=.75+.6*R3();return v<.13&&crowdFace<3?[3.4+k,4.4+k,5.6+k]:v<.3?[k*1.5,k*1.35,k*1.1]:v<.62?[k*.32,k*.36,k*.42]:[k,k,k];})();
    const faceSkin=real?realSkin(skin):skinMat(skin);let visage=null,scalpLine;
    // A head of core/people.js: skin with the neck, eyes, lashes, brows, and teeth when the mouth is open. Made again when the figure is
    // settled, on the angle the head ends up at; until then a light one stands in.
    const wholeSkin=()=>{
      let last=null;const f=folk(),face=f.face(who.split('@')[0]),inv=new T.Matrix4(),rel=o=>new T.Matrix4().multiplyMatrices(inv,o.matrixWorld).elements.slice();
      const get=()=>{
        root.updateWorldMatrix(true,true);inv.copy(trunk.matrixWorld).invert();
        const J=mine?jointsOf(mine):null,at=o=>new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).toArray();
        const want={recipe:face.r,face:mine?mine.face:given.face,lod:mine?Math.floor(near()):2,scale:head.scale.toArray(),wide:[g.scale.x,g.scale.z],big,lean:brute?.05:.02,flush:.25,lip:.35,brow:brute?0:.4,
          j:{arms:arms.map(a=>[at(a.shoulder),at(a.elbow),at(a.hand)]),legs:hips.map((h,i)=>[at(h),at(knees[i]),at(feet[i])])},front:J&&J.legs.map(l=>l.z),head:rel(head),palms:arms.map(a=>rel(a.palm)),hands:arms.map(a=>{const p=handPoses[a.style]||handPoses.relaxed;return p.wrap?{...p,f:p.f.map(q=>q.map((v,k)=>v*[.94,.8,.7][k]))}:p;}),
          soles:soles.map(q=>({m:rel(q.bind),at:q.at,high:q.high})),...(brute?{gain:2.1,girth:{arm:.2,fore:.27,thigh:.16,shin:.19,hand:.24,foot:.17},chest:[[.112,.125],[.184,.176]]}:{gain:1.7,girth:{arm:.24,fore:.285,thigh:.172,shin:.21,hand:.24,foot:.175},chest:[[.118,.132],[.212,.192]],trousers:{from:-.14,to:1.42,off:.012,fold:.006,rag:.05}})},key=JSON.stringify(want);
        if(!last||last[0]!==key)last=[key,f.body(want)];return last[1];
      };
      const part=(name,m,fit)=>{const o=at(trunk,()=>{const q=get()[name];return q?(fit?fit(q):q):EMPTY;},m);levels[levels.length-1].turns=true;return o;};
      const o=part('skin',realSkin(skin));mark(o);if(!brute)part('cloth',sided(cloth(legs,'cloth')));
      const eye=part('eyes',realEyes(),q=>eyesOf(q));eye.castShadow=false;const lash=part('lash',darkLash());lash.castShadow=false;part('teeth',ivory());return o;
    };
    const mark=o=>{o.name='skin';},eyesOf=q=>folk().keep('eyesof'+iris+q.uuid,()=>{const n=q.clone(),U=n.attributes.uv,c=new Float32Array(U.count*3).fill(1);for(let i=0;i<U.count;i++)U.setX(i,(U.getX(i)+iris)/4);n.setAttribute('color',new T.BufferAttribute(c,3));return n;});
    const darkLash=()=>shared('lashmat',()=>std('#1b1412',.7,0,{side:T.DoubleSide})),ivory=()=>shared('teethmat',()=>std('#e8dfcf',.25,0,{vertexColors:true,side:T.DoubleSide}));
    const realHead=()=>{
      const f=folk(),face=f.face(who.split('@')[0]),scale=head.scale.toArray(),wide=[g.scale.x,g.scale.z],M4=new T.Matrix4();
      let first=null;const get=()=>{const h=first&&first.parent&&first.parent.parent?first.parent:head;h.updateMatrix();const e=M4.copy(h.matrix).invert().elements;return f.head({recipe:face.r,face:mine?mine.face:given.face,lod:mine?near():2,scale,wide,big,trunk:[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],e[12],e[13],e[14]],stubble:beardOpt===''?0:face.stubble,brow:(face.brow||0)*(LOD?1.6:1),browTint:browTint(),lip:face.lip,collar:necked&&civ?0:.2,tuck:tucked,...(hairdo?{scalp:{line:folk().STYLES[hairdo].line,tint:hairTint()}}:{}),...(beardDo?{beard:{style:beardDo,tint:hairTint()}}:{})});};
      const part=(name,m,fit)=>{const o=at(head,()=>{const q=get()[name];return q?(fit?fit(q):q):EMPTY;},m);levels[levels.length-1].turns=true;return o;};
      const o=first=part('skin',faceSkin);
      NECK.set(first,()=>{const q=get();return [q.P,q.skin.uuid];});
      neckOf=()=>{
        let own=null;head.traverse(m=>{if(!own&&NECK.has(m))own=m;});if(!own)return null;
        const M=new T.Matrix4();for(let h=own.parent;h&&h!==trunk;h=h.parent){h.updateMatrix();M.premultiply(h.matrix);}
        const [P,id]=NECK.get(own)(),e=M.elements;return f.keep('neckline'+id+[...e].map(v=>v.toFixed(4)),()=>f.neckline(P,e,TZ));};
      const eye=part('eyes',realEyes(),eyesOf);eye.castShadow=false;const lash=part('lash',darkLash());lash.castShadow=false;part('teeth',ivory());
      if(!cowl)part('brow',lockMat(hairColor));
      return o;
    };
    // Under hair the skin is as dark as the hair is, whatever the complexion.
    const hairTint=()=>{const a=new T.Color(hairColor),b=new T.Color(skin);return ['r','g','b'].map((k,i)=>+Math.min(1.1,Math.max(.05,a[k]*(shade?shade[i]:1)*.8/Math.max(.02,b[k]))).toFixed(3));};
    // Brows under black hair are browner than it is, under fair hair darker.
    const browTint=()=>{const c=new T.Color(hairColor),l=.21*c.r+.72*c.g+.07*c.b;return +Math.min(2,Math.max(.55,Math.sqrt(.05/Math.max(.002,l)))).toFixed(2);};
    const hairColor=voided?skin:hairTone?hairTone:is('blackwidow')?'#863824':is('sentry','thor','thor-street')?'#d0a560':outfit==='mj'?'#301c19':outfit==='casual'?'#af8049':is('docock')?'#4a3324':is('civilian','hawkeye','hawkeye-2021')?brown:'#211e22';
    if(mk50)helmet50(head,shell,gilt,material('#17131a',.45),nanoPlain('#5a606a'));else if(iron)helmet(head,plated,gilt,gun);
    else if(voided)ball(head,skin,0,0,0,.127,.159,.136);
    else if(spidey||is('bullseye'))at(head,maskGeo,fabric);
    else{
      // One sculpted head: brow, sockets, cheekbones, nose, ears, jaw and chin.
      if(real)visage=realHead();else if(flesh)visage=wholeSkin();else visage=at(head,()=>tac?nearer(()=>underGeo(htype,who)):cowl||brute||sam&&hood?headGeo(htype,who):faceGeo(htype,who,scalpLine),brute?pelt:faceSkin);
      if(cowl&&real)at(head,()=>{const f=folk();return f.shell({recipe:f.face(who.split('@')[0]).r,name:kind+'cowl',lod:LOD,scale:head.scale.toArray(),wide:[g.scale.x,g.scale.z],big,off:.0045,rim:.004,soft:2,field:cap?capCowl:hornCowl});},fabric);
      else if(cowl)at(head,()=>cowlGeo(htype,cap?'eyes':-.0705,who),fabric);
      // Eyes are all that shows of a balaclava's wearer, so those keep theirs however far off they stand.
      if(!real&&!flesh&&(!cowl||cap)){const eyes=at(head,()=>(tac?nearer(()=>eyeGeo(htype,who,iris)):eyeGeo(htype,who,iris))||EMPTY,eyeMat());eyes.castShadow=false;if(tac)eyes.userData.print=true;}
    }
    if(tac){
      const H=headShape(htype,who),hard=material('#22252a',.12),block=(x,y,z,w,h,d,m=hard,rx=0)=>{const o=at(head,cushGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.x=rx;return o;};
      at(head,()=>balaGeo(htype,who),cloth(suit,'tight'));{const o=at(head,helmGeo,hard);if(real)o.scale.set(1.045,1.05,1.05);}
      block(0,.098,.146,.05,.05,.026,gun,-.25);
      for(const s of sides){
        block(s*.146,.064,-.012,.014,.02,.13,gun);
        block(s*.128,-.014,-.016,.046,.084,.07,onyx);
        strip(head,onyx,H,[[s*1.3,.03],[s*1.12,-.05],[s*.8,-.115],[s*.12,-.152]],.013,.0085,.003);
      }
      tube(head,onyx,.0042,[[-.128,-.045,.01],[-.112,-.078,.066],[-.052,-.082,.128]]);block(-.046,-.081,.131,.022,.014,.016,onyx);
      if(armor==='goggles')goggles(head,H,gun,'#0b0c10',true);
    }
    if(is('bullseye')){
      const H=headShape('k');for(const s of sides)lens(head,s,.6,'#050607','#3a3f48',H.front,.96);
      for(const q of [.013,.026])mesh(head,shared('mark'+q,()=>new T.TorusGeometry(q,.0026,5,28)),steel,0,.082,H.front(0,.082)+.004).rotation.x=-.3;
    }
    const hair=!tac&&(woman||lokian||coatSuit||is('strange','wong','docock','falcon','hulk','hawkeye','hawkeye-2021','civilian','sentry','thor'));
    if(hair||hairOpt){
      const color=hairColor;
      const style=hairStyles[hairOpt]!==undefined&&hairOpt?hairOpt:is('blackwidow')?'wavy':is('thor','thor-street')?'mane':is('katebishop','sentry')?'long':lokian||is('loki-suit')?'slick':
        is('docock')?'curly':is('hulk')?'crop':is('hawkeye','hawkeye-2021','falcon','wong')?'crew':is('strange')?'side':woman?(civ&&!outfit?pick2(['long','long','ponytail','bun']):'long'):
        outfit==='casual'?'swept':outfit==='tailored'?'side':outfit==='student'?'messy':outfit==='uniform'?'crew':outfit==='crew'||outfit?'short':
        civ?pick2(['short','short','side','side','crew','curly','messy','bald']):'short';
      const S=hairStyles[style];
      if(S&&visage&&!monster&&!(sam&&hood)){scalpLine=S.line;if(!real)visage.geometry=faceGeo(htype,who,scalpLine);}
      const grown=(make,o)=>{const f=folk(),fc=f.face(who.split('@')[0]),m=at(head,()=>make({recipe:fc.r,lod:mine?Math.floor(near()):2,scale:head.scale.toArray(),wide:[g.scale.x,g.scale.z],big,seed:civ?crowdFace:0,mid:mine&&!LOD&&mine.mid||0,...o})||EMPTY,lockMat(color));levels[levels.length-1].turns=true;levels[levels.length-1].hair=o.style;return tinted(m,shade);};
      if(S&&(real||flesh)){hairdo=style;grown(folk().hair,{style,hat:is('loki')?7.7:sam&&hood?-7.95:0,brim:hatted?7.72:0,...(is('strange')?{grey:7}:{})});}else if(S)tinted(at(head,()=>hairGeo(htype,style,who),hairMat(color)),shade);
      // Grey at the temples.
      if(is('strange')&&!real){const H=headShape(htype,who);for(const s of sides)for(const [o,w] of [[0,.02],[.17,.018]])strip(head,hairMat('#b5b2aa'),H,[[s*(1.14+o),.07],[s*(1.26+o),.038],[s*(1.35+o),.01]],w,.0112,.0012,.6);}
      const beard=beardOpt!==undefined?beardOpt:is('thor','thor-street')?'full':is('strange')?'goatee':civ&&!outfit&&!woman&&R2()<.18?'short':'';
      if(beard&&real){beardDo=beard===true?'short':beard;grown(folk().beard,{style:beardDo});}else if(beard)tinted(at(head,()=>beardGeo(htype,beard===true?'short':beard,who),hairMat(color)),shade);
    }
    // Opaque masks and eyewear sit on top of the face.
    if(mask||is('falcon','docock'))for(const s of sides){
      if(spidey){
        const H=headShape('k');
        if(homemade){
          if(s<0)strip(head,black,H,Array.from({length:13},(_,i)=>[(i/6-1)*pi,.012]),.03,.004,.004);
          ball(head,onyx,s*.05,.008,H.front(.05,.008)+.004,.036,.034,.02);
          ball(head,material('#1b2633',.36),s*.05,.008,H.front(.05,.008)+.017,.0275,.026,.011);
          mesh(head,shared('goggle-rim',()=>new T.TorusGeometry(.029,.0034,6,26)),steel,s*.05,.008,H.front(.05,.008)+.017);
        }else{
          lens(head,s,tasm?1.13:raimi?1.06:1.127,tasm?null:ironSpider?gold:'#08090e',raimi?steel:ironSpider?light:'#fcfffe',H.front,.93);
        }
      }else{
        if(iron||is('bullseye'))continue;
        if(cap)continue;
        const H=headShape(htype,who);
        if(is('daredevil'))lens(head,s,.6,'#1c0509','#a3121f',real?(x,y)=>Math.max(H.front(x,y-.012),H.front(x,y),H.front(x,y+.012))+.003:H.front,.96);
        else if(s>0)goggles(head,H,gun,sam?material('#a3131c',.45):'#0b0c10',sam);
      }
    }
    if(cap||sam){
      for(let i=-3;i<=3;i++){
        const x=i*.044;
        cut(i%2?white:red,[[.11,x-.022,x+.022],[.21,x-.022,x+.022],
          [.318-i*i*.0028,x-.022,x+.022]],.0025,.004,1,3);
      }
      if(sam)for(const s of sides){
        // The blue breast rises to the shoulders in a wing either side of the star.
        cut(navy,[[.325,0,.05],[.36,0,.1],[.41,0,.145],[.45,.0,.165],[.485,.028,.17],[.51,.085,.165],[.53,.13,.155]],.0045,.006,s);
        strap(white,[[s*.05,.345,.13],[s*.1,.385,.12],[s*.155,.45,.07]],.009,.011,.003);
      }
      starOn(trunk,white,.45,sam?.066:.101,onto,sam?.0125:.0045);
      for(const s of sides){
        if(cap){
          strap(ww?hide:navy,[[s*.125,.55,-.05],[s*.12,.5,-.11],[s*.1,.36,-.13],[s*.05,.16,-.12]],.034,.002,.007);
          for(const d of ww?[0]:[0,.03])tube(trunk,ww?hide:white,.009,[hug(s*(.075+d),.556-d*.5,.12,.004),hug(s*(.12+d),.53-d*.4,.09,.004),hug(s*(.15+d*.8),.53-d*.3,.03,.004)]);
          const Hc=headShape(htype,who),dome=(a,y)=>{const t=Math.acos(Math.min(1,Math.pow(clamp01((y-.058)/.128),1/.85))),k=Math.pow(Math.sin(t),.9);return [Math.sin(a)*.1385*k,y,-.022+Math.cos(a)*.166*k];},on=ww?(real?domeOn(Hc):dome):Hc,lift=ww?.0005:.0065;
          strip(head,white,on,[[s*.03,.118],[s*.12,.092],[s*.225,.064]],.0125,lift,.003);
          if(!ww)for(let j=0;j<3;j++)strip(head,white,Hc,[[s*1.12,.036-j*.0125],[s*1.4,.05-j*.0125],[s*1.72,.064-j*.014],[s*(2.02-j*.12),.076-j*.0165]],.0115,.0066,.003,.75);
          if(ww){
            if(s===1)at(head,()=>domeGeo(htype,who),navy);
            strap(hide,[[s*.075,.11,.12],[s*.1,.33,.13],[s*.13,.52,.07],[s*.12,.56,-.03]],.036,.002,.008);
            box(trunk,steel,s*.1,.318,lie(.1,.318,.012),.044,.034,.008);
          }
          for(let i=0;i<(ww?3:2);i++){
            box(trunk,ww?hide:navy,s*(.087+i*.042),.065,.116-i*.033,.054,.085,.046);
            ball(trunk,gun,s*(.087+i*.042),.075,.142-i*.033,.007,.007,.005);
          }
        }else{
          if(s>0&&hood)at(head,()=>hoodCowl(htype,who),white);
        }
      }
      if(cap){const H=headShape(htype,who);if(ww&&real)strip(head,white,domeOn(H),[[-.13,.083],[0,.083],[.13,.083]],.0105,.0005,.003);else if(ww)box(head,white,0,.084,.139,.03,.0095,.006).rotation.x=-.32;else strip(head,white,H,[[-.13,.083],[0,.083],[.13,.083]],.0105,.0066,.003);}
      const shield=sam&&fly?group(trunk,0,.324,-.293):group(hands[1],.073,.073,.121);
      shield.rotation.y=sam&&fly?pi:.38;
      if(throwing)thrown=shield;
      [lacquer,steel,lacquer,material('#183d83',.4)].forEach((m,i)=>{
        const rings=shared('disc'+i,()=>{
          const end=.345-i*.061,start=i===3?0:end-.061;
          const arc=Array.from({length:6},(_,j)=>{
            const r=start+(end-start)*j/5;
            return new T.Vector2(r,.081-.65*r*r);
          });
          const back=arc.slice().reverse().map(p=>new T.Vector2(p.x,p.y-.024));
          return new T.LatheGeometry([...arc,...back,arc[0]].reverse(),56);
        });
        mesh(shield,rings,m).rotation.x=pi/2;
      });
      star(shield,0,0,.081,.303);
    }
    if(iron){
      if(!mk50)band(gun,.098,.112,.002,{rows:1});
      // The collar the helmet turns in.
      if(!mk50)mesh(trunk,shared('helm/collar'+B.key+LOD,()=>grid(LOD?14:28,4,(u,v)=>{const a=u*2*pi,q=[[.672,-.004],[.673,.005],[.655,.011],[.63,.014],[.6,.012]][Math.round(v*4)];return [Math.sin(a)*(.066+q[1]),q[0]-.006*Math.cos(a),TZ+Math.cos(a)*(.064+q[1])-.004];})),shell);
      if(!mk50)for(const s of sides){
        // Gold down the flanks, a dark gap under the breastplate.
        strap(gilt,[[s*.1,.12,.12],[s*.125,.23,.1],[s*.15,.33,.08]],.03,.001,.005);
        strap(joint,[[s*.02,.32,.14],[s*.09,.335,.13],[s*.17,.36,.06]],.012,-.004,.005);
        // The air brakes on the back stand up in flight.
        if(fly||weld||hover){const flap=plate(trunk,shell,[[0,0],[s*.105,.02],[s*.112,.15],[s*.02,.12]],.012);
        flap.position.set(s*.04,.35,-.18);flap.rotation.x=fly?-1:-.69;}
        if(ferrySuit){
          strap(steel,[[s*.05,.53,.14],[s*.12,.545,.1],[s*.17,.53,.05]],.022,.002,.006);
          for(const [x,y,z] of [[.14,.485,.12],[.11,.27,.12],[.11,.47,-.15]])ball(trunk,light,...hug(s*x,y,z,.002),.011,.011,.007);
        }
      }
      if(mk50){
        // The housing of the reactor, a shield with its corners cut, lies in the breast; small lights sit in the gold.
        const shield=(k,off)=>grid(LOD?8:16,2,(u,v)=>{const Q=[[-.021,.034],[.021,.034],[.039,.018],[.034,-.004],[.013,-.036],[-.013,-.036],[-.034,-.004],[-.039,.018]],n=u*8,i=Math.floor(n)%8,f=n-Math.floor(n),A=Q[i],B=Q[(i+1)%8],w=k*(1-v),x=(A[0]+(B[0]-A[0])*f)*w,y=.462+(A[1]+(B[1]-A[1])*f)*w;return [x,y,lie(x,y,off)];});
        mesh(trunk,shield(1.22,.0025),gun);mesh(trunk,shield(1,.0045),light);
        // Placed by the same angle and height as the paint, so that each sits in its housing.
        const shape=trunkShape(B),skinAt=(a,y,off)=>{const q=shape(a,y),n=vnorm([q[0],0,q[2]-TZ]),z=TZ+B.lean*smooth(.52,.72,y),d=onField(rest.flow,[0,y,z],n,Math.max(.02,Math.hypot(q[0],q[2]-TZ)),.05,-off);return [n[0]*d,y,z+n[2]*d];};
        // The collar stands up to the jaw at the sides and drops to a point at the throat; inside it the neck is a ring
        // of red pieces with dark gaps, and two steel ones under the jaw.
        const foot50=bent([[0,.584],[.3,.593],[.6,.608],[1.1,.612],[2,.616],[pi,.62]]),lift=a=>.01+.072*smooth(.32,1.4,a)-.01*smooth(2,3,a);
        mesh(trunk,shared('collar50/'+B.key+LOD,()=>{
          const list=[[grid([48,24,12][LOD],6,(u,v)=>{const a=(2*u-1)*pi,m=Math.abs(a),b=skinAt(a,foot50(m),0),h=lift(m),n=vnorm([Math.sin(a),0,Math.cos(a)]),[t,o]=[[-.2,.02],[.06,.0085],[.45,.004],[.95,.0085],[1,.005],[.88,.001],[-.2,-.006]][6-Math.round(v*6)];const k=o>0?.3+.7*smooth(.15,.8,m):1;return [b[0]+n[0]*o*k,b[1]+h*t,b[2]+n[2]*o*k];})]];
          const k=B.neck,ring=(a,y,o)=>[Math.sin(a)*(.0585*k+o),y,-.015+Math.cos(a)*(.0655*(.5+.5*k)+o)];
          // Each piece: its top and bottom edge as [from, to, height at each end, how proud]. They overlap towards the front and run in to a V.
          const piece=([a0,a1,ya,yb,o],[b0,b1,yc,yd,q])=>{for(const f of a0<0?[1]:sides)list.push([grid(LOD?3:6,LOD?2:5,(u,v)=>{const w=f>0?u:1-u,e=Math.min(u,1-u,v,1-v),mix=(p,r)=>p+(r-p)*v;return ring(f*mix(a0+(a1-a0)*w,b0+(b1-b0)*w),mix(ya+(yb-ya)*w,yc+(yd-yc)*w),e<.001?-.003:mix(o,q)+.0025*Math.sin(pi*w));})]);};
          piece([1.3,1.95,.684,.69,.004],[1.0,1.7,.61,.62,.006]);
          piece([.78,1.3,.674,.682,.006],[.5,.95,.6,.608,.008]);
          piece([.3,.74,.655,.663,.008],[.17,.45,.592,.6,.01]);
          piece([-.22,.22,.655,.655,.009],[-.1,.1,.586,.586,.013]);
          if(LOD<2){piece([.12,.66,.626,.646,.011],[.09,.5,.604,.624,.0165]);piece([-.13,.13,.668,.668,.012],[-.09,.09,.654,.654,.018]);}
          // The floor between neck and collar.
          list.push([grid(LOD?14:28,1,(u,v)=>{const a=(2*u-1)*pi,m=Math.abs(a),b=skinAt(a,foot50(m)+.004,-.004),k=B.neck;return v?b:[Math.sin(a)*.05*k,.555,-.015+Math.cos(a)*.055*(.5+.5*k)];})]);
          return merge(list);
        }),shell);
        if(LOD<2)mesh(trunk,shared('jaw50/'+B.key+LOD,()=>merge(sides.map(s=>[grid(4,2,(u,v)=>{const q=2*u-1,rim=v===0||v===1||Math.abs(q)===1,a=s*.66+q*.34,k=B.neck,o=.021-(rim?.009:0);return [Math.sin(a)*(.0585*k+o),.668-.022*v+.013*(s*q),-.015+Math.cos(a)*(.0655*(.5+.5*k)+o)];})]))),nanoPlain('#8a909a'));
        // Gold beside the collar: a wide foot on the chest with a light in it, then a strip that narrows as it follows
        // the collar over the shoulder. Laid by angle and by how far out from the collar it lies (d), in the form of the body.
        const cols=new Map(),ys=[.52,.535,.55,.565,.58,.592,.602,.612,.622,.634],column=i=>{let c=cols.get(i);if(!c)cols.set(i,c=ys.map(y=>{const p=skinAt(i*.1,y,0);return [Math.hypot(p[0],p[2]-TZ),p];}));return c;};
        const down=(i,R)=>{const c=column(i);let k=1;while(k<c.length-1&&c[k][0]>R)k++;const f=(R-c[k-1][0])/(c[k][0]-c[k-1][0]||1);return c[k][1].map((v,n)=>c[k-1][1][n]+(v-c[k-1][1][n])*Math.max(-.5,Math.min(1.5,f)));};
        const rim50=i=>{const a=i*.1,m=Math.abs(a),b=skinAt(a,foot50(m),0);return Math.hypot(b[0]+Math.sin(a)*.02,b[2]-TZ+Math.cos(a)*.02);},rims=new Map(),rimAt=i=>{let v=rims.get(i);if(v===undefined)rims.set(i,v=rim50(i));return v;};
        const flat=(a,d)=>{const x=a/.1,i=Math.floor(x),f=x-i,p=down(i,rimAt(i)+d),q=down(i+1,rimAt(i+1)+d);return p.map((v,n)=>v+(q[n]-v)*f);};
        const out50=(a,d,o)=>{const p=flat(a,d),u=flat(a+.03,d),v=flat(a,d+.004),e=u.map((c,n)=>c-p[n]),f=v.map((c,n)=>c-p[n]),n=vnorm([e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]),k=n[1]<0?-o:o;return p.map((c,i)=>c+n[i]*k);};
        // How far out the plate reaches, and where its lower end starts.
        const far=spline([[.8,.07],[.94,.058],[1.03,.043],[1.2,.027],[1.5,.017],[1.9,.011],[2.2,.007]]),chest=i=>{const c=column(i);return c[1][0]+(c[2][0]-c[1][0])*.55-rimAt(i);},reach=a=>{const x=a/.1,i=Math.floor(x);return Math.min(far(a),chest(i)+(chest(i+1)-chest(i))*(x-i));},from=.27,to=2.15,lampA=.72,lampD=.03;
        const plate=(o,g,sunk,nu,nv)=>s=>[grid(nu,nv,(u,v)=>{const w=s>0?u:1-u,i=Math.round(w*nu),j=Math.round(v*nv),edge=!i||i===nu||!j||j===nv,t=clamp01((i-1)/(nu-2)),b=clamp01((j-1)/(nv-2)),a=from-g*8+(to-from+g*16)*Math.pow(t,1.35),A=a+(1-smooth(0,.35,t))*.3*(1-b)**1.5,d=.002-g+(reach(A)-.002+2*g)*b,q=out50(A,d,o-(edge?sunk:0));return [s*q[0],q[1],q[2]];})];
        const stroke=(P,w,o)=>s=>[grid(LOD?6:16,1,(u,v)=>{const k=(s>0?u:1-u)*(P.length-1),i=Math.min(P.length-2,Math.floor(k)),f=k-i,a=P[i][0]+(P[i+1][0]-P[i][0])*f,d=P[i][1]+(P[i+1][1]-P[i][1])*f,q=out50(a,d+(v-.5)*w,o);return [s*q[0],q[1],q[2]];})];
        const lampAt=(k,o,dome)=>s=>[grid(6,2,(u,v)=>{const t=pi/2-u*2*pi,q=out50(lampA-s*Math.cos(t)*.0068*k*(1-v)*-1/.1,lampD+-Math.sin(t)*.0105*k*(1-v),o+dome*v);return [s*q[0],q[1],q[2]];})];
        mesh(trunk,shared('gold50/'+B.key+LOD,()=>merge([plate(.0034,0,.0045,[30,16,9][LOD],[7,5,3][LOD]),...(LOD?[]:[lampAt(1.6,.0046,0)])].flatMap(f=>sides.map(f)))),gilt);
        mesh(trunk,shared('deep50/'+B.key+LOD,()=>merge([
          ...[plate(.0012,.0014,.003,[24,12,8][LOD],3),lampAt(1.85,.004,0),lampAt(1.22,.0052,0),...(LOD?[]:[stroke([[.62,.0095],[.95,.0105],[1.3,.0085],[1.8,.0055]],.0012,.0041),stroke([[.8,.0185],[.98,.0175],[1.3,.0125],[1.7,.008]],.0012,.0041)])].flatMap(f=>sides.map(f)),
          // The seam along the top of the chest plate.
          [grid(LOD?12:28,1,(u,v)=>{const a=(2*u-1)*1.0;return skinAt(a,.5385-.0022*v,.0009);})]])),material('#17131a',.45));
        mesh(trunk,shared('lamp50/'+B.key+LOD,()=>merge(sides.map(lampAt(1,.0056,.0016)))),light);
        const gem=(a,y,rx,ry,tilt)=>[grid(6,2,(u,v)=>{const q=pi/2-u*2*pi,x=rx*(1-v)*Math.cos(q)*1.04,z=ry*(1-v)*Math.sin(q),b=a+(x*Math.cos(tilt)-z*Math.sin(tilt))/.17;return skinAt(b,y+x*Math.sin(tilt)+z*Math.cos(tilt),.0025+.002*v);})];
        mesh(trunk,merge(sides.flatMap(s=>[gem(s*.665,.343,.0085,.0125,s*-.35),gem(s*.725,.16,.0085,.0125,s*.25),gem(s*2.58,.495,.008,.013,0)])),light);
      }else{
        // The reactor: a machined ring, a lit core and the bars that cross it.
        const face=lie(0,.45);
        mesh(trunk,shared('reactor/ring'+LOD,()=>new T.LatheGeometry([[.046,-.012],[.046,.005],[.049,.009],[.055,.009],[.059,.004],[.061,-.02]].map(q=>new T.Vector2(...q)).reverse(),LOD?16:32)),gun,0,.45,face+.002).rotation.x=pi/2;
        ball(trunk,light,0,.45,face+.001,.047,.047,.008);
        if(!LOD)mesh(trunk,shared('reactor/bars',()=>merge([...Array.from({length:10},(_,i)=>{const a=i*pi/5;return [new T.BoxGeometry(.007,.02,.005),mat4([Math.sin(a)*.04,Math.cos(a)*.04,.0085],[0,0,-a])];}),[new T.TorusGeometry(.026,.0035,5,24),mat4([0,0,.0085])]])),gun,0,.45,face+.001);
      }
    }
    if(brute){
      // The spine breaks through the back, and the shoulders and the crown of the head with it.
      const S=trunkShape(B),L=[];
      for(let j=0;j<9;j++){const y=.09+.062*j,p=S(pi,Math.min(.6,y));L.push([[0,y,p[2]+.05],[0,.42+.03*j,-1],.105+.05*Math.sin(j*.42),.034+.008*Math.sin(j*.42),-.35]);}
      for(const s of sides)for(let j=0;j<3;j++)L.push([[s*(.15+.075*j),.612-.02*j-.014*j*j,-.055],[s*(.25+.35*j),.8,-1],.1-.018*j,.034-.005*j,-.5]);
      horns(trunk,'spine',L,skin);
      const H=[];
      for(const s of sides)H.push([[s*.092,.05,-.04],[s*.75,.35,-1],.11,.03,-.25],[[s*.098,-.005,-.045],[s*.75,-.05,-1],.08,.024,-.2]);
      horns(head,'crown',H,skin);
    }
    if(lokian||coatSuit||is('thor','strange','wong','docock','sentry')){
      // Coats close round the hips and hang from there; capes hang from the shoulders.
      const caped=lokian||is('thor','strange','sentry'),length=1.39;
      if(coatSuit){
        band(suit,-.1,.33,.003,{flare:.017,open:.05,rows:9});
        for(const y of [.205,.13])ball(trunk,'#0c0d0f',0,y,lie(0,y,.017),.008,.008,.004);
      }else if(!is('thor','sentry')){
        const wear=is('wong')?{open:.2,len:.42,flare:.2,wave:.014}:is('docock')?{open:.3,len:.6,flare:.17}:is('strange')?{open:.2,len:.36,flare:.16}:{open:.42,len:.56,flare:.2};
        drape=skirt(cloth(suit,weave),wear,lokian&&gold);
      }
      if(caped){
      const sheet=new T.PlaneGeometry(1,1,28,16),p=sheet.attributes.position;
      const billow=p.clone();
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=.5-p.getY(i);
        const sweep=is('strange')?.29*v*v:0;
        // The cape lies on the shoulders and over the back, and breaks into folds as it falls clear of them.
        const free=smooth(0,.3,v),yoke=1-smooth(.02,.34,v);
        const x=u*(.48-.06*yoke+v*.59)+sweep;
        const y=(.6-.16*u*u*(1-free))-v*length*(crouch?.69:run||braced?.91:1)+.055*Math.sin(u*9)*v;
        let z=(-.125-.052*smooth(0,.12,v)*(1-smooth(.2,.6,v)))-v*(run||fly?.71:.267)+.044*Math.cos(u*34+v*2)*free+u*u*(.26+.2*yoke)-sweep*.48;
        const back=y>-.05&&Math.abs(x)<.2&&hug(x*.9,y,-.2,.016);
        const breeze=v*v*.145;
        if(back)z=Math.min(z,back[2]-Math.max(0,Math.abs(x)-Math.abs(back[0]))*-.6);
        p.setXYZ(i,x,y,z);
        billow.setXYZ(i,x+breeze*.55,y+breeze*(.48+.33*Math.sin(13*u)),z-breeze*(1+.45*Math.cos(12*u)));
      }
      sheet.morphAttributes.position=[billow];
      sheet.computeVertexNormals();
      const cape=material(is('strange','thor')?'#971427':lokian?'#0b4937':is('sentry')?navy:suit).clone();
      cape.side=T.DoubleSide;drape=mesh(trunk,sheet,cape);wrapCloak=cape;
      }
      const cape=wrapCloak;
      for(const s of sides){
        if(is('strange')){
          if(s>0){
            // The cloak's collar stands up round the back of the neck and flares out to two high points.
            const c=mesh(trunk,grid(22,6,(u,v)=>{const a=(u*2-1)*2.3,q=Math.abs(a),h=.115+.15*gauss(q-1.62,.42)-.06*smooth(1.95,2.3,q),R=.098+.075*v*(.4+.6*smooth(.4,1.6,q));return [Math.sin(a)*R*1.06,.572+(1-Math.cos(a))*-.014+h*v,-.03-Math.cos(a)*R*.94-.012*v];}),cape);
            c.castShadow=true;
          }
          tube(trunk,cape,.026,[hug(s*.13,.55,-.08,.008),hug(s*.15,.555,-.01,.008),hug(s*.14,.535,.06,.008),hug(s*.1,.53,.12,.01)]);
          ball(trunk,gold,...hug(s*.1,.53,.12,.026),.028,.022,.012);
        }
        if(is('thor')){
          tube(trunk,cape,.03,[hug(s*.13,.545,-.09,.01),hug(s*.155,.56,-.02,.012),hug(s*.16,.552,.03,.012)]);
          for(let i=0;i<3;i++){
            const x=s*(.095+i*.024),y=.219+i*.149;
            const turn=-Math.atan((lie(x+.03,y)-lie(x-.03,y))/.06),p=hug(x,y,lie(x,y),.003),q=hug(x,y,lie(x,y),.009);
            ball(trunk,gun,...p,.055,.055,.011,12).rotation.y=turn;
            ball(trunk,material('#77828c',.62),...q,.044,.044,.008,12).rotation.y=turn;
          }
        }
        if(lokian){
          if(!bound){
            const H=headShape(htype,who),lift=(a,y,o)=>{const p=H(a,y),n=vnorm([p[0],Math.max(0,p[1])*.8,p[2]+.02]);return vadd(p,n,o);};
            if(s===1){
              // The brow of the helmet comes to a point between the eyes and climbs over the ears.
              const brow=bent([[0,.022],[.16,.046],[.5,.05],[.95,.036],[1.35,.012],[1.8,.0],[pi,-.02]]);
              let crest=.164;if(real){crest=.12;while(crest<.3&&Math.abs(H(pi/2,crest+.001)[0])>.05)crest+=.001;}
              at(head,()=>grid(LOD?16:40,LOD?5:11,(u,v)=>{const a=u*2*pi-pi,m=Math.abs(a),y=brow(m)+(crest-brow(m))*Math.pow(1-Math.max(0,(v*12-1)/11),.8),o=.017+.007*gauss(y-brow(m)-.018,.02)+.014*smooth(.07,.12,y)+.006*smooth(1.2,2,m);if(real&&v===0){const p=lift(0,crest,o),q=lift(pi,crest,o);return [0,(p[1]+q[1])/2+.012,(p[2]+q[2])/2];}return v>.98?lift(a,brow(m),.004):lift(a,y,o);}),gold);
              strip(head,finish('#6d5220'),H,[[-.95,.052],[-.5,.068],[-.13,.066],[0,.048],[.13,.066],[.5,.068],[.95,.052]],.009,.0225,.003);
            }
            // A guard runs from the temple down along the cheek to the corner of the jaw.
            const fore=bent([[.05,.95],[.0,1.02],[-.05,.93],[-.085,.74],[-.118,.6]]),aft=bent([[.05,1.4],[.0,1.36],[-.05,1.24],[-.085,1.1],[-.118,.84]]);
            at(head,()=>grid(LOD?3:6,LOD?4:10,(u,v)=>{const y=.05-.168*v,w=s>0?u:1-u,rim=u===0||u===1||v===1,a=fore(y)+(aft(y)-fore(y))*w;return lift(s*a,y,rim?.002:.0135+.003*Math.sin(pi*w));}),gold);
            taper(head,gold,[[s*.05,.072,.128],[s*.092,.108,.198],[s*.132,.19,.232],[s*.143,.3,.196],[s*.128,.41,.115],[s*.1,.5,.01],[s*.078,.545,-.09]],.027,.003);
          }
          cut(finish('#10402f'),[[.093,.075,.145],[.35,.09,.15],[.5,.1,.135],[.575,.092,.115]],.005,.006,s);
          strap(gold,[[s*.077,.095,.12],[s*.092,.35,.12],[s*.103,.52,.08],[s*.1,.572,.03]],.011,.007,.004);
          strap(gold,[[s*.012,.13,.12],[s*.05,.21,.12],[s*.075,.25,.11]],.03,.012,.005);
          if(!bound){
            for(let i=0;i<3;i++){
              const y=.29+i*.074;
              cut(finish('#2c2f2c','leather'),[[y,.014,.036],[y+.044,.0,.08+i*.004],
                [y+.075,.045,.095+i*.004],[y+.09,.07,.088+i*.004]],(s>0?.006:.009)+.003*i,.007,s);
            }
            tube(trunk,gold,.011,[hug(s*.005,.545,.12,.01),hug(s*.06,.56,.11,.01),hug(s*.11,.57,.06,.01),hug(s*.13,.57,0,.01)]);
          }
        }
        if(coatSuit||is('docock')){
          const lining=is('thor-street')?'#64686b':black;
          if(s===1)cut(lining,[[.099,-.03,.03],[.36,-.075,.075],[.58,-.085,.085],[.63,-.075,.075]],.003,.005);
          cut(cloth(is('docock')?'#3a4139':'#292c32'),
            [[.173,0,.03],[.3,.02,.07],[.427,.05,.12],[.44,.053,.095],[.455,.056,.115],[.56,.07,.115],[.6,.076,.105]],coatSuit?.0125:.009,.007,s);
        }
      }
      if(bound){
        ball(head,gun,0,-.078,.106,.112,.067,.049);
        for(let i=-3;i<=3;i++)box(head,steel,i*.024,-.074,.154-i*i*.0017,.01,.081,.012);
        for(const s of sides)bone(head,steel,[s*.086,-.071,.123],[s*.119,.048,.029],.012);
      }
      if(is('thor')){
        const hammer=group(hands[0],0,0,0);
        if(throwing)thrown=hammer;
        wield(arms[0],hammer,fly?{tilt:.7}:{});
        // The size of the full-size replicas of the film's: a head of 225 x 140 x 140 mm, 46 cm in all.
        bone(hammer,hide,[0,-.12,0],[0,.21,0],.0185);
        for(let i=0;i<9;i++)section(hammer,steel,[0,-.112,0],[0,.2,0],i/10,i/10+.026,.0195);
        plate(hammer,steel,[[-.1095,.222],[-.0905,.203],[.0905,.203],[.1095,.222],[.1095,.318],[.0905,.337],[-.0905,.337],[-.1095,.318]],.134).position.z=-.067;
        for(const s of sides)box(hammer,gun,s*.085,.27,0,.009,.146,.147);
      }else if(is('thor-street')){
        const umbrella=group(hands[0],0,0,0);
        umbrella.scale.y=.94;
        arms[0].wrist.axis=[.07,1,0];arms[0].orient();
        tube(umbrella,hide,.015,[[0,0,0],[0,.12,0],[-.054,.164,0],[-.095,.107,0]]);
        bone(umbrella,black,[0,0,0],[-.06,-.84,0],.011);
        bone(umbrella,'#262936',[0,-.079,0],[-.057,-.766,0],.082,.014);
        section(umbrella,onyx,[0,-.079,0],[-.057,-.766,0],.27,.32,.068);
      }
      if(is('strange','wong')){
        const mystic=is('strange');
        for(const s of sides){
          cut(cloth(mystic?'#254b66':'#442728'),[[.109,-.059,.035],[.376,.028,.118],[.572,.062,.14]],s>0?.006:.0085,.007,s);
          strap(mystic?'#456179':'#a25c3d',[[s*-.05,.13,.12],[s*.026,.374,.13],[s*.062,.575,.1]],.014,s>0?.007:.0095,.004);
        }
        for(let i=0;i<3;i++){const y=.092+i*.034,d=(i%2?.062:-.072)*.1;strap(mystic?hide:'#b87a47',[[-.17,y-d,0],[-.1,y-d*.6,.1],[0,y,.12],[.1,y+d*.6,.1],[.17,y+d,0]],.03,.01+i*.0015,.007);}
        if(mystic){
          for(const s of sides)bone(trunk,gold,hug(s*.1,.536,.12,.02),[0,.412,lie(0,.412,.024)],.005);
          ball(trunk,gold,0,.413,lie(0,.413,.014),.05,.038,.016);
          ball(trunk,'#50aa68',0,.413,lie(0,.413,.028),.02,.02,.011);
        }else lay(trunk,sided(cloth('#995c3c')),{k:'skirt',open:.2,len:.42,flare:.2,wave:.014,arc:[.88,.96,.62]});   // the end of the sash, over the skirt
      }
    }
    if(is('sentry')){
      for(const s of sides){
        // Thin dark lines over the gold, and the cape's yoke on the shoulders.
        strap(navy,[[s*.012,.13,.12],[s*.05,.28,.13],[s*.075,.42,.13],[s*.055,.56,.09]],.007,.001,.003);
        strap(navy,[[s*.075,.42,.13],[s*.13,.36,.1],[s*.16,.27,.04]],.007,.001,.003);
        tube(trunk,navy,.016,[hug(s*.12,.55,-.09,.006),hug(s*.135,.562,-.03,.006),hug(s*.115,.565,.03,.004),hug(s*.075,.575,.08,.002)]);
      }
      band(navy,.585,.662,.005,{rows:4});
      ball(trunk,gold,0,.076,lie(0,.076,.014),.05,.05,.012);ball(trunk,navy,0,.076,lie(0,.076,.022),.04,.04,.008);
      strap(gold,[[.018,.098,.13],[-.012,.094,.13],[-.012,.079,.13],[.012,.073,.13],[.012,.058,.13],[-.018,.054,.13]],.008,.026,.004);
      if(fly){
        const halo=new T.Sprite(K.fx.sprite('glow',{map:K.glowTex,color:'#ffbc47',blending:T.AdditiveBlending,transparent:true,opacity:.68,depthWrite:false}));
        halo.scale.set(3.3,3.3,1);halo.position.y=.98;g.add(halo);
      }
    }
    if(archer){
      const bow=group(hands[0],0,0,0);bow.rotation.y=arching?0:1.04;
      bow.rotation.z=arching?0:-.19;
      arms[0].wrist.axis=vec([0,1,0]).applyEuler(bow.rotation).toArray();arms[0].orient();
      const purple=is('katebishop')?'#45286a':is('hawkeye')?'#3a141c':'#2c1f42',grip=is('hawkeye')?onyx:'#a88a63';
      tube(bow,is('katebishop')?'#4a2f22':black,.019,[-.69,-.65,-.57,-.43,-.22,0,.22,.43,.57,.65,.69].map(y=>{const a=Math.abs(y);return [0,y,.035*Math.sin(Math.min(1,a/.43)*pi)-.185*smooth(.3,.66,a)+.03*smooth(.64,.7,a)];}));
      for(const s of sides){
        strap(is('hawkeye')?purple:onyx,[[s*.05,.2,.12],[s*.085,.36,.13],[s*.13,.52,.07],[s*.12,.56,-.03]],.034,.002,.006);
        if(!is('hawkeye'))cut(cloth(finish(purple)),[[.4,.03,.12],[.45,.012,.165],[.5,.012,.17],[.55,.05,.14],[.575,.07,.12]],.0045,.006,s);
      }
      strap(gun,[[0,.13,.12],[0,.35,.13],[0,.575,.1]],.009,.001,.003);
      if(arching){
        const string=new T.BufferGeometry();
        const p=new T.Float32BufferAttribute(new Float32Array(9),3);
        string.setAttribute('position',p);
        p.setXYZ(0,0,-.68,-.16);p.setXYZ(2,0,.68,-.16);
        const line=new T.Line(string,K.fx.line('wire',{color:white}));
        line.frustumCulled=false;bow.add(line);
        const flash=group(bow,0,0,0),flare=K.emis(purple,3);
        bone(flash,steel,[0,0,0],[0,0,.75],.009);
        ball(flash,flare,0,0,.75,.033,.033,.072);
        volley=u=>{
          const f=Math.max(0,(u-.65)/.35),a=hands[1].position,b=hands[0].position;
          const z=a.z-b.z;
          p.setXYZ(1,a.x-b.x,a.y-b.y,z);p.needsUpdate=true;
          flash.position.set(a.x-b.x,a.y-b.y,z);
          flash.rotation.set(Math.atan2(a.y-b.y,-z),Math.atan2(b.x-a.x,-z),0);
          if(f>0){
            flash.position.set(.29,.04+Math.sin(f*pi)*1.52,-.439+f*9);
            flash.rotation.set(-.48*Math.cos(f*pi),-.58,0);
            flash.position.x-=f*5.9;
          }
          flash.visible=u>.07&&f<.98;
        };
      }else bone(bow,white,[0,-.68,-.16],[0,.68,-.16],.003);
      bone(bow,grip,[0,-.096,0],[0,.096,0],.029);
      bone(trunk,black,[-.132,.11,-.17],[.219,.656,-.17],.076);
      for(let i=0;i<5;i++)bone(trunk,is('katebishop')?'#5a3180':black,[.17+i*.02,.61,-.168],[.271+i*.021,.791,-.168],.009);
      strap(black,[[.15,.1,.06],[.09,.22,.12],[-.03,.4,.13],[-.11,.535,.07],[-.1,.565,-.03]],.036,.008,.007);
    }
    if(is('blackwidow','daredevil','bullseye')){
      for(const s of sides){
        tube(trunk,black,.015,[hug(s*.07,.13,.12,.004),hug(s*.1,.27,.12,.004),hug(s*.125,.42,.12,.004),hug(s*.13,.52,.07,.004),hug(s*.12,.56,-.03,.004)]);
        if(is('daredevil')){const h=at(head,hornGeo,suit);h.position.set(s*.066,.118,.05);h.rotation.set(.22,0,-s*.16);}
      }
      if(is('blackwidow')){
        tube(trunk,steel,.005,[[0,.57,.123],[0,.496,.166],[0,.41,.166],[0,.248,.132],[0,.09,.123]]);
        ball(trunk,gun,0,.074,lie(0,.074,.014),.026,.026,.007);
        for(const s of sides)plate(trunk,red,[[-.011,s*.013],[.011,s*.013],[0,0]],.003).position.set(0,.074,lie(0,.074,.02));
      }
      if(is('daredevil'))monogram(trunk,onto);
      if(is('daredevil'))for(const s of sides){
        strap(onyx,[[s*.145,.38,.07],[s*.125,.25,.09],[s*.09,.12,.11]],.02,.001,.004);
        cut(finish('#641019'),[[.366,.061,.074],[.413,.021,.15],[.491,.005,.155],[.545,.1,.13]],.005,.009,s);
        for(let i=0;i<3;i++){
          const y=.321-i*.062;
          cut(suit,[[y-.028,.008,.075],[y+.003,.006,.1],[y+.03,.007,.1]],.005,.01,s);
        }
        const hand=hands[s>0?1:0];
        bone(hand,'#4d141b',[0,-.19,-.073],[s*.12,.281,.095],.022);
      }
      if(is('bullseye')){
        for(let i=0;i<4;i++)strap(onyx,[[-.15,.236+i*.076,.05],[-.08,.236+i*.076,.11],[0,.236+i*.076,.12],[.08,.236+i*.076,.11],[.15,.236+i*.076,.05]],.063,.003,.01);
        // Single stylised prop silhouette slung across the back.
        const prop=group(trunk,0,.319,-.219);prop.rotation.z=-.82;
        plate(prop,gun,[[-.092,-.61],[.067,-.61],[.035,-.361],[.047,-.17],[.056,.16],[.018,.38],
          [.014,.663],[-.015,.663],[-.02,.361],[-.051,.166],[-.052,-.265],[-.026,-.406]],.049);
        box(prop,black,-.071,.042,.025,.072,.103,.047);
        bone(prop,black,[-.118,-.14,.026],[-.118,.226,.026],.038);
      }
    }
    // Civilian clothes cut to the body: lapels, shirt and tie, collars,
    // pockets, ribbing, hems and belts on top of the base garment.
    function dress(){
      const shirt=roll?'#0c0c0e':'#e9e7e1',fz=(x,y,o=0)=>frontZ(B,x,y,o);
      // Rows are resampled every 1.5 cm so a panel never dips under the chest.
      const fine=rows=>{const out=[rows[0]];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],n=Math.max(1,Math.ceil(Math.abs(b[0]-a[0])/.028));
        for(let k=1;k<=n;k++){const t=k/n;out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;};
      const wide=y=>trunkShape(B)(pi/2,y)[0]*.9,within=q=>q.map(([y,l,r])=>[y,Math.min(l,wide(y)*.94),Math.min(r,wide(y))]);
      const panel=(m,rows,off,depth=.004,side=1,cols=4)=>shellPanel(trunk,m,within(fine(rows)),(x,y)=>fz(x,y,off),depth,side,cols);
      const belt=()=>{band('#2a211c',.059,.094,.006);box(trunk,steel,0,.075,fz(0,.075,.0125)+.004,.034,.026,.006);};
      const ring=(y0,y1,off,o)=>band(suit,y0,y1,off,o);
      // A top worn over the trousers, with its ribbed hem.
      const hem=()=>{ring(-.045,.2,.0015,{rows:6,flare:.008});ring(-.055,-.012,.0125,{rows:2});};
      if(garb==='suit'){
        // Shirt front in the V of the lapels, a collar band, collar points and a narrow tie.
        const tie=pick2(['#22252e','#22252e','#5a1d24','#1f3352','#3a3d44']);
        panel(shirt,[[.255,-.004,.004],[.33,-.015,.015],[.42,-.038,.038],[.5,-.056,.056],[.56,-.067,.067],[.6,-.073,.073],[.632,-.075,.075]],.0025,.003);
        collar(cloth(shirt),{gap:.13,r:.002,lean:.003,fall:.028});
        if(roll)rib(cloth(shirt),.05,.004);else panel(tie,[[.272,0,0],[.29,-.0125,.0125],[.45,-.0125,.0125],[.58,-.0092,.0092],[.612,-.0085,.0085]],.0085,.005,1,2);
        if(!roll)panel(tie,[[.604,-.0095,.0095],[.618,-.0125,.0125],[.636,-.0145,.0145]],.0125,.008,1,2);
        for(const s of sides){
          cut(cloth(suit),[[.25,0,.03],[.33,.008,.052],[.42,.031,.082],[.472,.044,.103],[.488,.047,.083],[.5,.049,.094],[.56,.06,.1],[.59,.062,.088]],.0075,.006,s);
        }
        for(const y of [.205,.135])ball(trunk,'#15171c',0,y,fz(0,y,.0175)+.002,.007,.007,.004);
        collar(cloth(suit),{y:.624,fall:.036,gap:.8,point:.004,r:.0185,lean:.024});
        band(suit,-.09,.33,.002,{flare:.017,open:.05,rows:9});
      }else if(garb==='uniform'){
        belt();
        panel(cloth(suit),[[.1,-.012,.012],[.6,-.012,.012]],.004,.004);
        for(const s of sides){
          panel(cloth(suit),[[.38,.045,.115],[.465,.045,.115]],.003,.005,s);
          panel(cloth(suit),[[.455,.042,.118],[.485,.042,.118]],.0055,.004,s);
        }
        collar(cloth(suit),{gap:.16});
        for(let i=0;i<4;i++)ball(trunk,'#2a2620',0,.18+i*.11,fz(0,.18+i*.11,.009),.006,.006,.003);
      }else if(garb==='tactical'){
        // A plate carrier over a combat shirt. A pad lies on the body at the angle a (0 in front), w wide, off thick.
        const F=rest.top,cord=finish('#2b2e33'),pad=(a,x,w,y0,y1,off,base,cut=0)=>{
          const fit=n=>LOD?[0,0,.5,1,1]:n>.12?[0,0,.03,.2,.4,.6,.8,.97,1,1]:[0,0,.1,.5,.9,1,1],U=fit(w),V=fit(y1-y0),sa=Math.sin(a),ca=Math.cos(a);
          return grid(U.length-1,V.length-1,(u,v)=>{
            const i=Math.round(u*(U.length-1)),j=Math.round(v*(V.length-1)),y=y1+(y0-y1)*V[j],q=x+(U[i]-.5)*w*(1-cut*smooth(.62,1,1-V[j])),rim=!i||!j||i===U.length-1||j===V.length-1;
            return hug(sa*.13+ca*q,y,TZ+ca*.13-sa*q,rim?base:off);
          });
        };
        // Over the shoulder, from the back plate to the front one.
        const yoke=s=>grid(5,LOD?5:14,(u,v)=>{
          const b=pi-.2-(pi-.45)*v,[e,h]=[[-1,-.004],[-1,.011],[-.7,.0135],[.7,.0135],[1,.011],[1,-.004]][Math.round(u*5)],c=[s*.108+e*.027,.44,TZ],n=[0,Math.sin(b),Math.cos(b)],d=Math.min(onField(F,c,n,.16,.08,-h),(.168+h)/Math.max(.2,n[1]));return [c[0],c[1]+n[1]*d,c[2]+n[2]*d];
        });
        band(onyx,.042,.098,.013);
        at(trunk,()=>merge([pad(0,0,.25,.185,.545,.034,.004,.34),pad(pi,0,.26,.185,.56,.032,.004,.3),yoke(-1),yoke(1),pad(pi/2,0,.17,.2,.355,.013,.003),pad(-pi/2,0,.17,.2,.355,.013,.003),pad(pi,0,.15,.25,.42,.058,.03)].map(q=>[q])),cord);
        at(trunk,()=>merge([...[-.078,0,.078].flatMap(x=>[pad(0,x,.068,.19,.315,.06,.032),pad(0,x,.07,.272,.32,.066,.034)]),
          pad(0,-.088,.04,.4,.5,.062,.03),...[-2.3,-1.25,1.2,2.35].map((a,i)=>pad(a,0,.085,.012,.112,i%3?.052:.044,.01))].map(q=>[q])),finish('#1a1c20'));
        bone(trunk,onyx,hug(-.088,.49,.13,.05),hug(-.1,.68,.13,.055),.0045,.003);
        patch=(m,w,y0,y1)=>{const o=mesh(trunk,grid(4,4,(u,v)=>hug((u-.5)*w,y1+(y0-y1)*v,TZ+.13,.0365)),m);o.userData.print=true;return o;};
        const bootR=spline([[.58,.0665],[.7,.063],[.85,.0535],[.98,.051],[1.08,.054]]);
        for(const {s,upperLeg,leg,thigh,knee,ankle} of gear){
          const o=at(leg,cushGeo,finish('#17191d'));o.position.set(knee[0],knee[1]-.004,knee[2]+.066);o.scale.set(.104,.15,.056);
          // A laced boot up the shin, with the trouser leg tucked into it.
          at(leg,()=>grid(LOD?8:14,LOD?3:12,(u,v)=>{
            const th=u*2*pi,sx=Math.sin(th),c=Math.cos(th),t=.6+.46*v,q=v===0?-.012:v<.07?.004:0,lace=LOD?0:.0022*Math.max(0,Math.sin(v*44))*smooth(.75,.95,c),R=bootR(t)+q+lace;
            return [knee[0]+(ankle[0]-knee[0])*t+sx*R*.96,knee[1]+(ankle[1]-knee[1])*t,knee[2]+(ankle[2]-knee[2])*t-.012*(1-v)+c*R*1.08];
          }),onyx);
          if(s>0){
            const h=at(upperLeg,cushGeo,onyx);h.position.set(thigh[0]+.092,thigh[1]-.13,thigh[2]+.006);h.scale.set(.036,.15,.062);h.rotation.z=.06;
            const q=at(upperLeg,cushGeo,gun);q.position.set(thigh[0]+.097,thigh[1]-.045,thigh[2]-.018);q.scale.set(.028,.075,.034);q.rotation.x=-.3;
            section(upperLeg,onyx,thigh,knee,.36,.45,.106,.1);
          }
        }
        for(const arm of arms)section(arm.fore,onyx,arm.bindE,arm.bindW,.84,1,.05);
      }else if(garb==='hoodie'){
        tucked=.22;at(trunk,()=>hoodGeo(B),cloth(suit));
        for(const s of sides)tube(trunk,shirt,.0035,[[s*.03,.606,fz(.03,.606,.008)],[s*.04,.55,fz(.04,.55,.005)],[s*.045,.46,fz(.045,.46,.007)]]);
        panel(cloth(suit),[[.12,-.105,.105],[.2,-.095,.095],[.26,-.065,.065]],.0225,.012,1,8);
        hem();
      }else if(garb==='sweater'){
        rib(cloth(suit),.015,.006);hem();
      }else if(garb==='polo'){
        belt();
        panel(suit,[[.5,-.012,.012],[.62,-.012,.012]],.006,.004);
        collar(cloth(suit),{gap:.2});
      }else if(garb==='tee'){
        belt();rib(cloth(suit));
      }else if(garb==='crew'){
        belt();band('#cfd3cc',.3,.326,.005);band('#cfd3cc',.42,.446,.005);
      }
      if(garb==='top'||garb==='plain')hem();
      if(['top','plain','crew'].includes(garb))rib(cloth(suit));
      if(garb==='suit'||garb==='uniform')for(const arm of arms)section(arm.fore,garb==='suit'?shirt:suit,arm.bindE,arm.bindW,.92,.975,.048);
    }
    if(is('kingpin','civilian')){
      if(civ)dress();
      if(king){
        const cane=hands[1];
        arms[1].wrist.axis=[0,1,0];arms[1].orient();
        bone(cane,onyx,[0,0,0],[.033,-hip-cane.position.y+.008,.036],.014);
        ball(cane,steel,0,.029,.034,.041,.038,.043);
        cut(black,[[.249,-.004,.004],[.42,-.05,.05],[.56,-.075,.075],[.625,-.07,.07]],.017,.016,1,14);
        collar(black,{gap:.14,r:.008});
        for(const s of sides)cut(cloth(white),[[.206,0,.03],[.33,.012,.075],[.455,.045,.135],[.47,.05,.105],[.485,.052,.125],[.57,.072,.13],[.6,.076,.115]],.024,.018,s);
        collar(cloth(white),{y:.625,fall:.04,gap:.8,point:.004,r:.02,lean:.024});
        for(const h of [.138,.212])ball(trunk,black,0,h,lie(0,h,.012),.012,.013,.007);
        cut(black,[[.425,.13,.175],[.452,.13,.17]],.004,.006);
      }
    }
    if(spidey){
      if(homemade){
        // Folded hood, drawcords and pouch pocket.
        const fleece=cloth(web);
        at(trunk,()=>hoodGeo(B),fleece);
        for(const s of sides)tube(trunk,white,.004,[hug(s*.035,.598,.1,.008),hug(s*.05,.5,.12,.006),hug(s*.055,.4,.12,.007)]);
        cut(fleece,[[.07,-.12,.12],[.14,-.118,.118],[.215,-.075,.075]],.02,.016,1,10);
        band(web,-.03,.13,.006,{flare:.006,rows:5});
      }else{
        spiderWeb(head,trunk,raimi?steel:material('#110f16'),raimi,hug,headShape('k'));
        // Curve each textile insert around the ribs, following the lathe profile.
        for(const s of sides){
          const rows=[[.088,.162,.42],[.17,.159,.47],[.293,.195,.39],[.36,.215,.62],[.41,.225,.9],[.445,.23,1.22]];
          const ribs=(x,y,z)=>Math.max(rest.top(x,y,z),rest.trunk(x,y,z)-.016);
          const points=[],indices=[],seams=[[],[]],uv=[];
          rows.forEach(([y,r,a],j)=>{
            for(let i=0;i<=12;i++){
              const angle=s*(a+(pi-2*a)*i/12),v=hug((r+.006)*Math.sin(angle),y,(r+.006)*.708*Math.cos(angle),.0035,ribs);
              points.push(...v);uv.push(i/12,j/5);
              if(i===0||i===12)seams[i/12].push(v);
              const k=j*13+i;
              if(i&&j)indices.push(k-14,k-1,k,k-14,k,k-13);
            }
          });
          const geo=new T.BufferGeometry();
          geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
          geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
          if(s>0)indices.reverse();
          geo.setIndex(indices);geo.computeVertexNormals();
          mesh(trunk,geo,spiderBase);
          for(const seam of seams){
            tube(trunk,integrated?black:ironSpider?gold:raimi&&seam===seams[0]?steel:black,integrated?.012:.006,seam);
            if(integrated)tube(trunk,gold,.006,seam.map(([x,y,z])=>[x,y,z+Math.sign(z)*.01]));
          }
          if(ironSpider)tube(trunk,gold,.013,[hug(s*.047,.434,.172,.006),hug(s*.12,.512,.134,.006),hug(s*.19,.54,.06,.006)]);
        }
        ball(trunk,web,0,.056,0,.18,.042,.132);
      }
      const size=homemade?.82:ffh||tasm||ironSpider?1.19:integrated?1.04:raimi?.96:.81;
      spiderBadge(trunk,ironSpider||integrated?gold:black,integrated?.42:.452,integrated?1.42:size,onto);
      if(!homemade){
        mesh(trunk,grid(8,10,(u,v)=>{const y=.55-.465*v,w=spline([[.085,.092],[.17,.098],[.26,.1],[.379,.136],[.49,.168],[.55,.127]])(y);return hug((u*2-1)*-w,y,-.17,.0045);}),spiderBase);
        spiderBadge(trunk,ffh?white:ironSpider||integrated?gold:raimi||tasm?red:'#080912',.429,raimi?1.32:1.17,Object.assign((x,y,o)=>ontoBack(x,y,o+.0045),{side:-1}));
      }
    }
    if(sam){
      ball(trunk,gun,0,.418,-.16,.203,.21,.107);
      for(const s of sides)wings.push(flightWing(trunk,s));
    }
    if(is('docock')){
      // The harness: ribs round the waist inside the coat, a spine down the back that carries the arms.
      for(let i=0;i<6;i++)cut(gun,[[.075+i*.033,-.05-i*.003,.05+i*.003],[.1+i*.033,-.052-i*.003,.052+i*.003]],.012,.012,1,8);
      box(trunk,gun,0,.3,lieBack(0,.3,.004),.2,.26,.05);
      for(let i=0;i<7;i++)ball(trunk,gun,0,.15+i*.062,lieBack(0,.15+i*.062,i>4?.004:.026),.036-.002*i,.027,.03);
      for(const s of sides)for(let i=0;i<3;i++)ball(trunk,'#15171a',s*(.085+i*.012),.15+i*.09,lie(s*(.085+i*.012),.15+i*.09,.004),.009,.009,.004);
    }
    if(is('docock')&&!externalArms)for(const s of sides)for(const up of sides){
      const socket=pivot(trunk,[s*.084,.31,-.12]),arm=socket.bind;
      tentacles.push(socket.joint);
      const lift=crouch&&up<0?.28:0;
      const path=K.curve([[s*.084,.31,-.12],[s*.451,.331,-.391],[s*.937,lift+.332+up*.64,-.192],
        [s*1.13,lift+.335+up*.63,.407],[s*.828,lift+.29+up*.458,.741]]);
      mesh(arm,new T.TubeGeometry(path,40,.047,8),gun);
      for(let j=0;j<25;j++)bone(arm,j%5?gun:hide,path.getPointAt(j/25).toArray(),path.getPointAt((j+.68)/25).toArray(),.066);
      ball(arm,K.emis('#ff0a05',1.5),...path.getPoint(1).toArray(),.081,.081,.081);
      for(let i=0;i<3;i++){
        const a=i*pi*2/3,tip=path.getPoint(1),mid=tip.clone().add(vec([.135*Math.sin(a),.135*Math.cos(a),.118]));
        bone(arm,gun,tip.toArray(),mid.toArray(),.044);
        ball(arm,gun,...mid.toArray(),.048,.048,.048);
        bone(arm,steel,mid.toArray(),tip.add(vec([.04*Math.sin(a),.04*Math.cos(a),.258])).toArray(),.043,.002);
      }
    }
    if(voided){
      const ink=K.mat.basic({color:'#020205'});
      g.traverse(o=>{if(o.isMesh)o.material=ink;});
      ball(head,ink,0,.034,-.039,.184,.222,.19);
      ball(head,K.mat.basic({color:'#000000'}),0,-.008,.106,.128,.163,.062);
      for(const s of sides)tube(head,ink,.055,[[0,.21,.033],[s*.133,.115,.078],[s*.154,-.059,.074],[s*.203,-.193,0]]);
      darkness(S,g,R);
    }
    if(fly){
      g.rotation.x=pi/2;g.position.z=-hip;g.position.y=is('docock')?1.65:.96;
    }
    // Pose animation lives below the root. Scenes can independently move a ride or
    // snap an effect to a joint after this update. Time is in seconds, including t=0.
    const rig={skull:headShape(htype,who),hands,head,trunk,body:g,legs:hips,knees,feet,arms,wings,tentacles,spiderLegs:waldoes,build:B,lod:lod||0,laid,plugs,levels,patch};
    rig.spec=spec;rig.face=given.face;mine=rig;
    rig.restKey=[B.key,JSON.stringify(rig.spec.sleeve),rig.spec.seed%2,garb,weave,baggy,pose,scale<.8,tees].join('|');
    Object.defineProperty(root,'rig',{value:rig});
    const links=[];
    for(let i=0;i<2;i++){
      hands[i].name=i?'hand-positive-x':'hand-negative-x';
      if(targets[i])links.push(tether(root,hands[i],i,weld,targets[i].isObject3D?targets[i]:targets[i].clone?targets[i].clone().multiplyScalar(scale/root.scale.x):targets[i]));
    }
    const grip=thrown?.position.clone(),angle=thrown?.rotation.clone();
    const inverse=new T.Quaternion();
    const lean=trunk.rotation.x,look=head.rotation.x;
    const animate=t=>{
      // External suit builders can bake the pose into merged meshes. Their
      // attachment markers must stay at the baked pose after that point.
      if(!torso.parent)return;
      t+=phase;
      const breath=Math.sin(t*2.2),sway=Math.sin(t*1.52),beat=T.MathUtils.euclideanModulo(t,2.4);
      const hit=pulse(beat,.68,.19),recoil=pulse(beat,1.96,.22);
      trunk.rotation.x=lean+.022*breath;
      head.rotation.x=look+.04*Math.sin(t*1.8);
      head.rotation.y=.16*sway;
      if(drape)drape.morphTargetInfluences[0]=.5+.3*sway+.2*breath;
      waldoes.forEach(({socket,knee,tip,s},i)=>{
        const wave=Math.sin(t*2+i*1.27);
        socket.rotation.y=s*.14*wave;knee.rotation.z=s*(.11*wave-.05);
        tip.rotation.x=.18*Math.sin(t*2.3+i);
      });
      wings.forEach((wing,i)=>{
        const s=i?1:-1;
        wing.rotation.y=s*(.032+.039*breath);
        wing.rotation.x=.047*sway;
        wing.rotation.z=s*(.012+.033*breath);
      });
      tentacles.forEach((o,i)=>{
        o.rotation.y=.2*Math.sin(1.55*t+i*2);
        o.rotation.z=.12*Math.cos(t*2+i*1.6);
      });
      if(pull){
        const strain=.5+.5*Math.cos(t*3.4),strainY=.02*Math.sin(t*15);
        trunk.rotation.z=.065*sway+.013*Math.sin(17*t);
        trunk.rotation.x=.17+strain*.18;
        head.rotation.x=-.23+strain*.34;
        head.rotation.y=.46*sway;
        for(const s of sides){
          arms[+(s>0)].reach(s*(.836-.104*strain),.55+.065*strain+s*strainY,.095,s,-.7,-1);
          hips[+(s>0)].rotation.z=s*(.06+.07*strain);
          knees[+(s>0)].rotation.x=.14*strain;
        }
      }else if(swing||passenger||fall){
        const arc=Math.sin(1.75*t);
        hips[0].rotation.x=.31*arc;hips[1].rotation.x=-.22*arc;
        knees[0].rotation.x=.26-.19*arc;knees[1].rotation.x=.22+.19*arc;
        feet[1].rotation.x=.46;
        trunk.rotation.z=.09*sway;head.rotation.x=look-.13*breath;
        if(swing){
          // Bank below the raised wrist. The scene owns translation along the long arc.
          g.rotation.x=.28*arc;
          g.position.set(0,1.9*(1-Math.cos(g.rotation.x)),-1.9*Math.sin(g.rotation.x));
          arms[1].reach(.31+.072*arc,1.111,.117+.065*sway,1,0,-1);
          if(!carry)arms[0].reach(-.64,.32+.23*breath,-.273,0,-1,-1);
        }
        if(fall){
          g.rotation.set(-.6+.23*sway,.14*breath,.37*arc);
          g.position.set(.32*arc,.2-.1*sway,.48);
          for(const s of sides)arms[+(s>0)].reach(s*.63,.69+s*.25*breath,.22);
        }
      }else if(weld||hover){
        g.position.y=.21+.054*breath;
        hips[0].rotation.x=.09*sway;hips[1].rotation.x=-.05*sway;
        knees[0].rotation.x=.19+.09*breath;
        feet[0].rotation.x=-.2-.09*breath-.09*sway;
        feet[1].rotation.x=.05*sway;
        if(weld){
          arms[1].reach(.255+.07*sway,.45+.072*breath,.58,1,-1,0);
          head.rotation.x=.15-.075*breath;
        }else{
          for(const s of sides)arms[+(s>0)].reach(s*(.51+.07*breath),.008,-.077+.067*sway);
        }
      }else if(casting){
        trunk.rotation.y=.19*sway;
        for(const s of sides){
          const h=arms[+(s>0)];
          h.reach(s*(.433+.08*breath),.5+.14*Math.sin(2.4*t+s*1.6),.48+s*.08*sway);
          h.hand.rotation.set(-.27+.12*breath,s*.25,.24*sway);
        }
      }else if(throwing){
        const sign=is('thor')?-1:1,wind=pulse(beat,.44,.18),release=pulse(beat,.87,.21);
        const follow=pulse(beat,1.29,.32),catching=pulse(beat,1.99,.18);
        trunk.rotation.y=sign*(.74*wind-.54*release-.82*follow);
        trunk.rotation.x=lean-.17*wind+.21*release;
        head.rotation.y=-.85*trunk.rotation.y;
        arms[+(sign>0)].reach(sign*(.42+.24*wind-.36*follow),.37+.46*wind+.2*release-.18*follow,
          .212-.46*wind+.36*release+.22*catching,sign,.6,-1);
        arms[+(sign<0)].reach(-sign*(.43+.12*release),.31+.22*wind,.19+.31*wind-.42*release);
        if(thrown){
          if(arms[0].wrist.tool){grip.copy(thrown.position);angle.copy(thrown.rotation);}
          const f=T.MathUtils.clamp((beat-.86)/1.1,0,1),arc=Math.sin(pi*f);
          thrown.position.copy(grip);
          thrown.rotation.copy(angle);
          if(f>0&&f<1){
            // Convert a looping flight offset back into the wrist's frame.
            // At each end the offset and extra rotation return to zero.
            thrown.position.set(sign*.77*Math.sin(2*pi*f),.61*arc,3.3*arc)
              .applyQuaternion(inverse.copy(trunk.quaternion).invert()).add(grip);
            if(cap){thrown.rotation.x=arc*1.49;thrown.rotation.z=8*pi*f;}
            else thrown.rotation.x=6*pi*f;
          }
        }
      }else if(punch){
        const load=pulse(beat,.32,.18);
        trunk.rotation.y=.55*load-.74*hit+.34*recoil;
        trunk.rotation.x=lean+.17*hit-.27*recoil;
        head.rotation.y=-trunk.rotation.y*.78;
        arms[1].reach(.29+.18*load+.064*hit,.49+.16*load+.08*hit,.24-.44*load+.37*hit,1,-.32,-1);
        arms[0].reach(-.185-.23*hit,.55-.2*hit,.32-.32*hit);
      }else if(arching){
        const u=T.MathUtils.euclideanModulo(t,2.6)/2.6,draw=T.MathUtils.smoothstep(u,.06,.55)*(1-T.MathUtils.smoothstep(u,.65,.72));
        arms[0].reach(-.21,.57,.609,-1,-.4,0);
        arms[1].reach(-.21+.29*draw,.57+.04*draw,.42-.25*draw,1,-.29,-.26);
        trunk.rotation.x=-.11+.1*Math.sin(2*pi*u);
        if(volley)volley(u);
      }else if(run){
        let reach=0;
        for(const s of sides){
          const i=+(s>0),step=s*Math.sin(7*t),lift=Math.max(0,s*Math.cos(7*t));
          const a=-.61*step-.2*lift,b=1.07*lift*lift+.13;
          hips[i].rotation.x=a;knees[i].rotation.x=b;feet[i].rotation.x=-a-b+.37*lift;
          const drop=hip*.46*Math.cos(a)+.048*Math.sin(a)+(hip*.54-.092)*Math.cos(a+b)-.048*Math.sin(a+b);
          reach=Math.max(reach,drop+.092);
          arms[i].reach(s*.31,.25-.13*step,-.43*step+.08,s,-1,-1);
        }
        g.position.y=reach-hip+.15*Math.sin(7*t)**2;
      }else if(walk){
        // One foot is always down: each ankle goes round a flat loop, heel first and off the toe, and the hips ride on the leg that carries.
        const L1=hip*.46,L2=hip*.54-.092,p=5.2*t,steps=sides.map(s=>{const q=p+(s>0?pi:0),c=Math.cos(q),air=Math.max(0,-Math.sin(q));return {s,c,air,z:.25*c-.03,lift:.075*air,toe:.3*Math.max(0,c)*(1-smooth(.2,.75,air))-.5*smooth(-.55,-1,c)};});
        const sink=.004+.038*Math.cos(p)**2,low=hip-sink-.092;g.position.y=-sink;
        for(const q of steps){
          const i=+(q.s>0),long=monster?1.55:1,y=low-q.lift-long*(.12*Math.max(0,-q.toe)+.045*Math.max(0,q.toe)),d=Math.min(L1+L2-.002,Math.hypot(q.z,y)),k=Math.acos(Math.max(-1,Math.min(1,(d*d-L1*L1-L2*L2)/(2*L1*L2)))),a=-Math.atan2(q.z,y)-Math.atan2(L2*Math.sin(k),L1+L2*Math.cos(k));
          hips[i].rotation.x=a;knees[i].rotation.x=k;feet[i].rotation.x=-a-k-q.toe;
          arms[i].reach(q.s*(wide*.95+.05),-.1+.035*Math.abs(q.c),-.17*q.c+.045,q.s*.3,-.2,-1);
        }
        trunk.rotation.y=.07*Math.cos(p);trunk.rotation.z=.02*Math.sin(p);head.rotation.y=-.06*Math.cos(p);
      }else if(crouch){
        trunk.rotation.x=lean+.15*sway;
        arms[0].reach(-.37,.026-.12*sway,.39);
        arms[1].reach(.42,.27+.155*sway,-.32);
        head.rotation.y=.5*breath;
      }else if(fight&&!bound){
        trunk.rotation.y=.28*sway;
        if(arms[0].wrist.tool)arms[0].reach(-.45,.4+.09*sway,.36+.096*breath);   // wide of his face: a hammer stands out of this hand
        else arms[0].reach(-.206,.5+.09*sway,.42+.096*breath);
        arms[1].reach(.24,.42-.06*sway,.38-.085*breath);
      }else if(fly){
        hips[0].rotation.x=.084*breath;hips[1].rotation.x=-.071*breath;
        feet[0].rotation.x=feet[1].rotation.x=iron?0:.68;
        head.rotation.x=look+.067*sway;
      }else if(pose==='watch'){
        head.rotation.y=.76*Math.sin(1.18*t);
        head.rotation.x=-.28+.21*breath;
      }else if(pose==='gesture'){
        arms[1].reach(.29,.28+.16*breath,.406+.065*sway);
        head.rotation.y=.36*sway;
      }
      for(const update of links)update();
    };
    rig.spec.seed%=2;layBody(rig,restJ,false);
    if(pose!=='stand'||voided||tentacles.length||waldoes.length||links.length){animate(0);S.up?.(animate);}
    // A supplied character (core/rigged.js) takes the place of everything drawn here when the figure is settled.
    if(given.model){rig.model=given.model;rig.own=[];root.traverse(o=>{if(o.isMesh)rig.own.push(o);});}
    return root;
  }
  const crowdCount=new WeakMap();
  // Layer a garment over a built figure's trunk (trunk frame, metres): y0..y1,
  // offset from the skin, optional flare towards y0 and a front opening.
  function dressLayer(fig,m,y0,y1,off=.008,o={}){return layer(fig.rig.trunk,m,fig.rig.build,y0,y1,off,o);}
  function surfacePoint(fig,angle,y,off=0){return trunkShape(fig.rig.build)(angle,y,off);}
  // Another expression on a face of core/people.js: a name from PEOPLE.EXPRESSIONS, or a mix of muscles of its own.
  function express(fig,face){
    fig.traverse(o=>{const rig=o.rig;if(!rig||!rig.levels)return;rig.face=face;if(rig.settled){const was=LOD;LOD=rig.lod;CLOSE=!!rig.close;MID=!!rig.mid;for(const l of rig.levels)if(l.turns||MID&&l.hand)l.m.geometry=l.make();LOD=was;CLOSE=MID=false;}});return fig;
  }
  // The outline of a figure's own head, in the frame of rig.head, for what a scene puts on it (a patch, glasses, a hat):
  // skull(angle, y) is the point of the skin there, angle 0 in front and + towards +x; skull.front(x, y) is how far forward the face is. The eyes are at y = 0, x = +-.034.
  const skull=fig=>fig.rig.skull;
  const api={skull,figure,settle,fit,express,get expressions(){return folk()?Object.keys(window.PEOPLE.EXPRESSIONS):[];},settleAll,shade,kinds,autoLod:24,colors:{denim:DENIM,trousers:'#161922'},layer:dressLayer,surface:surfacePoint,builds:Object.keys(builds),
    wield,hairStyles:Object.keys(hairStyles),handPoses:Object.keys(handPoses),handPose:n=>handPoses[n]||handPoses.relaxed};
  return api;
})();

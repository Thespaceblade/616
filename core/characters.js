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
    gun=material('#3d454e',.5), lacquer=material('#c21c28',.53), light=K.emis('#b8faff',2.7);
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
  function face(head,skin,monster,brute,masked){
    const jaw=monster?.104:.087;
    const rows=[[-.16,.043,.098],[-.136,jaw,.116],[-.092,jaw+.012,.133],
      [-.055,.105,.132],[-.023,.119,.136],[.003,.113,brute?.093:.116],
      [.032,.12,monster?.15:.136],[.081,.112,.119],[.119,.087,.086]];
    const contour=masked?rows.slice(0,4):rows;
    shellPanel(head,skin,contour.map(([y,w])=>[y,-w,w]),
      (x,y,u,i)=>contour[i][2]-(.052+Math.max(0,y)*.14)*Math.pow(Math.abs(u*2-1),2.4),.086);
    const shadow=brute?'#383927':monster?'#29301c':'#704834';
    if(!masked){
      for(const s of sides){
        ball(head,skin,s*.116,-.014,-.003,.021,.041,.023);
        ball(head,shadow,s*.053,.001,brute?.102:.12,.033,brute?.014:.006,.008).rotation.z=s*.1;
        ball(head,skin,s*.052,.029,.123,.06,monster?.024:.013,monster?.028:.017).rotation.z=s*.16;
      }
    }
    shellPanel(head,skin,[[-.067,-.017,.017],[-.054,-.023,.023],[-.04,-.016,.016],
      [masked?-.022:.024,-.012,.012]],(x,y,u,j)=>[.14,.158,.164,.14][j]-40*x*x,.029);
    ball(head,shadow,0,-.096,.133,.038,.003,.003);
  }
  function helmet(head,shell,mk50){
    // Each section has a different centre depth and cheek bevel. Recess
    // the luminous slits between the brow and the faceted cheekbones.
    const rows=[[-.14,.046,.115],[-.119,.061,.136],[-.095,.069,.138],
      [-.076,.074,.149],[-.041,.096,.161],[-.018,.111,.158],
      [.002,.113,.146],[.021,.111,.163],[.056,.105,.157],[.101,.084,.128]];
    const cheek=(x,z)=>z-2.02*x*x-.76*Math.max(0,Math.abs(x)-.049);
    shellPanel(head,gold,rows.map(([y,w])=>[y,-w,w]),(x,y,u,j)=>cheek(x,rows[j][2]),.036);
    shellPanel(head,shell,[[.057,-.036,.036],[.101,-.062,.062],[.135,-.068,.068],[.153,-.045,.045]],
      (x,y,u,j)=>[.161,.134,.098,.038][j]-3.5*x*x,.028);
    shellPanel(head,gun,[[-.098,-.063,.063],[-.087,-.045,.045]],x=>cheek(x,.149),.015);
    shellPanel(head,gold,[[-.134,-.041,.041],[-.114,-.058,.058],[-.099,-.045,.045]],
      (x,y,u,j)=>cheek(x,[.125,.145,.144][j]),.017);
    for(const s of sides){
      ball(head,gun,s*.12,-.006,.003,.023,.055,.056);
      ball(head,shell,s*.135,-.006,.003,.013,.044,.045);
      for(const [m,h,z] of [[gun,.016,.164],[light,mk50?.006:.008,.168]]){
        const eye=shellPanel(head,m,[[-h,.019,.065],[-h*.38,.012,.088],[h,.011,.096]],
          x=>cheek(x,z),.012,s);
        eye.rotation.z=s*.133;
      }
      shellPanel(head,shell,[[-.143,.033,.058],[-.116,.055,.086],[-.057,.076,.109],
        [-.019,.104,.125],[.051,.103,.122],[.104,.076,.093]],
        (x,y,u,j)=>[.115,.13,.132,.095,.09,.087][j]-.051*u,.054,s);
      tube(head,gun,.004,[[s*.089,-.026,.11],[s*.056,-.061,.144],[s*.06,-.091,.134]]);
      tube(head,shell,.018,[[s*.122,.017,.005],[s*.116,-.053,.037],
        [s*.077,-.117,.066],[s*.046,-.142,.092]]);
    }
  }
  function lens(head,s,scale,rim,glass){
    const outline=[[-.047,.041,.063],[-.036,.026,.082],[-.007,.012,.099],
      [.008,.018,.104],[.033,.062,.11],[.061,.105,.112]];
    for(const [m,k,offset] of rim?[[rim,1,.009],[glass,.74,.017]]:[[glass,1,.014]]){
      const rows=outline.map(([y,a,b])=>[y*k*scale+.008,
        Math.max(.006,.058+(a-.058)*k*scale),.058+(b-.058)*k*scale]);
      shellPanel(head,m,rows,(x,y)=>.136*Math.sqrt(Math.max(.06,1-(x/.133)**2-(y/.16)**2))+offset,.013,s);
    }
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
  function hideSkin(brute){
    return shared(brute?'blonsky':'banner',()=>{
      const random=rng(125),bump=tex(cv(128,128,c=>{
        c.fillStyle='#777';c.fillRect(0,0,128,128);
        for(let i=0;i<1500;i++){
          c.fillStyle=random()<.5?'#555':'#aaa';
          c.fillRect(random()*128,random()*128,1+random()*2,1+random()*5);
        }
      }),false);
      return std(brute?'#777348':'#394827',.82,0,{bumpMap:bump,bumpScale:brute?.009:.004});
    });
  }
  function muscle(parent,m,a,b,r){
    const d=vec(b).sub(vec(a)),mid=vec(a).addScaledVector(d,.5);
    const o=ball(parent,m,...mid.toArray(),r,d.length()*.57,r*.9);
    o.quaternion.setFromUnitVectors(vec([0,1,0]),d.normalize());
  }
  const ivory='#c1ac76',tendon='#938452',moss='#545939';
  function buildMonster(trunk,head,skin,brute){
    const ridge=brute?tendon:'#42512d';
    for(const s of sides){
      // Trapezius and latissimus slope from the neck and shoulder into the waist.
      muscle(trunk,skin,[s*.028,.704,-.039],[s*.303,.487,-.065],brute?.11:.134);
      muscle(trunk,skin,[s*.273,.508,-.071],[s*.128,.173,-.088],.099);
      ball(trunk,skin,s*.135,.46,.139,.159,.102,.085).rotation.z=s*.126;
      muscle(trunk,ridge,[s*.027,.565,.164],[s*.236,.53,.137],.03);
      for(let j=0;j<3;j++)ball(trunk,j===1?skin:ridge,s*.064,.163+j*.078,.119,.071,.054,.047);
      if(!brute)continue;
      ball(head,moss,s*.057,-.002,.098,.044,.022,.016).rotation.z=s*.26;
      ball(head,'#221f12',s*.055,-.003,.115,.025,.008,.006);
      muscle(head,tendon,[s*.012,.026,.15],[s*.107,.053,.07],.022);
      muscle(head,tendon,[s*.101,-.026,.08],[s*.067,-.082,.117],.017);
      for(let j=0;j<4;j++){
        const h=.46-j*.059;
        tube(trunk,j%2?ivory:tendon,.014,[[s*.054,h,.218-j*.019],[s*.119,h-.053,.231-j*.027],
          [s*.206,h-.037,.166-j*.029],[s*.254,h+.029,.051]]);
      }
      for(let j=0;j<5;j++){
        const x=s*(.19+.042*j),y=.621-.016*j;
        ball(trunk,tendon,x,y,-.035,.062,.065,.059);
        bone(trunk,ivory,[x,y,-.035],[x+s*.068,y+.138-.017*j,-.145],.042,.002);
      }
    }
    if(brute){
      for(let j=0;j<10;j++){
        const y=.091+.064*j,z=-.112-.074*Math.sin(j*.33);
        ball(trunk,tendon,0,y,z,.065,.045,.071);
        bone(trunk,ivory,[0,y,z],[0,y+.093,z-.109-j*.009],.05,.004);
      }
    }
    // Hulk's hair is the short messy crop from the hair styles.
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
  function spiderBadge(parent,m,y,z,size,back=false){
    const badge=group(parent,0,y,z);badge.scale.setScalar(size);
    if(back)badge.rotation.y=pi;
    ball(badge,m,0,-.013,0,.019,.038,.009);
    ball(badge,m,0,.025,0,.014,.015,.009);
    for(const s of sides)for(let i=0;i<4;i++){
      const sign=i<2?1:-1,k=i===0||i===3?1:.56;
      tube(badge,m,.007,[[0,.012-i*.004,0],[s*.05,sign*k*.04,-.005],
        [s*(.09-.024*k),sign*k*.079,-.014],[s*.084,sign*k*.104,-.021]]);
    }
  }
  function spiderWeb(head,trunk,seam,silver,hug){
    // Radial seams start at the bridge of the nose. The concentric arcs
    // bow between spokes rather than meeting along the poles of the skull.
    const r=silver?.0027:.0021;
    const point=(a,b)=>[.128*Math.sin(b)*Math.cos(a),.16*Math.sin(b)*Math.sin(a),.137*Math.cos(b)];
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
      for(const u of [-.68,0,.68])tube(trunk,seam,r,rows.map(row=>at(row,u)));
      for(const row of rows){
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
  function monogram(trunk){
    // Two overlapping raised D outlines, curved to match the chest shell.
    const oxblood=material('#842638',.12);
    for(const s of sides){
      const x=s*.029-.034,y=.407-s*.014;
      const pt=(dx,dy)=>[x+dx,y+dy,.201-1.92*(x+dx)**2];
      bone(trunk,oxblood,pt(.005,0),pt(.005,.103),.009);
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
      materials.set('burn',new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    }
    const decal=mesh(g,new T.PlaneGeometry(1.04,2.08),materials.get('burn'),0,.009,0);
    decal.rotation.x=-pi/2;decal.castShadow=false;
  }
  function darkness(S,g,R){
    const ink=new T.MeshBasicMaterial({color:'#030306'});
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
    const fog=new T.SpriteMaterial({map:K.smokeTex,color:'#050409',transparent:true,opacity:.61,depthWrite:false});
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
    const arm={palm:null,wrist:{hint:[-s*.92,0,.38],bend:0,axis:null}};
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
  // A continuous contour from joint to joint. The widest part of the calf
  // and forearm sits just below the bend, then tapers towards the cuff.
  function limb(parent,m,a,b,part,bulk=1){
    const o=mesh(parent,limbGeo(part),m,...a),len=aimAt(o,a,b,[0,0,1]);
    o.scale.set(bulk,len,bulk);
    return o;
  }
  function greave(parent,m,a,b,r,turn){
    // Rotate from -Y so that the ridge stays on the front as the knee bends.
    const delta=vec(b).sub(vec(a)),length=delta.length(),mount=group(parent,...a);
    mount.quaternion.setFromUnitVectors(vec([0,-1,0]),delta.normalize());
    mount.rotateY(turn);
    const guard=shellPanel(mount,m,[[-.93,-.24,.24],[-.71,-.56,.56],[-.41,-.76,.76],
      [-.22,-.86,.86],[-.13,-.58,.58]],(x,y)=>1.18+.36*y-.53*x*x,.25);
    guard.scale.set(r,length,r);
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
      welding?light:shared('silk',()=>new T.MeshBasicMaterial({color:'#edf6ff'})));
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
  function aimAt(o,a,b,hint=[0,0,1]){
    _Y.subVectors(vec(b),vec(a));const len=_Y.length();_Y.normalize();
    _Z.set(hint[0],hint[1],hint[2]).addScaledVector(_Y,-_Z.dot(_Y));
    if(_Z.lengthSq()<.05){_Z.set(0,_Y.z>0?1:-1,0).addScaledVector(_Y,-_Y.y*(_Y.z>0?1:-1));}
    _Z.normalize();_X.crossVectors(_Y,_Z);
    o.quaternion.setFromRotationMatrix(_M.makeBasis(_X,_Y,_Z));
    return len;
  }

  // ---------------------------------------------------------------- builds
  // Proportions per body type. The figure's own x/z scale (by kind) still
  // applies on top, as before.
  const builds={
    heroic: {wide:.244,waist:.94,hip:0,pec:.013,bust:0,belly:0,glute:.018,arm:1.04,leg:1.03,head:.97,neck:1.06},
    average:{wide:.23,waist:1,hip:0,pec:.006,bust:0,belly:0,glute:.016,arm:.96,leg:1,head:1,neck:1},
    slim:   {wide:.23,waist:.95,hip:-.004,pec:.005,bust:0,belly:0,glute:.014,arm:.9,leg:.96,head:1,neck:.94},
    heavy:  {wide:.25,waist:1.13,hip:.012,pec:.004,bust:0,belly:.034,glute:.02,arm:1.05,leg:1.07,head:1.02,neck:1.12},
    female: {wide:.215,waist:.86,hip:.03,pec:0,bust:.034,belly:0,glute:.026,arm:.84,leg:.97,head:.97,neck:.86},
    child:  {wide:.222,waist:1.02,hip:0,pec:0,bust:0,belly:.006,glute:.012,arm:.88,leg:.94,head:1.24,neck:.85}
  };
  // Trunk sections: half width and the front and back surface at height y.
  // Below the shoulders the front keeps the old rig's ellipse (depth = zf x width).
  function trunkShape(B){
    return shared('trunk/'+B.key,()=>{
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

  // ---------------------------------------------------------------- limbs
  // Each limb is one continuous contour from joint to joint, oriented so its
  // muscles stay in front (quads, biceps) or behind (calf, triceps).
  const limbProfiles={
    thigh:{r:[[0,.086],[.12,.1],[.3,.105],[.55,.097],[.8,.082],[.93,.076],[1,.074]],f:[[0,0],[.25,.06],[.55,.05],[.85,0]],b:[[0,.04],[.3,.02],[.7,0]]},
    calf:{r:[[0,.074],[.1,.076],[.28,.079],[.46,.073],[.72,.058],[.9,.051],[1,.05]],f:[[0,0],[1,0]],b:[[0,0],[.18,.09],[.36,.1],[.6,.03],[.8,0]]},
    biceps:{r:[[0,.088],[.2,.091],[.48,.093],[.74,.085],[.92,.072],[1,.068]],f:[[.2,.03],[.55,.07],[.85,0]],b:[[.15,.04],[.45,.05],[.9,0]]},
    forearm:{r:[[0,.076],[.12,.084],[.3,.083],[.6,.068],[.85,.055],[1,.05]],f:[[0,0],[.25,.05],[.65,0]],b:[[0,.03],[.2,.02],[.6,0]]},
    // Trouser legs: the same shapes with a pressed crease down the front.
    thighT:{r:[[0,.088],[.12,.1],[.3,.104],[.55,.097],[.8,.085],[1,.079]],f:[[0,0],[.3,.03],[.85,0]],b:[[0,.04],[.3,.02],[.7,0]],crease:.06},
    calfT:{r:[[0,.078],[.2,.078],[.5,.072],[.8,.067],[1,.066]],f:[[0,0],[1,0]],b:[[0,0],[.25,.05],[.5,.04],[.9,0]],crease:.05},
    // The hem: past the ankle and over the shoe, with a soft break in front.
    hem:{r:[[0,.0668],[.5,.0675],[1,.071]],f:[[0,0],[1,0]],b:[[0,0],[1,0]],span:[.86,1.12],crease:.04,brk:true},
    // A sleeve with the deltoid built in: a rounded cap over the shoulder
    // swelling into the upper arm, so cloth arms have no ridge.
    upperarm:{r:[[0,.088],[.2,.091],[.48,.093],[.74,.085],[.92,.072],[1,.068]],f:[[.2,.03],[.55,.07],[.85,0]],b:[[.15,.04],[.45,.05],[.9,0]],
      cap:.13,delt:[[-.13,.06],[0,.11],[.12,.12],[.26,.06],[.4,.01],[.5,0]]}
  };
  function limbGeo(part){
    return shared('limb/'+part+LOD,()=>{
      const P=limbProfiles[part],R=spline(P.r),F=spline(P.f),Bk=spline(P.b),cap=P.cap||0,D=P.delt?spline(P.delt):null,sp=P.span;
      return grid(LOD?7:10,sp?(LOD?2:4):(LOD?4:8)+(cap?3:0),(u,v)=>{
        const a=u*pi*2,s=Math.sin(a),c=Math.cos(a);
        if(sp){
          const t=sp[0]+(sp[1]-sp[0])*v,k=v;
          let r=R(k)*(1+P.crease*Math.max(0,1-Math.abs(a>pi?a-2*pi:a)/.65)**2);
          r*=1+.11*gauss(k-.72,.14)*Math.max(0,c)**2;
          return [r*s,t-.014*smooth(.5,1,k)*Math.max(0,-c),r*c];
        }
        const t=1-v*(1+cap);
        let r=R(Math.max(0,t))*(1+(c>0?F(Math.max(0,t)):Bk(Math.max(0,t)))*c*c);
        if(D)r*=1+D(t)*(.55+.45*s*s);
        if(P.crease)r*=1+P.crease*Math.max(0,1-Math.abs(Math.atan2(s,c))/.65)**2;
        if(t<0)r*=Math.sqrt(Math.max(0,1-(t/cap)**2));
        return [r*s,t,r*c];
      });
    });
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
    P.copy=function(s){copy.call(this,s);for(const k of ['NYC_SKIN','NYC_HAIR'])if(s.defines&&s.defines[k])this.defines[k]=1;return this;};
    const at='vec3 irradiance = dotNL * directLight.color;',C0=T.ShaderChunk.lights_physical_pars_fragment;
    if(!C0.includes(at))return;
    // Skin: light bleeds into the shadow edge, reddest last. Hair: two soft bands across the strands, one white
    // and one in the hair's own colour, instead of a plastic hot spot.
    T.ShaderChunk.lights_physical_pars_fragment=C0.replace(at,at+`
	#ifdef NYC_SKIN
		irradiance += directLight.color * vec3( .20, .055, .02 ) * exp( - dotNL * 5. ) * smoothstep( - .1, .12, dot( geometry.normal, directLight.direction ) );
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
    c:{brow:0,socket:.6,cheek:.5,nose:.6,lip:1.1,jaw:.2},h:{brow:2.6,socket:1.3,cheek:1.5,nose:1.15,lip:1,jaw:1.6}
  };
  // Relief of the face at canonical (x, y): how far the skin stands forward of the bare skull.
  function relief(x,y,k){
    const ax=Math.abs(x);let z=0;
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
  const PEOPLE={m:6,f:6,c:2,h:1};
  function person(type,id){
    return shared('person/'+type+id,()=>{
      const r=rng(type.charCodeAt(0)*131+id*977+5),j=a=>(r()*2-1)*a,f=type==='f',c=type==='c',h=type==='h';
      const p={type,id,k:{...FEAT[type]},w:(f?.945:c?.985:h?1.06:.975)+j(.022),jaw:(f?-.075:c?-.05:h?.2:.0)+j(.06),cheek:j(.025)+(f?.012:0),low:(f?-.05:c?-.13:h?.02:0)+j(.045),
        noseL:j(.004),noseW:j(.16)+(f?-.08:0),eyeX:j(.0016),eyeY:j(.0012),tilt:j(.05)+(f?.05:0),ear:1+j(.09)-(f?.08:0),fore:(f?.004:c?.008:-.002)+j(.003),chin:(f?-.16:h?.35:0)+j(.18),heavy:Math.max(0,j(.05)),sheet:0};
      p.k.nose*=1+j(.14);p.k.lip*=1+j(.2);p.k.brow*=1+j(.35);p.k.cheek*=1+j(.3);
      p.sheet=f?3+id%3:c?6:h?0:id%3;
      return p;
    });
  }
  function headPoint(P,s,y){
    const q=headSheet(s,y,P.k),x0=q[0],ax=Math.abs(x0),front=1-smooth(.75,1.1,Math.abs(s));
    let x=x0*P.w*(1+P.jaw*gauss(y+.1,.045)+P.cheek*gauss(y+.02,.035)+P.heavy*gauss(y+.075,.04)*1.6),yy=y,z=q[2];
    x*=1+P.noseW*front*gauss(ax,.022)*gauss(y+.05,.018)+P.chin*front*gauss(y+.146,.02);
    x+=Math.sign(x0)*P.eyeX*front*gauss(ax-EYE.x,.03)*gauss(y,.03);
    yy+=P.eyeY*front*gauss(y,.03)+P.tilt*(ax-EYE.x)*front*gauss(ax-EYE.x,.03)*gauss(y,.022);
    yy-=P.noseL*front*gauss(ax,.026)*gauss(y+.05,.02);
    if(y<-.062)yy-=(y+.062)*-P.low;
    z+=P.fore*front*gauss(y-.075,.035);
    return [x,yy,z];
  }
  // The older callers' view of a head: an angle from the front instead of a sheet coordinate.
  const sheetS=th=>{const t=Math.atan2(Math.sin(th),Math.cos(th)),a=Math.abs(t),sg=t<0?-1:1;return sg*(a<=pi/2?Math.pow(Math.sin(a),2/2.35):1+(a-pi/2)/(pi/2));};
  function headShape(type,id=0){
    return shared('headshape/'+type+id,()=>{
      const P=person(type,id),fn=(th,y)=>headPoint(P,sheetS(th),y);
      fn.top=HTOP;fn.bottom=HBOT;fn.width=y=>headW(y)*P.w;fn.P=P;
      fn.front=(x,y)=>headPoint(P,x/Math.max(.001,headW(y)*P.w),y)[2];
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
        uv.push((tile%4+.5+Math.sign(s)*.496*sheetU(a))/4,1-((tile>>2)+1-(.004+.992*sheetV(y)))/2);
        // Soft occlusion that no lamp in the scene provides: sockets, beside the nose, under the chin and jaw.
        let o=1-.2*(a<1?gauss(ax-.026,.012)*gauss(y-.012,.012):0)-.14*(a<1?gauss(ax-.03,.01)*gauss(y+.05,.012):0)-.42*smooth(-.142,-.166,y)-.25*smooth(1,1.4,a)*smooth(-.03,-.1,y);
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
  const limbForms={
    // Radii along a bone, and how much deeper than wide it is in front (f) and behind (b).
    armSkin:[{r:[[0,.079],[.16,.084],[.42,.0805],[.7,.071],[.9,.0625],[1,.061]],f:[[0,.02],[.45,.14],[.8,.02],[1,0]],b:[[0,.05],[.35,.12],[.75,.03],[1,.06]]},{r:[[0,.061],[.14,.069],[.3,.0685],[.6,.054],[.86,.042],[1,.0395]],f:[[0,0],[.25,.06],[.6,0],[1,-.12]],b:[[0,.05],[.25,.03],[.7,0],[1,-.12]]}],
    armCloth:[{r:[[0,.083],[.18,.087],[.45,.083],[.75,.077],[1,.0725]],f:[[0,.02],[.45,.08],[.9,0]],b:[[0,.04],[.4,.09],[1,.04]]},{r:[[0,.0725],[.2,.073],[.5,.0645],[.8,.055],[.95,.0525],[1,.0505]],f:[[0,0],[1,0]],b:[[0,.04],[.4,.02],[1,0]]}],
    legSkin:[{r:[[0,.094],[.14,.104],[.34,.104],[.6,.092],[.84,.075],[1,.0715]],f:[[0,.02],[.35,.09],[.7,.04],[1,.05]],b:[[0,.1],[.3,.06],[.75,.02],[1,-.03]]},{r:[[0,.0715],[.12,.0715],[.3,.0765],[.5,.069],[.76,.052],[.92,.0455],[1,.046]],f:[[0,.05],[.2,-.02],[1,0]],b:[[0,-.02],[.16,.07],[.34,.17],[.58,.08],[.85,.03],[1,.08]]}],
    legCloth:[{r:[[0,.099],[.14,.1075],[.36,.107],[.65,.098],[.88,.0885],[1,.086]],f:[[0,.02],[.35,.07],[.8,.02],[1,.03]],b:[[0,.09],[.3,.05],[.8,0],[1,0]]},{r:[[0,.086],[.25,.0845],[.55,.0785],[.85,.0745],[1,.0745]],f:[[0,.03],[.3,0],[1,.03]],b:[[0,0],[.25,.07],[.55,.05],[1,.05]]}]
  };
  const formTab=n=>shared('form/'+n,()=>limbForms[n].map(q=>({r:table(spline(q.r)),f:table(spline(q.f)),b:table(spline(q.b))})));
  // Distance to a posed limb. `c` is how the garment behaves: {fold: metres, bulk}.
  function limbField(path,form,bulk,c,seed=0){
    const F=formTab(form),{P,Y,X,Z,L,bend,inn}=path,fold=c.fold||0,leg=form[0]==='l',kj=.03+.02*Math.min(1.5,bend);
    const arc=Math.min(1.2,.35+bend);
    const seg=(k,x,y,z)=>{
      const o=P[k],rx=x-o[0],ry=y-o[1],rz=z-o[2],Yk=Y[k],h=(rx*Yk[0]+ry*Yk[1]+rz*Yk[2])/L[k],t=h<0?0:h>1?(k?Math.min(h,1.35):1):h;
      const qx=rx-Yk[0]*t*L[k],qy=ry-Yk[1]*t*L[k],qz=rz-Yk[2]*t*L[k],d=Math.sqrt(qx*qx+qy*qy+qz*qz)||1e-6;
      const cz=(qx*Z[k][0]+qy*Z[k][1]+qz*Z[k][2])/d,cx=(qx*X[k][0]+qy*X[k][1]+qz*X[k][2])/d;
      let r=F[k].r(t)*bulk*(1+(cz>0?F[k].f(t):F[k].b(t))*cz*cz);
      if(fold){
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
    const {B}=spec,trunk=trunkField(B,spec.top),arms=J.arms.map((a,i)=>limbField(limbPath(a.p,a.z),spec.armForm,spec.armBulk,spec.sleeve,i*2.1+spec.seed)),
      legs=J.legs.map((a,i)=>limbField(limbPath(a.p,a.z),spec.legForm,spec.legBulk,spec.trouser,i*1.7+spec.seed+.6));
    const ks=spec.shoulderK||.085,more=spec.extra?spec.extra(J):null;
    const top=(x,y,z)=>{
      let d=trunk(x,y,z);
      for(const a of arms){let e=a(x,y,z);if(e<d+.09){const t=a.root(x,y,z);if(t>.7)continue;e+=.2*smooth(.36,.7,t);d=sminK(d,e,ks*(1-smooth(.1,.55,t))+.005);}}
      return more?sminK(d,more(x,y,z),spec.extraK||.03):d;
    };
    const seat=(x,y,z)=>{
      let d=trunk(x,y,z)-.006;const a=legs[0](x,y,z),b=legs[1](x,y,z),l=sminK(a,b,.022);
      const t=Math.min(1,Math.max(0,a<b?legs[0].root(x,y,z):legs[1].root(x,y,z)));
      return sminK(d,l,.055*(1-smooth(.1,.5,t))+.006);
    };
    const side=arms.map(a=>(x,y,z)=>{const d=trunk(x,y,z),e=a(x,y,z);let q=e<d+.09?sminK(d,e,ks*(1-smooth(.1,.55,a.root(x,y,z)))+.005):Math.min(d,e);return more?sminK(q,more(x,y,z),spec.extraK||.03):q;});
    const wrap=(x,y,z)=>y>.36?top(x,y,z):sminK(trunk(x,y,z),seat(x,y,z),.012);
    // Which surface a point belongs to where a limb leaves the trunk: 0 the trunk's, 1 the limb's.
    const own=(l,c)=>smooth(-.02,.04,trunk(c[0],c[1],c[2])-l(c[0],c[1],c[2]));
    return {trunk,arms,legs,top,seat,side,wrap,own,all:(x,y,z)=>Math.min(top(x,y,z),seat(x,y,z))};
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
      const a=all(x+nx*.028,y+ny*.028,z+nz*.028)/.028,b=all(x+nx*.075,y+ny*.075,z+nz*.075)/.075;
      let o=clamp01(.5*Math.min(1,Math.max(0,a))+.5*Math.min(1,Math.max(0,b)));o=.36+.64*o;
      const t=tint?tint(x,y,z,i):1;
      if(Array.isArray(t)){col[i*3]=o*t[0];col[i*3+1]=o*t[1];col[i*3+2]=o*t[2];}else col[i*3]=col[i*3+1]=col[i*3+2]=o*t;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(idx);return g;
  }
  // Rings along the limb: [from, to] in limb units. Closed at either end on request.
  function limbPatch(body,limb,F,s0,s1,rings,around,{ext=.03,sink,cap0=false,cap1=false,region=0,tint,skin=false,band=0,dome=0,lip=0}={}){
    const {P,Y,X,Z,L}=limb.path,pos=[],uv=[],idx=[],cols=around+1;
    const centre=s=>{
      const b=.16,A=s<=1?vadd(P[0],Y[0],s*L[0]):vadd(P[1],Y[1],(s-1)*L[1]);if(Math.abs(s-1)>=b)return [A,s<1?0:1];
      const p=vadd(P[0],Y[0],(1-b)*L[0]),q=vadd(P[1],Y[1],b*L[1]),t=(s-1+b)/(2*b),u=1-t;return [[0,1,2].map(i=>u*u*p[i]+2*u*t*P[1][i]+t*t*q[i]),t];
    };
    const ring=(s,squash=1,lift=0,tip=0)=>{
      const [c,t]=centre(s),k=s>1-.16&&s<1+.16?t:s<1?0:1,x=vnorm(vadd(vadd([0,0,0],X[0],1-k),X[1],k)),z=vnorm(vadd(vadd([0,0,0],Z[0],1-k),Z[1],k));
      for(let i=0;i<=around;i++){
        const a=i/around*pi*2+pi,sn=Math.sin(a),cs=Math.cos(a),cb=Math.cos(tip),sb=Math.sin(tip),n=[0,1,2].map(q=>(x[q]*sn+z[q]*cs)*cb-Y[0][q]*sb),r=limb.r(Math.max(0,Math.min(2.3,s)),cs);
        const d=onField(F,c,n,r,ext,(sink?sink(vadd(c,n,r+.004)):0)+lift)*squash;
        pos.push(c[0]+n[0]*d,c[1]+n[1]*d,c[2]+n[2]*d);
        const v=clamp01(s/2.12);uv.push(...(skin?plainUV(.08+.8*i/around,.08+.84*v):[region+.004+.242*i/around,.99-.98*v]));
      }
    };
    if(cap0)ring(s0,.02);
    for(let i=0;i<dome;i++)ring(0,1,0,pi/2*(1-i/dome));
    if(band)ring(s0,1,band);
    for(let j=0;j<=rings;j++)ring(s0+(s1-s0)*j/rings,1,-band);
    if(band||lip)ring(s1,1,(band||lip)+.001);
    if(cap1){ring(s1-.012,.72);ring(s1-.05,.3);}
    const rows=pos.length/3/cols;
    for(let j=0;j<rows-1;j++)for(let i=0;i<around;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,b,c,b,d,c);}
    return finishPatch(pos,uv,idx,F,body.all,tint);
  }
  // Rows round the trunk between two heights, from the top down.
  function trunkPatch(body,B,F,y0,y1,rows,around,{off=0,ext=.05,sink,region=.5,tint,flare=0,open=0,dip=0,close=false,hem=false}={}){
    const shape=trunkShape(B),pos=[],uv=[],idx=[],cols=around+1,G=off?(x,y,z)=>F(x,y,z)-off:F;
    for(let j=0;j<=rows;j++){
      const v=j/rows,yv=y1+(y0-y1)*(y1>.55?Math.pow(v,1.25):v),row=[];
      for(let i=0;i<=around;i++){
        const th=open?open+(i/around)*(2*pi-2*open):i/around*pi*2+pi,y=yv-(dip?dip*Math.max(0,.4+.6*Math.cos(th))**2*(y1-y0<.1?1:(1-v)**3):0),q=shape(th,Math.max(-.124,y)),n=vnorm([q[0],0,q[2]-TZ]),r=Math.max(.02,Math.hypot(q[0],q[2]-TZ)),c=[0,y,TZ];
        const d=onField(G,c,n,r,ext+off,sink?sink(vadd(c,n,r+.01)):0)+flare*v*v;
        row.push({n,r,d,y,u:0});uv.push(region+.5*(open?th/(2*pi):i/around),1-clamp01((.66-y)/.8));
      }
      if(hem&&row.some(p=>p.d>p.r+off+.045)){
        // A hem over a raised thigh rides up it, and hangs across from there rather than following the leg round.
        const near=k=>open?row[Math.max(0,Math.min(around,k))]:row[(k+around)%around],spread=(key,n)=>{for(let q=0;q<n;q++){const was=row.map((p,k)=>Math.max(p[key],(near(k-1)[key]+near(k+1)[key])/2));row.forEach((p,k)=>{p[key]=was[k];});}};
        for(const p of row)p.u=.55*Math.max(0,p.d-p.r-off-.03);
        spread('u',6);
        for(const p of row){p.y+=p.u;p.d=Math.max(p.d-p.u,onField(G,[0,p.y,TZ],p.n,p.r,ext+off,0)+flare*v*v);}
        spread('d',10);
      }
      for(const p of row)pos.push(p.n[0]*p.d,p.y,TZ+p.n[2]*p.d);
    }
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
    slick:{t:(f,q)=>.0085+.006*gauss(q-.6,.4),line:'high',fall:{len:.27,wave:.011,width:.01,from:1.5},flow:f=>[Math.sin(f)*.7,1-2.05*front(f)],locks:[70,.1,.016,.002]},
    ponytail:{t:(f,q)=>.0085,line:'f',tail:true,flow:f=>[Math.sin(f)*.8,1-2*front(f)],locks:[44,.1,.014,.0015]},
    bun:{t:(f,q)=>.0085,line:'f',bun:true,flow:f=>[Math.sin(f)*.8,1-2*front(f)],locks:[44,.1,.014,.0015]},
    bald:null
  };
  // The bare skull along a ray from inside the head.
  const SC=[0,.004,-.032],TILT=.46;
  function skullOut(P,d){
    let lo=.04,hi=.27;
    for(let i=0;i<15;i++){
      const t=(lo+hi)/2,y=SC[1]+d[1]*t,x=Math.abs(d[0]*t)/P.w,z=SC[2]+d[2]*t;let out=y>=HTOP||y<=HBOT;
      if(!out){const w=headW(y),zf=rF(-y),zb=rB(-y),zc=(zf+zb)/2,n=z>zc?2.2:2.15;out=Math.pow(x/w,n)+Math.pow(Math.abs(z-zc)/((zf-zb)/2),n)>1;}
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
      const S=hairStyles[style],C=scalp(type,id,S.line),R=rng(style.length*97+id*31+type.charCodeAt(0)),parts=[];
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
          const yy=Math.max(-.03,y),w=headW(yy)*P.w,zf=rF(-yy),zb=rB(-yy),zc=(zf+zb)/2,s=Math.sin(a),c=Math.cos(a),e=2/2.2;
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
      const P=person(type,id),goat=style==='goatee',full=style==='full',thick=full?.0135:goat?.0055:.0042,pos=[],uv=[],col=[],idx=[];
      const xs=[0,.012,.024,.034,.042,.05,.06,.072,.084,.094,1],smax=goat?.5:1.2;
      const top=goat?spline([[0,-.112],[.2,-.111],[.33,-.1],[.4,-.084],[.5,-.083]]):spline([[0,-.1125],[.2,-.111],[.36,-.1],[.43,-.086],[.55,-.071],[.72,-.053],[.9,-.02],[1.05,.012],[1.2,.02]]);
      const bottom=goat?spline([[0,-.1655],[.25,-.162],[.4,-.142],[.5,-.11]]):s=>-.166+.03*smooth(.8,1.2,Math.abs(s));
      const grid2=(nu,nv,f)=>{const o=pos.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const [p,u,v,s]=f(i/nu*2-1,j/nv);pos.push(...p);uv.push(u,v);col.push(HAIR_K*s,HAIR_K*s,HAIR_K*s);}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d);}};
      grid2(LOD?12:goat?20:34,LOD?4:8,(e,v)=>{
        const s=e*smax,a=Math.abs(s),y0=top(a),y1=bottom(a),y=y0+(y1-y0)*v,p=headPoint(P,s,y),edge=1-smooth(.9,1,Math.abs(e)),t=thick*smooth(0,.3,v)*(.35+.65*edge)*(1+(full?.9*gauss(s,.3)*v:0))+.0012,l=Math.hypot(p[0],p[1]*.8+.03,p[2]+.02)||1;
        const w=headW(Math.max(-.12,y));
        return [[p[0]+p[0]/l*t,p[1]+(p[1]*.8+.03)/l*t-(full?.006*v:0),p[2]+(p[2]+.02)/l*t],s*w*9,Math.min(.5,.02+.75*v*(.3+.7*edge)),.9-.25*v];
      });
      grid2(LOD?6:14,LOD?2:4,(e,v)=>{
        // Moustache, parted under the nose and falling past the corners of the mouth.
        const x=e*.043,ax=Math.abs(x),y=(-.0685-.2*Math.pow(Math.max(0,ax-.02),1.1)*(goat?1.5:1.2))*(1-v)+(-.083-.62*Math.pow(Math.max(0,ax-.017),1.08))*v,p=headPoint(P,x/headW(y),y),t=(full?.0062:.0042)*Math.sin(pi*Math.min(1,.15+v*.75))*(1-.5*e**4)*(1-.35*gauss(x,.004));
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
      for(const x of [.25,.75])for(let i=0;i<12;i++){const s=r()<.5?-1:1;fold(.5,1,bow(x+s*(.05+r()*.07),.24+r()*.14,.13+r()*.1,s*(.05+r()*.12),0),4+r()*5,.6);}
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
      const c=m.clone();c.bumpMap=null;c.bumpScale=1;c.normalMap=creases(kind);c.normalScale=new T.Vector2(.62,.62);c.vertexColors=true;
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
  function layPatch(p,body,spec,B,seat){
    const [rows,around]=(PATCH[p.k]||PATCH.band)[LOD],skin=p.skin,i=p.i;
    const loose=spec.sleeve.fold>.002,tc=p.tint;
    // Where one patch disappears under its neighbour it sinks a few millimetres, so the two never fight.
    if(p.k==='torso')return trunkPatch(body,B,body.top,p.y0??.02,p.y1??.64,rows,around,{ext:.045,dip:p.dip,sink:c=>.0035*(p.seam||1)*Math.max(body.own(body.arms[0],c),body.own(body.arms[1],c)),tint:tc});
    if(p.k==='seat')return trunkPatch(body,B,body.seat,-.125,.093,rows,around,{ext:.075,close:true,sink:c=>.007*Math.max(body.own(body.legs[0],c),body.own(body.legs[1],c)),tint:tc});
    if(p.k==='band')return trunkPatch(body,B,body.wrap,p.y0,p.y1,Math.max(1,Math.round((p.rows||rows)*(p.y0<.02&&!LOD?1.5:1)/(p.rows?1<<LOD:1))),around,{off:p.off,flare:p.flare||0,open:p.open||0,ext:p.y0<.02?.26:.09,hem:p.y0<.02,dip:p.dip,tint:tc});
    if(p.k==='upper')return limbPatch(body,body.arms[i],body.side[i],0,1.0,rows,around,{ext:.03,region:0,skin,dome:[4,2,1][LOD],sink:c=>.0035*(p.seam||1)*(1-body.own(body.arms[i],c)),tint:tc});
    if(p.k==='cap')return limbPatch(body,body.arms[i],body.side[i],0,.2,[3,2,1][LOD],[15,8,6][LOD],{ext:.034,dome:[4,2,1][LOD],lip:.0045,sink:c=>-.0045+.006*(1-body.own(body.arms[i],c)),tint:tc});
    if(p.k==='fore')return limbPatch(body,body.arms[i],body.side[i],1,p.end||1.985,rows,around,{region:0,skin,cap1:!skin,tint:tc});
    if(p.k==='cuff'){const leg=p.limb==='leg',L=leg?body.legs[i]:body.arms[i],near=p.s0<.6;return limbPatch(body,L,near?(leg?body.seat:body.side[i]):L,p.s0,p.s1,Math.max(1,Math.ceil((p.s1-p.s0)*[9,5,3][LOD])),(leg?[18,9,6]:[15,8,6])[LOD],{ext:.04,region:leg?.25:0,band:p.off,tint:tc});}
    if(p.k==='thigh')return limbPatch(body,body.legs[i],body.seat,.1,1,rows,around,{ext:.035,region:.25,skin,sink:c=>.006*(1-body.own(body.legs[i],c)),tint:tc});
    return limbPatch(body,body.legs[i],body.legs[i],1,p.end||2.04,rows,around,{region:.25,skin,cap1:p.hem,tint:tc});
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
      }else p.m.geometry=shared(['rest',rig.restKey,p.k,p.i,LOD,p.y0,p.y1,p.off,p.flare,p.open,p.dip,p.skin,p.hem,p.end,p.seam].join('/'),()=>layPatch(p,body,spec,B));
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
  function settle(fig,lod,live){
    const rig=fig.rig;if(!rig||!rig.levels||rig.settled)return fig;
    if(!live||!lod)refit(rig);   // drawn one by one, the ones too far off to show it keep their plain colours
    if(lod!==undefined&&lod!==rig.lod){
      const was=LOD;LOD=rig.lod=lod;for(const l of rig.levels)l.m.geometry=l.make();LOD=was;
    }
    if(rig.laid.length){fig.updateWorldMatrix(true,true);layBody(rig,jointsOf(rig),true);for(const o of rig.plugs)o.visible=false;}
    // A scene's own patterned cloth repeats over a limb, where the sheets of this file cover the figure once.
    for(const p of rig.laid)if(p.m.userData.wide){const U=p.m.geometry.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*4,U.getY(i)*2.2);}
    // Buttons, cords and clasps nobody can see from here.
    if(rig.lod)fig.traverse(o=>{
      if(!o.isMesh||o.userData.keepSmall)return;const g=o.geometry;if(!g.attributes.position.count)return;if(!g.boundingSphere)g.computeBoundingSphere();
      if(g.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)<.011*rig.lod)o.visible=false;
    });
    rig.settled=true;return fig;
  }
  // How large a figure's head is drawn on a 1000 px high screen: in the still's own view, or, at half the weight,
  // from the closest its orbit allows. Phones on the lite look count it smaller.
  function size(S,fig){
    const C=S.cam,rig=fig.rig;if(!C||!C.p||!C.t||!rig.head)return null;
    const p=C.p.isVector3?C.p:_c1.fromArray(C.p),t=C.t.isVector3?C.t:_c2.fromArray(C.t),k=1000/(2*Math.tan((C.fov||50)*pi/360)),h=.33*Math.abs(rig.head.getWorldScale(_c3).y);
    rig.head.getWorldPosition(_v3);
    const d=_v3.distanceTo(p),reach=p.distanceTo(t),near=S.orbit&&S.orbit.dist?S.orbit.dist[0]:.8,close=Math.max(d*near*.8,d-(1-near)*reach,.4);
    _c3.subVectors(t,p).normalize();
    return Math.max(_v3.sub(p).dot(_c3)/d>.45?h*k/d:0,.5*h*k/close)/(LITE?1.9:1);
  }
  // Settles every figure under root (or in a list) that take() accepts: fine detail for the few largest in view,
  // less for those behind them, least for the far crowd.
  const FINE=LITE?8:16,_c1=new T.Vector3(),_c2=new T.Vector3(),_c3=new T.Vector3();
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
        const n=dull?new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide}):m.clone();if(!dull&&m.defines)n.defines={...D};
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
  function settleAll(S,root,take,live){
    const all=[];
    for(const r of Array.isArray(root)?root:[root])if(r)r.traverse(o=>{if(o.rig&&o.rig.levels&&!o.rig.settled&&(!take||take(o))){o.updateWorldMatrix(true,true);all.push([o,size(S,o)]);}});
    all.sort((a,b)=>(b[1]??99)-(a[1]??99)).forEach(([o,px],i)=>{
      const lod=px===null?o.rig.lod:px>=(i<5?22:42)&&i<FINE?0:px>=10?1:2;
      try{settle(o,lod,live);if(live)pool(S,o,lod===2);}catch(e){console.warn('settle',o.name,e);}
    });
  }
  // What the shader makes of a figure's vertex, for scenes that bake crowds to plain vertex colours: the material's
  // colour times the painted sheet at that vertex and the shading it carries. shade(m, geo)(i, colour) edits colour.
  function shade(m,geo){
    const C=m.vertexColors&&geo.attributes.color,U=geo.attributes.uv,D=m.defines||{};if(!C)return null;
    let px=null;const img=m.map&&!D.NYC_HAIR&&m.map.image;
    if(img&&img.getContext){let q=sheets.get(img);if(!q)sheets.set(img,q=img.getContext('2d').getImageData(0,0,img.width,img.height).data);px=q;}
    return (i,c)=>{
      let a=1,b=1,d=1;
      if(D.NYC_HAIR)a=b=d=1/HAIR_K;
      else if(px){const x=Math.min(img.width-1,Math.max(0,U.getX(i)*img.width|0)),y=Math.min(img.height-1,Math.max(0,(1-U.getY(i))*img.height|0)),o=(y*img.width+x)*4;a=lin(px[o]);b=lin(px[o+1]);d=lin(px[o+2]);}
      c.r*=a*C.getX(i);c.g*=b*C.getY(i);c.b*=d*C.getZ(i);return c;
    };
  }
  const sheets=new Map(),lin=v=>Math.pow(v/255,2.2);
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
    fist:{f:[[1.5,1.75,.95],[1.5,1.8,.95],[1.5,1.8,.95],[1.45,1.75,.95]],spread:0,thumb:[[.3,-.7,.65],[-.45,-.35,.82],[-.8,-.15,.58]]},
    grip:{f:[[1.15,1.4,.8],[1.15,1.45,.85],[1.15,1.45,.85],[1.1,1.4,.8]],spread:0,thumb:[[.4,-.6,.7],[-.2,-.45,.87],[-.55,-.3,.78]]},
    open:{f:[[.08,.1,.05],[.06,.08,.04],[.08,.1,.05],[.1,.12,.06]],spread:.13,thumb:[[.78,-.58,.22],[.82,-.52,.22],[.82,-.55,.18]]},
    flat:{f:[[0,.02,0],[0,.02,0],[0,.02,0],[0,.02,0]],spread:.02,thumb:[[.42,-.88,.2],[.32,-.94,.12],[.25,-.96,.1]]},
    point:{f:[[.05,.06,.03],[1.5,1.8,.95],[1.5,1.8,.95],[1.45,1.75,.95]],spread:.02,thumb:[[.3,-.7,.65],[-.4,-.4,.82],[-.75,-.2,.62]]},
    cast:{f:[[.05,.08,.04],[1.1,1.45,.8],[1.15,1.5,.85],[.1,.12,.06]],spread:.16,thumb:[[.8,-.55,.2],[.84,-.5,.2],[.84,-.52,.16]]},
    thwip:{f:[[.05,.05,.03],[1.55,1.8,1],[1.55,1.8,1],[.08,.08,.05]],spread:.14,thumb:[[.8,-.55,.2],[.84,-.5,.22],[.84,-.5,.18]]}
  };
  const fingerSpec=[[.027,-.094,.073,.0099],[.009,-.098,.081,.0103],[-.009,-.096,.076,.0097],[-.026,-.089,.059,.0087]];
  function handGeo(style,s,nude){
    if(nude)return shared('hand/nude'+style+s+LOD,()=>skinned(handGeo(style,s).clone(),(x,y,z)=>{const o=y<-.088?.94:1,p=z>.006?1.05:1;return [o*1.02*p,o*(.93-.05*smooth(-.1,-.17,y))*p,o*(.9-.05*smooth(-.1,-.17,y))*p];}));
    return shared('hand/'+style+s+LOD,()=>{
      const P=handPoses[style]||handPoses.relaxed,parts=[];
      const palmLen=.096;
      parts.push([grid(LOD?6:8,LOD?3:5,(u,v)=>{
        const a=u*pi*2,sn=Math.sin(a),c=Math.cos(a),e=(1-Math.pow(Math.abs(2*v-1),5))**.2;
        const y=.012-(palmLen+.006)*v,w=(.036+.008*v)*e,d=(c>0?.0185:.0145)*e;
        let x=w*spow(sn,2/3),z=d*spow(c,2/2.4)+.002;
        if(c>0)z+=.008*gauss(x-s*.022,.017)*gauss(y+.032,.024)*c+.004*gauss(x+s*.026,.014)*gauss(y+.05,.03)*c;
        return [x,y,z];
      })]);
      const Z=vec([0,0,1]);
      const fingers=LOD?[[0,-.095,.075,.034]]:fingerSpec;
      fingers.forEach(([fx,fy,len,r],i)=>{
        const curl=LOD?P.f[1]:P.f[i],spread=LOD?0:(1.5-i)*P.spread*s;
        const d0=vec([Math.sin(spread),-Math.cos(spread),0]),pts=[vec([fx*s,fy+.016,.001]),vec([fx*s,fy,.002])];
        let c=0;
        [.46,.3,.24].forEach((k,j)=>{
          c+=curl[j];
          const d=d0.clone().multiplyScalar(Math.cos(c)).addScaledVector(Z,Math.sin(c));
          const p=pts[pts.length-1].clone().addScaledVector(d,len*k);
          if(!LOD&&j<1)pts.push(pts[pts.length-1].clone().lerp(p,.5));
          pts.push(p);
        });
        parts.push([sweep(pts,t=>r*(1-.22*t),LOD?4:5,{flat:LOD?.38:.92})]);
      });
      const th=P.thumb.map(d=>vec([d[0]*s,d[1],d[2]]).normalize());
      const tp=[vec([s*.02,-.012,.006]),vec([s*.028,-.026,.012])];
      [.03,.032,.027].forEach((k,j)=>{
        const p=tp[tp.length-1].clone().addScaledVector(th[j],k);
        if(!LOD&&j===1)tp.push(tp[tp.length-1].clone().lerp(p,.5));
        tp.push(p);
      });
      parts.push([sweep(tp,t=>.0125-.003*t,LOD?4:6)]);
      return merge(parts);
    });
  }
  const gripCentre=vec([0,-.07,.022]);

  // ---------------------------------------------------------------- shoes
  // Heel at z = -.075, toe at z = .195, sole on y = 0 (in the foot frame).
  function shoeGeo(kind){
    return shared('shoe/'+kind+LOD,()=>{
      const bare=kind==='bare',sole=kind==='sole';
      if(!bare){
        // A last seen from above: a round heel, a waist, the ball of the foot and a blunt toe.
        const half=spline([[-.078,.0],[-.074,.018],[-.06,.034],[-.035,.0405],[.02,.0385],[.07,.044],[.115,.0505],[.15,.047],[.178,.034],[.19,.017],[.195,0]]),rim=u=>{const a=u*2*pi,z=.0585-Math.cos(a)*.1365;return [Math.sign(Math.sin(a))*half(z),z];};
        const top=spline([[-.08,.088],[-.04,.105],[.02,.092],[.07,.068],[.12,.048],[.16,.037],[.2,.03]]);
        if(sole)return grid(LOD?12:24,3,(u,v)=>{const [x,z]=rim(u),k=[[0,.017],[1.05,.017],[1.05,.001],[0,.001]][Math.round(v*3)];return [x*k[0]+(k[0]>1?Math.sign(x)*.0015:0),k[1]+(z>.11?(z-.11)*.09:0),k[0]?.0585+(z-.0585)*1.018:.0585+(z-.0585)*.9];});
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
  // A fabric cowl over the head, open below `cut` at the front (head frame).
  // cut: a number is a straight brow line (Daredevil); 'eyes' is Captain
  // America's cowl, down over the nose bridge with open almond eye holes and
  // the edge running under the eyes along the cheekbones.
  function cowlGeo(type,cut,id=0){
    return shared('cowl/'+type+cut+id+LOD,()=>{
      const H=headShape(type,id),edge=spline(cut==='eyes'?
        [[0,-.012],[.09,-.004],[.19,.016],[.31,.029],[.43,.024],[.53,.004],[.63,-.026],[.78,-.05],[.98,-.074],[1.25,-.11],[1.6,-.16],[pi,-.16]]:
        [[0,cut],[.45,cut-.008],[.85,cut-.04],[1.25,-.11],[1.6,-.16],[pi,-.16]]);
      const cols=[];
      if(cut==='eyes'&&!LOD){for(let i=0;i<=32;i++)cols.push(-1.1+i*2.2/32);for(let i=1;i<=8;i++){const v=1.1+i*(pi-1.1)/8;cols.push(v,-v);}cols.sort((a,b)=>a-b);}
      const nu=cols.length?cols.length-1:LOD?12:26;
      const shell=grid(nu,LOD?8:16,(u,v)=>{
        const th=cols.length?cols[Math.round(u*nu)]:u*pi*2,a=Math.abs(Math.atan2(Math.sin(th),Math.cos(th))),y=H.top-.0005+(Math.max(H.bottom+.004,edge(a))-H.top)*v;
        const p=H(th,y),dx=p[0],dy=p[1],dz=p[2]+.02,l=Math.hypot(dx,dy,dz)||1,t=.0055;
        return [p[0]+dx/l*t,p[1]+dy/l*t,p[2]+dz/l*t];
      });
      if(cut!=='eyes')return shell;
      // The helmet covers the ears.
      const parts=[[shell]],ex=H.width(.012)+.001;
      for(const s of sides)parts.push([sphere(8),mat4([s*ex,-.012,-.022],[0,s*.42,s*.06],[.018,.038,.03])]);
      return merge(parts);
    });
  }
  const EMPTY=new T.BufferGeometry();for(const [n,k] of [['position',3],['normal',3],['uv',2],['color',3]])EMPTY.setAttribute(n,new T.Float32BufferAttribute([],k));
  const flesh=()=>[SKIN_K,SKIN_K*.985,SKIN_K*.965];
  // How far a band stands off the limb: a little, and more where the costume asked for a wider one.
  const cuffOff=(r,lo,hi,r0,r1)=>Math.max(.004,Math.min(.016,.006+.5*(r-(r0+(r1-r0)*(lo+hi)/2))));
  const pulse=(t,center,width)=>Math.exp(-(((t-center)/width)**2));
  function figure(S,kind,x,z,{ry=0,y=0,scale=1,pose='stand',phase=0,carry=false,armor='',outfit='',
    externalArms=false,spiderLegs=false,targets=[],build:buildOpt='',hair:hairOpt='',beard:beardOpt,hands:handOpt='',lod}={}){
    if(!kinds.includes(kind))throw new RangeError('Unknown figure '+kind);
    // Crowds: past CH.autoLod civilians in one scene, the rest use the light build.
    if(lod===undefined&&kind==='civilian'&&S){const n=(crowdCount.get(S)||0)+1;crowdCount.set(S,n);lod=K.still||n>api.autoLod?1:0;}
    LOD=lod?1:0;
    const root=new T.Group();root.name=kind;root.position.set(x,y,z);root.rotation.y=ry;S.add(root);
    const R=rng(Math.round(x*937+z*7919)+123), pick=a=>a[Math.floor(R()*a.length)];
    const is=(...names)=>names.includes(kind), monster=is('hulk','abomination'), king=is('kingpin'),
      voided=is('void'), spidey=kind.startsWith('spiderman'), iron=is('ironman','ironman-mk50'), cap=is('cap','cap-ww2'),
      archer=is('hawkeye','hawkeye-2021','katebishop'), woman=is('blackwidow','katebishop')||outfit==='mj'||buildOpt==='female', ww=is('cap-ww2');
    const mk50=is('ironman-mk50'),lokian=is('loki','loki-muzzled'),bound=is('loki-muzzled'),
      coatSuit=is('loki-suit','thor-street'),brute=is('abomination'),sam=is('falcon'),
      homemade=is('spiderman-homemade'),raimi=is('spiderman-raimi'),ironSpider=is('spiderman-iron'),
      integrated=is('spiderman-integrated'),tasm=is('spiderman-tasm'),ffh=is('spiderman-ffh');
    // Style choices use their own stream, so colours chosen by R stay as before.
    const R2=rng(Math.round(x*613+z*3301)+57),R3=rng(Math.round(x*389+z*2207)+211),civ=is('civilian'),pick2=a=>a[Math.floor(R2()*a.length)];
    const btype=builds[buildOpt]?buildOpt:woman?'female':is('cap','cap-ww2','thor','thor-street','hawkeye','hawkeye-2021','daredevil','falcon','sentry','bullseye')?'heroic':
      spidey||lokian||is('loki-suit','void')?'slim':is('docock','wong')?'heavy':civ&&scale<.8?'child':
      civ&&(!outfit||outfit==='crew'||outfit==='uniform')?pick2(['average','average','average','slim','heavy','heroic']):'average';
    root.scale.setScalar(scale*(brute?1.62:monster?1.41:king?1.14:voided?1.23:woman?.94:1));
    if(is('shadow-burn')){burn(root,R);return root;}
    const g=group(root,0,0,0);
    g.scale.x=brute?1.09:monster?1.22:king?1.24:woman?.81:voided?.85:spidey?.825:.875;
    g.scale.z=monster?1.19:king?1.24:spidey?.86:.92;
    const skin=voided?'#020204':monster?hideSkin(brute):is('falcon')?'#774835':
      is('civilian')?pick(['#d6956e','#704634','#bf805d','#e7b990']):is('wong')?'#bd805f':'#dba27e';
    const scarlet=raimi?'#93182a':ironSpider?'#ae1723':tasm?'#ee2038':'#d51b2c';
    const web=homemade?finish('#b92132'):spidey?webbing(scarlet,raimi,ironSpider):red;
    const spiderBase=finish(ffh?'#101114':ironSpider?'#11223b':raimi?'#152855':
      homemade?'#235490':tasm?'#175cc2':integrated?'#18396c':'#164595',ironSpider?'nano':'knit');
    const ferrySuit=is('ironman')&&(armor==='xlvi'||!armor&&pose==='weld');
    const shell=ferrySuit?material('#ce2030',.36):mk50?finish('#901327','nano'):lacquer;
    const suit=spidey?web:iron?shell:lokian?finish('#0e382d','leather'):coatSuit?onyx:({
      cap:finish('#245ca8'),'cap-ww2':finish('#1a3351','leather'),hulk:skin,abomination:skin,
      thor:material('#272a31',.41),blackwidow:onyx,hawkeye:finish('#332038','leather'),
      'hawkeye-2021':finish('#161421'),katebishop:finish('#763da0'),
      strange:finish('#152e4a'),wong:finish('#622d31'),docock:finish('#354434','leather'),falcon:finish('#f2eee9'),
      daredevil:finish('#4b0f1c'),bullseye:finish('#0d0f12'),kingpin:'#f3eee2',sentry:finish('#101f3a'),void:skin,
      civilian:outfit?finish(({mj:'#282b39',student:'#747b89',casual:'#e4e0d8',tailored:'#323541',crew:'#be6e1f',uniform:'#645e48'})[outfit]||'#39353c'):pick(['#ac5237','#c59949','#58848b','#43556f','#927593','#383b40'])
    })[kind];
    const legs=is('hulk')?finish('#392745'):spidey?spiderBase:is('sentry','falcon')?navy:
      is('thor-street')?finish('#314057'):is('strange')?'#494951':is('wong')?'#382226':
      civ&&outfit==='casual'?finish(DENIM,'denim'):lokian||archer||is('thor','docock','civilian')?black:suit;
    const boot=monster||voided?skin:iron?shell:cap?(ww?hide:finish('#a72435','leather')):spidey?web:
      is('thor-street')?brown:is('sentry')?navy:onyx;
    const gloves=monster||voided||coatSuit||lokian||is('civilian','kingpin','strange','wong','thor','docock','sentry')?skin:boot;
    const crouch=pose==='crouch',run=pose==='run',fight=pose==='fight',fly=pose==='fly';
    const pull=pose==='web-pull',swing=pose==='swing',passenger=pose==='cling',fall=pose==='fall',
      casting=pose==='cast',weld=pose==='weld',hover=pose==='hover',punch=pose==='punch',
      throwing=pose==='throw',arching=pose==='shoot-bow',hold=pose==='hold',braced=fight||casting||punch||throwing||arching;
    const hip=crouch?.57:run?.88:braced?.851:.94;
    const trunk=group(g,0,hip,0);trunk.rotation.x=crouch?.51:run?.26:swing?-.27:passenger?-.13:braced?.095:weld?.12:0;
    if(brute)trunk.rotation.x+=.33;
    // Skin and clothes are laid over the joints as one surface; armour and the giants keep their own plates.
    const fielded=!monster&&!iron,laid=[],plugs=[];
    const wide=mk50?.226:monster?.302:king?.264:woman?.215:builds[btype].wide;
    const B={...builds[btype],type:btype,wide,king,zf:king?.85:iron?.78:.70};
    B.laid=fielded;B.deep=civ?.86:.95;
    B.key=[btype,wide,king,B.zf,fielded&&B.deep].join();
    const lay=(parent,m,p)=>{const o=mesh(parent,EMPTY,m);o.userData.kit=o.material;laid.push({m:o,...p});return o;};
    // Heads, hair and hands are drawn at the level of detail the figure ends up with (see settle).
    const levels=[],at=(parent,make,m)=>{const o=mesh(parent,make(),m);o.userData.kit=o.material;levels.push({m:o,make});return o;};
    const band=(m,y0,y1,off,o={})=>fielded?lay(trunk,o.open?sided(cloth(m)):cloth(m),{k:'band',y0,y1,off,...o}):layer(trunk,m,B,y0,y1,off,o);
    const plug=o=>{if(fielded)plugs.push(o);return o;};
    // The torso and mask have their own raised radial pattern. Reserve the
    // tiled relief for small panels so the two web patterns never overlap.
    const fabric=spidey&&!homemade?finish(scarlet,ironSpider?'nano':'knit'):suit;
    const garb=!civ?'':outfit==='tailored'?'suit':outfit==='uniform'?'uniform':outfit==='student'?'hoodie':outfit==='casual'?'tee':
      outfit==='mj'?'top':outfit==='crew'?'crew':outfit?'plain':pick2(['suit','sweater','sweater','polo','tee']);
    const weave=civ||is('kingpin','loki-suit','docock','wong','strange','thor-street')?'cloth':is('blackwidow','hawkeye','thor','loki','loki-muzzled')?'leather':'tight';
    const jeans=civ&&outfit==='casual',baggy=civ||is('kingpin','loki-suit','docock','thor-street','wong','strange');
    const top=fielded?cloth(fabric,weave):fabric,trews=fielded?cloth(legs,jeans?'denim':weave):legs;
    const seamed=is('thor','cap','cap-ww2','falcon','hawkeye')||spidey;
    const torso=fielded?lay(trunk,top,{k:'torso',y1:garb==='suit'||king?.6:civ?.624:.644,y0:.05,dip:garb==='suit'||king?.03:civ?.022:0,seam:seamed?4:1}):layer(trunk,fabric,B,.02,.652,0);
    trunk.scale.y=1.012;
    // Trousers over the shirt tail, with the seat and the crotch closing between the thighs.
    if(fielded)lay(trunk,trews,{k:'seat'});else layer(trunk,legs,B,-.128,.105,.008);
    if(!monster&&!voided&&!spidey&&!iron&&!coatSuit&&!is('civilian','kingpin')){
      band(cap?hide:is('blackwidow')?steel:is('strange','wong')?hide:black,.049,.095,.011);
      box(trunk,is('loki','sentry','wong')?gold:steel,0,.072,.129,.077,.058,.019);
    }
    const holds=s=>s<0?is('thor','thor-street')||archer:king;
    const handStyle=s=>holds(s)?'grip':casting?(is('strange')?'cast':'open'):iron&&(hover||weld||fly)?'flat':fall?'open':
      pose==='gesture'&&s>0?'open':spidey&&crouch&&s<0?'thwip':monster||fight||punch||swing||pull||throwing||arching?'fist':
      passenger||hold||run||crouch?'grip':'relaxed';
    const hands=[],arms=[],hips=[],knees=[],feet=[];
    slim.clear();
    let volley,thrown,drape;
    const wings=[],tentacles=[];
    const waldoes=ironSpider&&spiderLegs?spiderLimbs(trunk):[];
    for(const s of sides){
      const thigh=[s*(woman?.104:.096),0,0],knee=[s*(crouch?.3:braced?.211:monster?.17:.13),-hip*.46,crouch?.28:braced?s*.1+.11:.048],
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
      foot.joint.scale.set(monster?.92:.84,1,monster?.94:.85);
      hips.push(hipJoint.joint);knees.push(shin.joint);feet.push(foot.joint);
      const lb=monster?1:B.leg;
      const trousered=!monster&&(civ||is('kingpin','loki-suit','docock','thor-street'));
      const li=+(s>0);
      if(fielded){
        lay(upperLeg,trews,{k:'thigh',i:li});const over=trousered&&!is('thor-street');lay(leg,trews,{k:'shin',i:li,hem:over,end:over?2.11:2.0});
        slim.set(upperLeg,(m,lo,hi,r)=>lay(upperLeg,cloth(m,'tight'),{k:'cuff',limb:'leg',i:li,s0:lo,s1:hi,off:cuffOff(r,lo,hi,.106,.088)}));
        slim.set(leg,(m,lo,hi,r)=>lay(leg,cloth(m,'tight'),{k:'cuff',limb:'leg',i:li,s0:1+lo,s1:1+hi,off:cuffOff(r,lo,hi,.092,.06)}));
      }else limb(upperLeg,legs,thigh,knee,trousered?'thighT':'thigh',(monster?1.14:homemade?1.065:1)*lb);
      // The knee is exactly as wide as the thigh and shin it joins.
      const kb=(monster?1.15:homemade?1.09:1)*lb;
      plug(ball(leg,monster?skin:trews,...knee,(trousered?.0795:.0745)*kb,.076*kb,(trousered?.0785:.076)*kb,trousered&&!LOD?12:undefined)).scale.multiplyScalar(fielded?.93:1);
      if(!fielded)limb(leg,monster?skin:legs,knee,ankle,trousered?'calfT':'calf',(monster?1.15:homemade?1.12:1)*lb);
      if(brute){
        const [x,y,z]=knee;
        muscle(upperLeg,tendon,[s*.121,-.067,.075],[x,y+.045,z+.057],.057);
        muscle(upperLeg,moss,[s*.167,-.04,-.008],[x+s*.041,y,z+.017],.071);
        ball(leg,tendon,x,y,z+.061,.078,.076,.055);
        bone(leg,ivory,[x,y,z+.087],[x+s*.023,y+.037,z+.178],.045,.002);
        muscle(leg,moss,[x,y-.051,z-.057],[ankle[0],ankle[1],ankle[2]-.01],.061);
      }
      if(!monster&&!homemade&&!voided&&!king&&!is('civilian','loki-suit','docock')){
        section(leg,boot,knee,ankle,ww?.11:.31,.56,.09,.086);
        section(leg,boot,knee,ankle,.56,1,.086,.061);
      }
      ball(leg,boot,...ankle,.051*lb,.053,.053*lb,8);
      if(iron){
        section(upperLeg,gold,thigh,knee,.21,mk50?.46:.71,.117,.112);
        greave(upperLeg,shell,thigh,knee,.121,s*(mk50?.12:.58));
        greave(leg,shell,knee,ankle,.103,-s*.18);
        section(upperLeg,shell,thigh,knee,.69,.83,.114,.098);
        section(upperLeg,gun,thigh,knee,.82,.96,.096,.09);
        if(weld||hover||fly)jet(S,foot.bind,ankle,s);
        section(leg,gold,knee,ankle,.22,mk50?.39:.62,.097,.093);
        section(leg,shell,knee,ankle,mk50?.39:.62,.94,.094,.075);
        ball(leg,shell,knee[0],knee[1],knee[2]+.048,.089,.105,.058);
        ball(foot.bind,light,ankle[0],ankle[1]-.093,ankle[2]+.049,.047,.006,.077);
        for(let i=0;i<(mk50?3:2);i++)section(leg,gun,knee,ankle,.63+i*.108,.647+i*.108,.097-i*.004);
      }
      if(spidey&&!homemade)section(leg,ironSpider||integrated?gold:onyx,knee,ankle,.29,.334,.092);
      if(is('sentry'))section(leg,gold,knee,ankle,.29,.41,.092);
      if(homemade){
        section(leg,spiderBase,knee,ankle,.76,.931,.081,.072);
        section(leg,web,knee,ankle,.915,1,.071);
        ball(foot.bind,white,ankle[0],ankle[1]-.075,ankle[2]+.051,.076,.017,.142);
      }
      if(cap)section(leg,boot,knee,ankle,ww?.09:.27,ww?.17:.36,.093);
      if(is('daredevil','bullseye'))ball(leg,onyx,knee[0],knee[1],knee[2]+.034,.06,.08,.05);
      const shoeAt=[ankle[0],ankle[1]-.092,ankle[2]];
      at(foot.bind,()=>shoeGeo(monster||voided?'bare':'shoe'),boot).position.set(...shoeAt);
      if(!monster&&!voided)at(foot.bind,()=>shoeGeo('sole'),homemade?white:iron?gun:spidey&&!homemade?boot:'#1d1b1a').position.set(...shoeAt);
      if(is('hulk')){
        section(upperLeg,legs,thigh,knee,.76,1,.115,.1);
        for(let i=0;i<13;i++){
          const u=i*2*pi/13,x=knee[0]+.089*Math.cos(u),z=knee[2]+.089*Math.sin(u);
          bone(upperLeg,legs,[x,knee[1]+.044,z],[x,knee[1]-.019-R()*.099,z],.029,.003);
        }
      }
      // Rest pose: upper arms hang close to the ribs, elbows soft, hands by the thighs.
      const sx=fielded?wide*(king?.92:.845):wide,a=[s*sx,fielded?.488:.518,0],e=monster?[s*.409,.235,.04]:[s*(sx+.04),.228,-.028],w=monster?[s*.425,-.014,.11]:[s*(sx+.05),-.07,.05];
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
      arms.push(arm);hands.push(hand);
      const bulky=(monster?1.34:woman?.85:spidey?.89:B.arm)*(monster||iron?1:.86);
      const sleeve=is('thor')?finish('#929399','mail'):spidey?spiderBase:is('hawkeye')?skin:suit;
      // A small round fills the socket when the arm lifts; the deltoid rides on the arm.
      const blended=!monster&&!iron&&!spidey&&!is('thor');
      plug(ball(trunk,suit,a[0]-s*(blended?.022:.012),a[1]-(blended?.02:.006),a[2],.074*bulky,.074*bulky,.08*bulky,8)).scale.multiplyScalar(fielded?.8:1);
      if(!blended&&!fielded){
        const dir=vec(e).sub(vec(a)).normalize(),c=vec(a).addScaledVector(dir,.045).add(vec([-s*.004,0,0]));
        const dl=ball(upper,suit,c.x,c.y,c.z,(monster?.112:.084)*bulky,.108*bulky,(monster?.124:.09)*bulky);
        dl.quaternion.setFromUnitVectors(vec([0,1,0]),dir);
      }
      const foreM=sam?navy:homemade?spiderBase:cap||iron||spidey?boot:is('thor')?gun:is('hawkeye')?skin:suit;
      if(fielded){
        const ai=+(s>0),dressed=m=>m===skin?skinMat(skin):cloth(m,weave),bare=m=>m===skin?{skin:true,tint:flesh}:{};
        lay(upper,dressed(sleeve===suit?fabric:sleeve),{k:'upper',i:ai,seam:seamed?4:1,...bare(sleeve)});lay(fore,dressed(foreM),{k:'fore',i:ai,...bare(foreM)});
        if(sleeve!==suit&&!spidey)lay(upper,cloth(fabric,weave),{k:'cap',i:ai});
        slim.set(upper,(m,lo,hi,r)=>lay(upper,cloth(m,'tight'),{k:'cuff',limb:'arm',i:ai,s0:lo,s1:hi,off:cuffOff(r,lo,hi,.095,.083)}));
        slim.set(fore,(m,lo,hi,r)=>lay(fore,cloth(m,'tight'),{k:'cuff',limb:'arm',i:ai,s0:1+lo,s1:1+hi,off:cuffOff(r,lo,hi,.081,.05)}));
      }else limb(upper,sleeve,a,e,blended?'upperarm':'biceps',bulky);
      if(iron){
        ball(upper,shell,...a,.127,.118,.143);
        section(upper,gun,a,e,.76,.98,.08);
        section(fore,shell,e,w,.41,.94,.091,.068);
      }
      plug(ball(fore,sleeve,...e,.066*bulky,.067*bulky,.066*bulky)).scale.multiplyScalar(fielded?.88:1);
      if(!fielded)limb(fore,foreM,e,w,'forearm',bulky);
      if(iron){
        section(upper,gold,a,e,.31,mk50?.48:.77,.108,.099);
        section(fore,gold,e,w,.14,.42,.09,.094);
        for(let j=0;j<(mk50?4:2);j++)section(fore,gun,e,w,.44+j*.117,.46+j*.117,.094-j*.005);
      }
      if(spidey){
        if(ffh||ironSpider)section(upper,web,a,e,.2,ffh?.73:.6,.097,.091);
        if(ironSpider)section(upper,gold,a,e,.582,.647,.095);
        section(fore,integrated||ironSpider?gold:black,e,w,.016,.066,.083);
        if(homemade){
          section(fore,web,e,w,.487,1,.091,.069);
          section(fore,onyx,e,w,.63,.84,.089);
          section(fore,steel,e,w,.697,.76,.092);
        }else if(!raimi&&!tasm){
          section(upper,ironSpider||integrated?gold:black,a,e,.39,.455,.101);
          section(fore,ironSpider?gold:black,e,w,.73,.849,.069,.064);
          const emitter=vec(e).lerp(vec(w),.8);
          ball(fore,gun,emitter.x,emitter.y,emitter.z+.055,.037,.025,.024);
        }
      }
      if(cap&&!ww){
        section(upper,white,a,e,.33,.86,.108,.095);
        section(fore,suit,e,w,0,.26,.078,.088);
      }
      if(is('daredevil','bullseye')){
        section(upper,onyx,a,e,.23,.47,.103);
        section(fore,onyx,e,w,.49,.93,.081,.059);
        if(is('daredevil')){
          section(upper,black,a,e,.69,.765,.09,.084);
          section(upperLeg,onyx,thigh,knee,.15,.245,.115);
        }
      }
      if(is('blackwidow')){
        section(fore,gun,e,w,.52,.94,.071);
        for(let i=0;i<5;i++)section(fore,steel,e,w,.55+i*.08,.578+i*.08,.073);
      }
      if(is('strange'))for(let j=0;j<4;j++)section(fore,hide,e,w,.28+j*.16,.41+j*.16,.078-j*.004);
      if(monster){
        muscle(upper,brute?tendon:skin,[a[0],a[1]-.019,.074],[e[0],e[1]+.03,e[2]+.047],.092);
        muscle(upper,brute?moss:skin,[a[0],a[1],-.077],[e[0],e[1],e[2]-.069],.083);
        muscle(fore,brute?tendon:skin,[e[0]+s*.043,e[1],e[2]+.066],[w[0],w[1],w[2]+.046],.056);
        if(brute)bone(fore,ivory,e,[e[0]+s*.133,e[1]-.084,e[2]-.172],.068,.003);
      }
      if(is('sentry'))for(const t of [.38,.85])section(fore,gold,e,w,t,t+.1,.081-.021*t);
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
      // The sleeve, cuff and trim share one taper. Never scale the joint
      // frame itself, as that would also move the wrist attachment.
      const taper=monster?1:iron?.92:.85;
      if(!fielded)for(const o of fore.children)if(o.geometry?.type!=='SphereGeometry'){
        o.scale.x*=taper;o.scale.z*=taper;
      }
      // A real hand: palm, thumb and four fingers in the pose's grip.
      const palm=group(hand,0,0,0);
      palm.scale.setScalar((monster?1.3:iron?1.08:woman?.9:1)*(btype==='child'?.94:1)*(monster?1:Math.sqrt(bulky/(iron?.96:.83))));
      const style=handOpt||handStyle(s);
      const nude=gloves===skin&&fielded&&!voided;
      at(palm,()=>handGeo(style,s,nude),nude?skinMat(skin):gloves);
      arm.palm=palm;arm.style=style;
      if(casting||fall)arm.wrist.hint=[s*.25,.1,1];
      else if(punch&&s>0||throwing)arm.wrist.hint=[0,-1,.2];
      else if(pose==='gesture'&&s>0)arm.wrist.hint=[-s*.3,1,.3];
      else if(iron&&(hover||weld||fly))arm.wrist.hint=[0,0,1];
      else if(swing||pull||passenger)arm.wrist.hint=[0,0,1];
      arm.orient();
      if(iron)for(const [m,r,z] of [[gun,.03,.018],[light,.022,.024]])ball(palm,m,0,-.052,z,r,r,.007);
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
    const spec={B,top:{trunk:loose},sleeve:{fold:civ||king||is('loki-suit','docock','wong','strange','thor-street')?garb==='suit'?.0026:.0036:is('thor','loki','loki-muzzled','hawkeye')?.0012:.0006},trouser:{fold:baggy?garb==='suit'||king?.0026:.0036:.0008},armForm:weave==='cloth'?'armCloth':'armSkin',legForm:baggy?'legCloth':'legSkin',
      armBulk:B.arm*(woman?.79:weave==='cloth'?.81:btype==='heroic'?.88:.82)*(king?1.25:1),legBulk:B.leg*(baggy?.9:btype==='heroic'?.94:.9)*(king?1.12:1),seed:R3()*6|0};
    const rest=fielded&&bodyField(restJ,spec);
    // The point of the laid body in the direction of (x, z) at height y: what costume seams and badges are pinned to.
    const hug=(x,y,z,off=0,F=rest.top)=>{const n=vnorm([x,0,z-TZ]),d=onField(F,[0,y,TZ],n,Math.max(.06,Math.hypot(x,z-TZ)*.95),.07,-off);return [n[0]*d,y,TZ+n[2]*d];};
    // The front of the laid body at (x, y), and what is cut to lie on it: panels (rows of [y, left, right]) and straps.
    const lie=(x,y,off=0,F=rest.top)=>{
      let z=hug(0,y,1,off,F)[2];for(let i=0;i<8;i++){const p=hug(x,y,z,off,F),d=Math.abs(p[0]-x);z=p[2];if(d<.0008)break;}
      return z;
    };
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
    const rib=(m,h=.012,off=.004)=>mesh(trunk,grid(lod?12:28,4,(u,v)=>{
      const th=-u*2*pi,c=Math.cos(th),k=[[-h,-.001],[-h*.8,off],[h*.5,off],[h*.8,off*.3],[h*.3,-.004]][Math.round(v*4)],y=.622-.022*Math.max(0,.4+.6*c)**2+k[0];
      return hug(.07*Math.sin(th),y,TZ+.07*c,k[1]);
    }),m);
    // A turned-down collar round the neck: a stand, a fold and a leaf that ends in two points. fall: how far it comes down.
    const collar=(m,{y=.64,fall=.034,gap=.2,point=.018,r=.004,lean=.012}={})=>{
      const nk=B.neck;
      const o=mesh(trunk,grid(lod?12:28,5,(u,v)=>{
        const th=Math.min(2*pi-gap,Math.max(gap,gap+(2*pi-2*gap)*u)),c=Math.cos(th),q=Math.sin(th),f=Math.max(0,c),tip=Math.pow(f,5)*point;
        const top=y+.014*(1-c)/2-.012*f,k=[[-.03,-.001],[0,0],[.0045,.004],[-fall*.3-tip*.3,.0075],[-fall*.75-tip*.7,.0075+lean*.7],[-fall-tip,.0085+lean]][Math.round(v*5)];
        const rx=.0635*nk+r+k[1],zf=.0515*(.55+.45*nk)+r+k[1]+.006*f,zb=.084*(.4+.6*nk)+r+k[1],zc=(zf-zb)/2,rz=(zf+zb)/2;
        return [q*rx,top+k[0],zc+c*rz];
      }),m);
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
    const neckMat=spidey||iron||voided||is('bullseye','daredevil')?suit:skin;
    if(monster)bone(trunk,neckMat,[0,.562,0],[0,brute?.707:.756,brute?.156:.003],.116,.069);
    else{const bare=neckMat===skin&&!voided;at(trunk,()=>neckGeo(B,!woman&&btype!=='child',bare),bare?skinMat(skin):fielded?cloth(neckMat,'tight'):neckMat);}
    const head=group(trunk,0,brute?.724:monster||iron?.792:.777,brute?.171:monster?.064:.018);head.rotation.x=fly?-1.15:casting?-.36:-trunk.rotation.x*.75;
    if(sam&&fly){head.rotation.x=-1.56;head.position.z=-.064;}
    head.scale.set(monster?.61:king?.665:.765,monster?.65:.731,monster?.652:.76);
    const mask=cap||iron||spidey||is('daredevil','bullseye');
    const htype=monster?'h':btype==='child'?'c':woman?'f':'m',cowl=cap||is('daredevil');
    // No two of a crowd have quite the same hair or complexion. The materials keep their plain colours, which
    // scenes look figures up by; a still mixes these in when it bakes the figure (stillkit.js).
    const tinted=(o,t)=>{if(t){o.userData.tint=t;o.userData.tintOf=o.material;}return o;};
    // Whose face it is: civilians draw one from the crowd's, each hero has their own.
    const cast=PEOPLE[htype],who=civ?R3()*cast|0:(({thor:1,'thor-street':1,loki:3,'loki-muzzled':3,'loki-suit':3,hawkeye:2,'hawkeye-2021':2,strange:5,wong:4,docock:2,falcon:0,kingpin:4,sentry:3,cap:0,'cap-ww2':0,daredevil:3,blackwidow:1,katebishop:0})[kind]||0)%cast;
    const iris=civ?(['#704634','#bf805d'].includes(skin)?(R3()<.7?3:0):R3()*3.4|0):is('thor','thor-street','sentry','cap','cap-ww2','strange','loki','loki-muzzled','loki-suit')?2:is('blackwidow','hawkeye','hawkeye-2021')?1:is('falcon','wong')?3:0;
    const shade=!civ?null:(()=>{const v=R3(),k=.75+.6*R3();return v<.13&&who<3?[3.4+k,4.4+k,5.6+k]:v<.3?[k*1.5,k*1.35,k*1.1]:v<.62?[k*.32,k*.36,k*.42]:[k,k,k];})();
    const faceSkin=monster?skin:skinMat(skin);let visage=null,scalpLine;
    const hairColor=voided?skin:is('blackwidow')?'#863824':is('sentry','thor','thor-street')?'#d0a560':outfit==='mj'?'#301c19':outfit==='casual'?'#af8049':is('civilian','hawkeye','hawkeye-2021')?brown:'#211e22';
    if(spidey||iron||voided||is('bullseye'))ball(head,mask?fabric:skin,0,0,0,.127,.159,.136);
    else if(brute){ball(head,skin,0,.021,-.03,.123,.139,.13);face(head,skin,monster,brute,false);}
    else{
      // One sculpted head: brow, sockets, cheekbones, nose, ears, jaw and chin.
      visage=at(head,()=>cowl&&!cap?headGeo(htype,who):faceGeo(htype,who,scalpLine),faceSkin);
      if(cowl)at(head,()=>cowlGeo(htype,cap?'eyes':-.056,who),fabric);
      if(!cowl||cap)at(head,()=>eyeGeo(htype,who,iris)||EMPTY,eyeMat()).castShadow=false;
    }
    if(brute)for(const s of sides)bone(head,skin,[s*.097,0,0],[s*.181,.091,-.083],.055,.001);
    if(is('bullseye')){
      for(const s of sides)ball(head,'#282b31',s*.05,.002,.126,.046,.017,.01).rotation.z=s*.19;
      for(const r of [.017,.031])
        mesh(head,shared('mark'+r,()=>new T.TorusGeometry(r,.004,5,24)),gun,0,.074,.12).rotation.x=-.49;
    }
    const hair=woman||lokian||coatSuit||is('strange','docock','hulk','hawkeye','hawkeye-2021','civilian','sentry','thor');
    if(hair||hairOpt){
      const color=hairColor;
      const style=hairStyles[hairOpt]!==undefined&&hairOpt?hairOpt:is('thor','thor-street','blackwidow','katebishop')?'long':lokian||is('loki-suit')?'slick':
        is('docock')?'messy':is('hulk')?'crop':is('hawkeye','hawkeye-2021')?'crew':is('strange','sentry')?'side':woman?(civ&&!outfit?pick2(['long','long','ponytail','bun']):'long'):
        outfit==='casual'?'swept':outfit==='tailored'?'side':outfit==='student'?'messy':outfit==='uniform'?'crew':outfit==='crew'||outfit?'short':
        civ?pick2(['short','short','side','side','crew','curly','messy','bald']):'short';
      const S=hairStyles[style];
      if(S&&visage&&!monster){scalpLine=S.line;visage.geometry=faceGeo(htype,who,scalpLine);}
      if(S)tinted(at(head,()=>hairGeo(htype,style,who),hairMat(color)),shade);
      const beard=beardOpt!==undefined?beardOpt:is('thor','thor-street')?'full':is('strange')?'goatee':civ&&!outfit&&!woman&&R2()<.18?'short':'';
      if(beard)tinted(at(head,()=>beardGeo(htype,beard===true?'short':beard,who),hairMat(color)),shade);
    }
    // Opaque masks and eyewear sit on top of the face.
    if(mask||is('falcon','docock'))for(const s of sides){
      if(spidey){
        if(homemade){
          if(s<0)ball(head,black,0,0,0,.134,.035,.142);
          ball(head,onyx,s*.062,.013,.122,.07,.062,.045);
          ball(head,material('#1b2633',.36),s*.063,.013,.151,.053,.048,.022);
          tube(head,steel,.004,[[s*.03,.031,.165],[s*.058,.049,.166],[s*.08,.043,.165]]);
        }else{
          lens(head,s,tasm?1.23:raimi?1.06:1.127,tasm?null:ironSpider?gold:'#08090e',raimi?steel:ironSpider?light:'#fcfffe');
        }
      }else{
        if(iron||is('bullseye'))continue;
        if(sam||is('docock'))ball(head,gun,s*.055,.005,.118,.064,.044,.023);
        if(cap)continue;
        if(is('daredevil'))lens(head,s,.62,'#1c0509',red);
        else ball(head,sam?red:is('docock')?black:skin,s*.052,0,.133,.043,.021,.014).rotation.z=s*.17;
      }
    }
    if(cap||sam){
      for(let i=-3;i<=3;i++){
        const x=i*.044;
        cut(i%2?white:red,[[.11,x-.022,x+.022],[.21,x-.022,x+.022],
          [.305-Math.abs(i)*.006,x-.022,x+.022]],.0025,.004,1,3);
      }
      star(trunk,0,.467,.166,.201,sam?blue:white);
      for(const s of sides){
        if(cap){
          strap(ww?hide:navy,[[s*.125,.55,-.05],[s*.12,.5,-.11],[s*.1,.36,-.13],[s*.05,.16,-.12]],.034,.002,.007);
          for(const d of ww?[0]:[0,.03])tube(trunk,ww?hide:white,.009,[hug(s*(.075+d),.556-d*.5,.12,.004),hug(s*(.12+d),.53-d*.4,.09,.004),hug(s*(.15+d*.8),.53-d*.3,.03,.004)]);
          box(head,white,s*.017,ww?.104:.082,ww?.152:.124,.013,.055,.012,s*.43);
          
          if(!ww)for(let j=0;j<3;j++)box(head,white,s*.122,.052-j*.012,-.009,.012,.009,.082-j*.013).rotation.x=.4;
          if(ww){
            if(s===1)ball(head,navy,0,.112,-.006,.158,.098,.164);
            strap(hide,[[s*.075,.11,.12],[s*.1,.33,.13],[s*.13,.52,.07],[s*.12,.56,-.03]],.036,.002,.008);
            box(trunk,steel,s*.1,.318,lie(.1,.318,.012),.044,.034,.008);
          }
          for(let i=0;i<(ww?3:2);i++){
            box(trunk,hide,s*(.087+i*.042),.065,.116-i*.033,.054,.085,.046);
            ball(trunk,gun,s*(.087+i*.042),.075,.142-i*.033,.007,.007,.005);
          }
        }else{
          tube(head,white,.021,[[s*.105,-.103,.067],[s*.124,.011,-.007],[s*.089,.1,-.09],[0,.119,-.096]]);
          cut(navy,[[.271,.105,.13],[.326,.025,.145],[.48,.14,.158]],.004,.008,s);
          strap(red,[[s*.03,.29,.13],[s*.09,.345,.12],[s*.155,.42,.07]],.018,.012,.004);
          box(head,white,s*.11,-.044,.069,.027,.145,.033,s*.28);
        }
      }
      if(cap)box(head,white,0,ww?.098:.076,ww?.155:.126,.039,.011,.013);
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
      helmet(head,shell,mk50);
      ball(trunk,gun,0,.579,0,.162,.061,.14);
      // Expo treats outlying groups directly under the torso as hand markers.
      const shoulders=!mk50&&!ferrySuit?group(trunk,0,.592,-.046):null;
      for(const s of sides){
        const count=mk50?5:3;
        for(let i=0;i<count;i++){
          const h=.22/count,y=.108+i*h;
          shellPanel(trunk,shell,[[y,.004,.094],[y+h*.45,.004,.132],[y+h,.002,.129]],
            (x,y)=>.117+y*.197-x*x*2,.039,s);
        }
        ball(trunk,shell,s*.096,.442,-.129,.124,.15,.072).rotation.z=-s*.28;
        tube(trunk,gun,.018,[[s*.018,.324,-.16],[s*.117,.426,-.2],[s*.193,.535,-.16]]);
        if(!mk50){
          const flap=plate(trunk,shell,[[0,0],[s*.129,.031],[s*.145,.248],[s*.024,.177]],.023);
          flap.position.set(s*.045,.359,-.164);flap.rotation.x=fly?-1:weld||hover?-.69:-.31;
          if(shoulders){
            // Closed shoulder cowling in the bulkier Mark VII silhouette.
            const pod=group(shoulders,s*.207,0,0);
            pod.rotation.set(-.18,0,-s*.21);
            box(pod,gun,0,0,0,.147,.075,.208);
            shellPanel(pod,shell,[[-.029,-.082,.082],[.034,-.079,.079],[.061,-.058,.058]],
              x=>.123-1.8*x*x,.235);
            box(pod,gold,0,.012,.123,.106,.009,.009);
          }
        }
        shellPanel(trunk,shell,[[.331,.043,.082],[.38,.027,.172],[.459,.036,wide],
          [.53,.022,wide],[.562,.047,.196],[.59,.102,.171]],
          (x,y)=>.204-2.3*x*x-1.9*(y-.47)**2,.046,s);
        tube(trunk,mk50?gold:gun,.012,[[s*.064,.396,.19],[s*.161,.458,.151],[s*.215,.534,.102]]);
        tube(trunk,gold,.018,[[s*.101,.16,.123],[s*.144,.27,.122],[s*.166,.368,.099]]);
        if(mk50){
          for(const d of [0,.014]){
            tube(trunk,d?gun:gold,.005,[[s*.066,.509+d,.197],[s*.123,.542+d,.162],
              [s*.179,.537+d,.133],[s*.226,.554+d,.113]]);
            tube(trunk,d?gun:gold,.004,[[s*.045,.358+d,.182],[s*.082,.335+d,.162],
              [s*.118,.288+d,.142],[s*.169,.217+d,.04]]);
          }
          tube(trunk,gold,.006,[[s*.035,.559,-.148],[s*.136,.508,-.192],[s*.193,.396,-.158]]);
        }
        if(ferrySuit){
          tube(trunk,steel,.014,[[s*.055,.535,.199],[s*.144,.563,.149],[s*.195,.552,.107]]);
          ball(trunk,light,s*.153,.478,.157,.013,.013,.009);
          ball(trunk,light,s*.113,.274,.148,.009,.013,.009);
          ball(trunk,light,s*.117,.469,-.199,.015,.015,.009);
        }
      }
      if(mk50){
        for(const [r,m,z] of [[1,gun,.182],[.84,light,.199]]){
          const reactor=plate(trunk,m,[[-.08,.044],[-.057,.062],[.057,.062],[.08,.044],[.019,-.064],[-.019,-.064]]);
          reactor.position.set(0,.45,z);reactor.scale.setScalar(r);
        }
      }else{
        ball(trunk,steel,0,.45,.193,.082,.082,.024);
        ball(trunk,light,0,.45,.211,.064,.064,.016);
      }

    }
    if(monster)buildMonster(trunk,head,skin,brute);
    if(lokian||coatSuit||is('thor','strange','wong','docock')){
      const coat=coatSuit||is('wong','docock'),length=coat?1.04:1.39;
      const sheet=new T.PlaneGeometry(1,1,28,16),p=sheet.attributes.position;
      const billow=p.clone();
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=.5-p.getY(i);
        const sweep=is('strange')?.29*v*v:0;
        // The cape lies on the shoulders and over the back, and breaks into folds as it falls clear of them.
        const free=smooth(0,.3,v),yoke=fielded?1-smooth(.02,.34,v):0;
        const x=u*(.48-.06*yoke+v*(coat?.18:.59))+sweep;
        const y=(fielded?.6-.16*u*u*(1-free):.585)-v*length*(crouch?.69:run||braced?.91:1)+.055*Math.sin(u*9)*v;
        let z=(fielded?-.125-.052*smooth(0,.12,v)*(1-smooth(.2,.6,v)):-.105)-v*(run||fly?.71:.267)+.044*Math.cos(u*34+v*2)*(fielded?free:1)+u*u*(.26+.2*yoke)-sweep*.48;
        const back=fielded&&y>-.05&&Math.abs(x)<.2&&hug(x*.9,y,-.2,.016);
        const breeze=v*v*(coat?.043:.145);
        if(back)z=Math.min(z,back[2]-Math.max(0,Math.abs(x)-Math.abs(back[0]))*-.6);
        p.setXYZ(i,x,y,z);
        billow.setXYZ(i,x+breeze*.55,y+breeze*(.48+.33*Math.sin(13*u)),z-breeze*(1+.45*Math.cos(12*u)));
      }
      sheet.morphAttributes.position=[billow];
      sheet.computeVertexNormals();
      const cape=material(is('strange','thor')?'#971427':lokian?'#0b4937':suit).clone();
      cape.side=T.DoubleSide;drape=mesh(trunk,sheet,cape);
      for(const s of sides){
        if(coat||lokian||is('strange'))shellPanel(trunk,cloth(suit),
          [[is('docock')?-.52:-.304,.06,.2],[-.23,.055,.19],[-.164,.05,.18],[-.08,.046,.168],[.02,.043,.155],[.104,.04,.145]],
          (x,y)=>Math.max(lie(x*.9,Math.max(y,.0),.006),lie(x*.9,Math.min(.02,Math.max(y,-.2)),.012,rest.all))+.1*Math.max(0,.06-y),.008,s);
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
            ball(trunk,gun,x,y,lie(x,y,.004),.062,.062,.02);
            ball(trunk,steel,x,y,lie(x,y,.016),.051,.051,.015);
          }
        }
        if(lokian){
          if(!bound){
            if(s===1)ball(head,gold,0,.104,0,.139,.085,.145);
            tube(head,gold,.027,[[s*.063,.098,.112],[s*.132,.22,.21],[s*.127,.362,.098],[s*.093,.405,-.048]]);
            bone(head,gold,[s*.093,.405,-.048],[s*.06,.437,-.139],.027,.001);
            box(head,gold,s*.108,.04,.092,.036,.18,.032,s*.19);
          }
          cut(onyx,[[.093,.026,.135],[.35,.05,.155],[.53,.075,.15],[.575,.085,.12]],.004,.008,s);
          cut(gold,[[.15,.025,.045],[.412,.075,.115],[.52,.095,.15],[.56,.1,.13]],.012,.007,s);
          if(!bound){
            for(let i=0;i<3;i++){
              const y=.29+i*.074;
              cut(gold,[[y,.014,.036],[y+.044,.009,.1+i*.008],
                [y+.082,.06,.116+i*.008],[y+.098,.088,.104+i*.008]],.013+.003*i,.007,s);
            }
            tube(trunk,gold,.011,[hug(s*.005,.545,.12,.01),hug(s*.06,.56,.11,.01),hug(s*.11,.57,.06,.01),hug(s*.13,.57,0,.01)]);
          }
          ball(trunk,gold,s*.2,.548,-.004,.105,.036,.115).rotation.z=-s*.36;
        }
        if(coatSuit||is('docock')){
          const lining=is('thor-street')?'#64686b':black;
          if(s===1)cut(lining,[[.099,-.03,.03],[.36,-.075,.075],[.58,-.085,.085],[.63,-.075,.075]],.003,.005);
          cut(cloth(is('docock')?'#506049':'#292c32'),
            [[.173,0,.03],[.3,.02,.07],[.427,.05,.12],[.44,.053,.095],[.455,.056,.115],[.56,.07,.115],[.6,.076,.105]],.009,.007,s);
        }
      }
      if(bound){
        ball(head,gun,0,-.078,.106,.112,.067,.049);
        for(let i=-3;i<=3;i++)box(head,steel,i*.024,-.074,.154-i*i*.0017,.01,.081,.012);
        for(const s of sides)bone(head,steel,[s*.086,-.071,.123],[s*.119,.048,.029],.012);
      }
      if(is('thor')){
        const hammer=group(hands[0],-.04,0,.047);
        if(throwing)thrown=hammer;
        hammer.rotation.z=.29;
        arms[0].wrist.axis=[-Math.sin(.29),Math.cos(.29),0];arms[0].orient();
        bone(hammer,hide,[0,-.132,0],[0,.326,0],.024);
        for(let i=0;i<9;i++)section(hammer,steel,[0,-.12,0],[0,.29,0],i/10,i/10+.022,.025);
        plate(hammer,steel,[[-.154,.279],[-.129,.254],[.129,.254],[.154,.279],[.154,.401],[.129,.426],[-.129,.426],[-.154,.401]],.155).position.z=-.078;
        for(const s of sides)box(hammer,gun,s*.12,.34,0,.012,.17,.164);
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
        }else box(trunk,'#995c3c',.079,-.038,.169,.093,.311,.027,-.15);
      }
    }
    if(is('sentry')){
      for(const s of sides){
        tube(trunk,gold,.013,[hug(s*.03,.585,.1,.005),hug(s*.1,.505,.137,.006),hug(s*.16,.53,.07,.006),hug(s*.17,.545,-.02,.006)]);
        strap(gold,[[s*.02,.088,.12],[s*.09,.098,.1],[s*.17,.12,0]],.04,.004,.009);
      }
      ball(trunk,gold,0,.092,lie(0,.092,.012),.042,.042,.013);
      if(fly){
        const halo=new T.Sprite(new T.SpriteMaterial({map:K.glowTex,color:'#ffbc47',blending:T.AdditiveBlending,transparent:true,opacity:.68,depthWrite:false}));
        halo.scale.set(3.3,3.3,1);halo.position.y=.98;g.add(halo);
      }
    }
    if(archer){
      const bow=group(hands[0],0,0,0);bow.rotation.y=arching?0:1.04;
      bow.rotation.z=arching?0:-.19;
      arms[0].wrist.axis=vec([0,1,0]).applyEuler(bow.rotation).toArray();arms[0].orient();
      const purple=is('katebishop')?'#a15cc8':'#613478';
      tube(bow,is('katebishop')?purple:black,.019,[[0,-.68,-.16],[0,-.603,-.206],[0,-.43,.047],[0,0,0],[0,.43,.047],[0,.603,-.206],[0,.68,-.16]]);
      for(const s of sides){
        strap(is('hawkeye-2021')?purple:onyx,[[s*.05,.2,.12],[s*.085,.36,.13],[s*.13,.52,.07],[s*.12,.56,-.03]],.034,.002,.006);
        if(!is('hawkeye'))strap(purple,[[s*.045,.478,.13],[s*.1,.5,.11],[s*.16,.53,.05]],.03,.003,.007);
      }
      strap(gun,[[0,.13,.12],[0,.35,.13],[0,.575,.1]],.009,.001,.003);
      if(arching){
        const string=new T.BufferGeometry();
        const p=new T.Float32BufferAttribute(new Float32Array(9),3);
        string.setAttribute('position',p);
        p.setXYZ(0,0,-.68,-.16);p.setXYZ(2,0,.68,-.16);
        const line=new T.Line(string,new T.LineBasicMaterial({color:white}));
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
      bone(bow,black,[0,-.096,0],[0,.096,0],.031);
      bone(trunk,black,[-.132,.11,-.17],[.219,.656,-.17],.076);
      for(let i=0;i<5;i++)bone(trunk,'#814287',[.17+i*.02,.61,-.168],[.271+i*.021,.791,-.168],.009);
      strap(black,[[.15,.1,.06],[.09,.22,.12],[-.03,.4,.13],[-.11,.535,.07],[-.1,.565,-.03]],.036,.008,.007);
    }
    if(is('blackwidow','daredevil','bullseye')){
      for(const s of sides){
        tube(trunk,black,.015,[hug(s*.07,.13,.12,.004),hug(s*.1,.27,.12,.004),hug(s*.125,.42,.12,.004),hug(s*.13,.52,.07,.004),hug(s*.12,.56,-.03,.004)]);
        if(is('daredevil'))bone(head,suit,[s*.079,.096,.066],[s*.093,.19,.087],.032,.001);
      }
      if(is('blackwidow')){
        tube(trunk,steel,.005,[[0,.57,.123],[0,.496,.166],[0,.41,.166],[0,.248,.132],[0,.09,.123]]);
        ball(trunk,steel,0,.074,.144,.044,.044,.011);
        ball(trunk,gun,0,.074,.155,.032,.032,.008);
        for(const s of sides)plate(trunk,red,[[-.018,s*.021],[.018,s*.021],[0,0]],.004).position.set(0,.074,.162);
      }
      if(is('daredevil'))monogram(trunk);
      if(is('daredevil'))for(const s of sides){
        muscle(trunk,onyx,[s*.15,.362,.067],[s*.132,.144,.072],.042);
        cut(onyx,[[.366,.061,.074],[.413,.021,.15],[.491,.005,.155],[.545,.1,.13]],.005,.009,s);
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
      const shirt='#e9e7e1',fz=(x,y,o=0)=>frontZ(B,x,y,o);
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
        panel(tie,[[.272,0,0],[.29,-.0125,.0125],[.45,-.0125,.0125],[.58,-.0092,.0092],[.612,-.0085,.0085]],.0085,.005,1,2);
        panel(tie,[[.604,-.0095,.0095],[.618,-.0125,.0125],[.636,-.0145,.0145]],.0125,.008,1,2);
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
      }else if(garb==='hoodie'){
        at(trunk,()=>hoodGeo(B),cloth(suit));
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
        spiderWeb(head,trunk,raimi?steel:material('#110f16'),raimi,hug);
        // Curve each textile insert around the ribs, following the lathe profile.
        for(const s of sides){
          const rows=[[.088,.162,.42],[.17,.159,.47],[.293,.195,.39],[.398,.227,.78],[.481,.236,1.12],[.526,.236,1.37]];
          const points=[],indices=[],seams=[[],[]],uv=[];
          rows.forEach(([y,r,a],j)=>{
            for(let i=0;i<=12;i++){
              const angle=s*(a+(pi-2*a)*i/12),v=hug((r+.006)*Math.sin(angle),y,(r+.006)*.708*Math.cos(angle),.0035);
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
            tube(trunk,integrated?black:ironSpider?gold:raimi?steel:black,integrated?.012:.006,seam);
            if(integrated)tube(trunk,gold,.006,seam.map(([x,y,z])=>[x,y,z+Math.sign(z)*.01]));
          }
          if(ironSpider||integrated)tube(trunk,gold,.013,[hug(s*.047,.434,.172,.006),hug(s*.12,.512,.134,.006),hug(s*.19,.54,.06,.006)]);
        }
        ball(trunk,web,0,.056,0,.18,.042,.132);
      }
      const size=homemade?.82:ffh||tasm||ironSpider?1.19:integrated?1.04:raimi?.96:.81;
      if(integrated)spiderBadge(trunk,gold,.452,.175,size*1.14);
      spiderBadge(trunk,ironSpider?gold:black,.452,integrated?.184:.175,size);
      if(!homemade){
        mesh(trunk,grid(10,8,(u,v)=>{const y=.55-.302*v,w=spline([[.248,.081],[.379,.136],[.49,.168],[.55,.127]])(y);return hug((u*2-1)*-w,y,-.17,.0045);}),spiderBase);
        spiderBadge(trunk,ffh?white:ironSpider||integrated?gold:raimi||tasm?red:'#080912',.429,-.188,raimi?1.32:1.17,true);
      }
    }
    if(sam){
      ball(trunk,gun,0,.418,-.16,.203,.21,.107);
      for(const s of sides)wings.push(flightWing(trunk,s));
    }
    if(is('docock')){
      box(trunk,gun,0,.335,-.16,.27,.41,.124);
      for(const s of sides)strap(hide,[[s*.09,.12,.12],[s*.115,.36,.12],[s*.13,.52,.07],[s*.12,.56,-.03]],.032,.016,.007);
    }
    if(is('docock')&&!externalArms)for(const s of sides)for(const up of sides){
      const socket=pivot(trunk,[s*.084,.31,-.12]),arm=socket.bind;
      tentacles.push(socket.joint);
      const lift=crouch&&up<0?.28:0;
      const path=K.curve([[s*.084,.31,-.12],[s*.451,.331,-.391],[s*.937,lift+.332+up*.64,-.192],
        [s*1.13,lift+.335+up*.63,.407],[s*.828,lift+.29+up*.458,.741]]);
      mesh(arm,new T.TubeGeometry(path,40,.047,8),gun);
      for(let j=0;j<25;j++)bone(arm,j%4?steel:gold,path.getPointAt(j/25).toArray(),path.getPointAt((j+.68)/25).toArray(),.066);
      ball(arm,K.emis('#ff4d0b',2.5),...path.getPoint(1).toArray(),.081,.081,.081);
      for(let i=0;i<3;i++){
        const a=i*pi*2/3,tip=path.getPoint(1),mid=tip.clone().add(vec([.135*Math.sin(a),.135*Math.cos(a),.118]));
        bone(arm,gun,tip.toArray(),mid.toArray(),.044);
        ball(arm,gold,...mid.toArray(),.048,.048,.048);
        bone(arm,steel,mid.toArray(),tip.add(vec([.04*Math.sin(a),.04*Math.cos(a),.258])).toArray(),.043,.002);
      }
    }
    if(voided){
      const ink=new T.MeshBasicMaterial({color:'#020205'});
      g.traverse(o=>{if(o.isMesh)o.material=ink;});
      ball(head,ink,0,.034,-.039,.184,.222,.19);
      ball(head,new T.MeshBasicMaterial({color:'#000000'}),0,-.008,.106,.128,.163,.062);
      for(const s of sides)tube(head,ink,.055,[[0,.21,.033],[s*.133,.115,.078],[s*.154,-.059,.074],[s*.203,-.193,0]]);
      darkness(S,g,R);
    }
    if(fly){
      g.rotation.x=pi/2;g.position.z=-hip;g.position.y=is('docock')?1.65:.96;
    }
    // Pose animation lives below the root. Scenes can independently move a ride or
    // snap an effect to a joint after this update. Time is in seconds, including t=0.
    const rig={hands,head,trunk,body:g,legs:hips,knees,feet,arms,wings,tentacles,spiderLegs:waldoes,build:B,lod:lod||0,laid,plugs,levels};
    if(fielded){
      rig.spec=spec;
      rig.restKey=[B.key,JSON.stringify(rig.spec.sleeve),rig.spec.seed%2,garb,weave,baggy,pose,scale<.8].join('|');
    }
    Object.defineProperty(root,'rig',{value:rig});
    const links=[];
    for(let i=0;i<2;i++){
      hands[i].name=i?'hand-positive-x':'hand-negative-x';
      if(targets[i])links.push(tether(root,hands[i],i,weld,targets[i]));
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
      }else if(crouch){
        trunk.rotation.x=lean+.15*sway;
        arms[0].reach(-.37,.026-.12*sway,.39);
        arms[1].reach(.42,.27+.155*sway,-.32);
        head.rotation.y=.5*breath;
      }else if(fight&&!bound){
        trunk.rotation.y=.28*sway;
        arms[0].reach(-.206,.5+.09*sway,.42+.096*breath);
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
    if(fielded){rig.spec.seed%=2;layBody(rig,restJ,false);}
    if(pose!=='stand'||voided||tentacles.length||waldoes.length||links.length){animate(0);S.up?.(animate);}
    return root;
  }
  const crowdCount=new WeakMap();
  // Layer a garment over a built figure's trunk (trunk frame, metres): y0..y1,
  // offset from the skin, optional flare towards y0 and a front opening.
  function dressLayer(fig,m,y0,y1,off=.008,o={}){return layer(fig.rig.trunk,m,fig.rig.build,y0,y1,off,o);}
  function surfacePoint(fig,angle,y,off=0){return trunkShape(fig.rig.build)(angle,y,off);}
  const api={figure,settle,settleAll,shade,kinds,autoLod:24,colors:{denim:DENIM,trousers:'#161922'},layer:dressLayer,surface:surfacePoint,builds:Object.keys(builds),
    hairStyles:Object.keys(hairStyles),handPoses:Object.keys(handPoses)};
  return api;
})();

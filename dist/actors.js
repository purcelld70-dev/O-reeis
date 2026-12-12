import * as T from 'three';
import {fitHair,fitEye,skinDepth,insignia,serviceCap} from './portrait.js';
import anatomy from './assets/humans/anatomy.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const roster={
  PL1:{skin:0xb77c57,cloth:0x273644,hair:0x32281d,shape:[1.05,1.00,1.04],uniform:true,hairStyle:'crop',headgear:true},
  PL2:{skin:0x986a50,cloth:0x364655,hair:0x1c1713,shape:[.93,1.015,.96],uniform:true,hairStyle:'part'},
  Coronel:{skin:0xb08b6b,cloth:0x3d4448,hair:0x555650,shape:[1.10,1.05,1.09],uniform:true,hairStyle:'receding',headgear:true},
  Professor:{skin:0x9b6b4e,cloth:0x796758,hair:0x2e251d,shape:[.94,1.025,1.05],hairStyle:'receding',glasses:true},
  'Ana Clara':{skin:0xc09171,cloth:0x3b5660,hair:0x342219,shape:[.85,.93,.91],student:true,hairStyle:'tied'},
  Layan:{skin:0xb38265,cloth:0x4c6678,hair:0x211c18,shape:[.90,.95,.96],student:true,hairStyle:'part'},
  Caio:{skin:0xba886a,cloth:0x385865,hair:0x382b20,shape:[1.11,1.01,1.105],student:true,hairStyle:'fringe',glasses:true},
  Enzo:{skin:0xc68a6b,cloth:0x66756f,hair:0x3e2a20,shape:[.93,1.075,.98],student:true,hairStyle:'long'},
  'Kauã':{skin:0x70412e,cloth:0x58475b,hair:0x181517,shape:[.96,.995,.99],hairStyle:'curl'},
  Davi:{skin:0xba7e5d,cloth:0x65704e,hair:0x3d2b1e,shape:[1.02,.93,1.1],student:true,hairStyle:'crop'},
};
const faceProfiles={
  PL1:{temple:1.060,jaw:1.115,nose:1.048,cheek:.006,brow:.003,iris:'#675046',beard:.34},
  PL2:{temple:.974,jaw:.929,nose:.935,cheek:.001,brow:.001,iris:'#655345',beard:.08},
  Coronel:{temple:1.042,jaw:1.080,nose:1.113,cheek:.004,brow:.006,iris:'#6b625b',beard:.49,aged:.41},
  Professor:{temple:.978,jaw:1.038,nose:1.093,cheek:.002,brow:.004,iris:'#60463b',beard:.29,aged:.24},
  'Ana Clara':{temple:1.000,jaw:.860,nose:.882,cheek:.003,brow:-.001,iris:'#74604a',beard:0},
  Layan:{temple:.965,jaw:.943,nose:1.062,cheek:.002,brow:.000,iris:'#784d36',beard:0},
  Caio:{temple:1.071,jaw:1.082,nose:.980,cheek:.005,brow:.003,iris:'#654b3d',beard:.04},
  Enzo:{temple:.952,jaw:.915,nose:1.123,cheek:.001,brow:.002,iris:'#7a6853',beard:.02},
  'Kauã':{temple:1.024,jaw:1.038,nose:1.013,cheek:.004,brow:.003,iris:'#573e34',beard:.12},
  Davi:{temple:1.104,jaw:.971,nose:.914,cheek:.004,brow:.000,iris:'#6a4940',beard:0},
};
const sphere=new T.SphereGeometry(1,20,13);
const edgeBox=new RoundedBoxGeometry(1,1,1,2,.08);
const disc=new T.CylinderGeometry(1,1,1,14);
const geo=source=>{
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(source.vertices,3));mesh.setIndex(source.triangles);
  mesh.computeVertexNormals();return mesh;
};
const baseHead=geo(anatomy.head),baseHand=geo(anatomy.hand);
const ghostGlow=0x26aaa1;
function joint(parent,x=0,y=0,z=0){
  const group=new T.Group();group.position.set(x,y,z);parent.add(group);return group;
}
function object(parent,geometry,mat,x,y,z,w=1,h=1,d=1){
  const part=new T.Mesh(geometry,mat);
  part.position.set(x,y,z);part.scale.set(w,h,d);parent.add(part);
  part.castShadow=!mat.transparent;part.receiveShadow=!mat.transparent;
  return part;
}
const oval=(p,m,x,y,z,w,h,d)=>object(p,sphere,m,x,y,z,w,h,d);
const box=(p,m,x,y,z,w,h,d)=>object(p,edgeBox,m,x,y,z,w,h,d);
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.73,...opts});
function setupFabric(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');ctx.fillStyle='#898989';ctx.fillRect(0,0,128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const val=116+(x+y)%3*12+((x*19+y*11)%17);
    ctx.fillStyle='rgb('+val+','+val+','+val+')';ctx.fillRect(x,y,1,1);
  }
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);return tex;
}
let fabric;
function fabricOf(color){
  fabric??=setupFabric();
  return new T.MeshPhysicalMaterial({color,roughness:.82,bumpMap:fabric,bumpScale:.00033,sheen:.63,sheenColor:new T.Color(color).multiplyScalar(.45),sheenRoughness:.84});
}
function garment(rows,waves=1,segments=28){
  const pos=[],uv=[],idx=[];
  // Interpolate cross sections, adding folds where sleeves and fabric gather.
  const panels=[];
  rows.forEach((row,j)=>{
    if(j){
      const prev=rows[j-1],tight=Math.abs(row[0]-prev[0])<.065;
      const fold=1+(tight?.027:.008)*waves*Math.sin(j*11);
      panels.push([(row[0]+prev[0])/2,(row[1]+prev[1])*.5*fold,(row[2]+prev[2])*.5*fold,
        ((row[3]||0)+(prev[3]||0))/2,((row[4]||0)+(prev[4]||0))/2]);
    }
    panels.push(row);
  });
  rows=panels;
  rows.forEach(([y,x,z,cx=0,cz=0],j)=>{
    for(let i=0;i<=segments;i++){
      const a=i*Math.PI*2/segments;
      const wrinkle=1+waves*(.019*Math.sin(a*7+j*.41)+.011*Math.sin(a*13-j*.36)+.009*Math.cos(j*2.9+a*3.0));
      pos.push(cx+Math.cos(a)*x*wrinkle,y,cz+Math.sin(a)*z*wrinkle);uv.push(i/segments,j/(rows.length-1));
    }
  });
  const n=segments+1;
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
    const k=j*n+i;idx.push(k,k+1,k+n,k+1,k+n+1,k+n);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(idx);geometry.computeVertexNormals();return geometry;
}
function strip(parent,material,points,w=.003){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return object(parent,new T.TubeGeometry(curve,Math.max(6,points.length*3),w,5,false),material,0,0,0);
}
const gaussian=(x,w)=>Math.exp(-((x/w)**2));
let skinPores;
function poreMap(){
  if(skinPores)return skinPores;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#8d8d8d';ctx.fillRect(0,0,256,256);
  let seed=3389;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<3550;i++){
    const val=105+Math.floor(next()*54);
    ctx.fillStyle='rgb('+val+','+val+','+val+')';
    ctx.fillRect(next()*256,next()*256,.34+next()*1.13,.47+next()*.70);
  }
  skinPores=new T.CanvasTexture(canvas);skinPores.wrapS=skinPores.wrapT=T.RepeatWrapping;
  skinPores.repeat.set(2.75,1.65);return skinPores;
}
function faceGeometry(color,role){
  const geometry=baseHead.clone(),pos=geometry.attributes.position,colors=[],jaw=[],blink=[],uv=[];
  const skin=new T.Color(color).multiplyScalar(.82),lip=new T.Color(0x954f4a),warm=new T.Color(0xb57361),crease=new T.Color(0x65443a);
  const profile=faceProfiles[role];
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const front=T.MathUtils.smoothstep(z,.034,.102);
    const jawMask=gaussian(y-.059,.053)*T.MathUtils.smoothstep(Math.abs(x),.022,.072);
    const temple=gaussian(y-.183,.060)*T.MathUtils.smoothstep(Math.abs(x),.040,.077);
    x*=1+(profile.jaw-1)*jawMask+(profile.temple-1)*temple;
    const nose=gaussian(x,.018)*gaussian(y-.117,.036)*front;
    const cheek=front*gaussian(y-.113,.028)*gaussian(Math.abs(x)-.056,.024);
    const brow=front*gaussian(y-.168,.014)*gaussian(Math.abs(x)-.043,.032);
    z+=nose*(profile.nose-1)*.104+cheek*profile.cheek+brow*profile.brow;
    if(role==='Layan'){y+=.0032*nose;z+=.003*nose;}
    pos.setXYZ(i,x,y,z);
    const mouth=gaussian(y-.059,.0068)*gaussian(x,.026)*front;
    const eye=gaussian(y-.141,.018)*gaussian(Math.abs(x)-.043,.020)*front;
    const beard=gaussian(y-.036,.034)*front*profile.beard*T.MathUtils.smoothstep(Math.abs(x),.006,.041);
    const ears=gaussian(y-.128,.052)*T.MathUtils.smoothstep(Math.abs(x),.071,.095)*.20;
    const lines=(profile.aged||0)*front*(gaussian(y-.176,.019)*.05+Math.max(0,Math.sin(y*995+x*19))*.028);
    const tone=skin.clone().lerp(warm,cheek*.12+ears).lerp(lip,mouth*.59).lerp(crease,eye*.37+beard+lines);
    const stipple=.48+.52*Math.sin(x*1901+Math.sin(y*1162))*Math.sin(y*2223+z*192);
    const lipLine=gaussian(y-.057,.0026)*gaussian(x,.028);
    const temples=gaussian(y-.155,.082)*T.MathUtils.smoothstep(Math.abs(x),.055,.087);
    const nostrils=gaussian(y-.087,.004)*gaussian(Math.abs(x)-.011,.006);
    tone.multiplyScalar(1-front*(.13*temples+.36*lipLine+.38*nostrils+.66*beard*stipple+.19*eye));
    const variation=1+.006*Math.sin(i*14.777)+.019*Math.sin(x*431+y*41-z*114);
    colors.push(tone.r*variation,tone.g*variation,tone.b*variation);
    uv.push(.5+Math.atan2(x,z)/6.2831853,T.MathUtils.clamp((y+.012)/.285,0,1));
    const bite=front*gaussian(y-.055,.033)*gaussian(x,.046);
    jaw.push(0,-.011*bite*T.MathUtils.smoothstep(.064-y,0,.024),.0043*bite);
    const lid=front*gaussian(Math.abs(x)-.039,.023)*gaussian(y-.149,.008);
    blink.push(0,-.0088*lid,0);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.morphAttributes.position=[new T.Float32BufferAttribute(jaw,3),new T.Float32BufferAttribute(blink,3)];
  geometry.morphTargetsRelative=true;geometry.computeVertexNormals();
  return geometry;
}
export function createActor(name,ghost=false,firstPerson=false){
  const info=roster[name];
  const outer=new T.Group(),body=joint(outer);
  body.scale.x=.96;
  const tall=info.shape[1];
  outer.scale.set(info.shape[0],tall,info.shape[2]);
  const spectral=(color)=>mat(color,{emissive:ghostGlow,emissiveIntensity:.42,transparent:true,opacity:.77,depthWrite:false});
  const skin=ghost?spectral(0x91d9cc):new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.68,bumpMap:poreMap(),bumpScale:.00013,clearcoat:.035,clearcoatRoughness:.46,side:T.DoubleSide});
  const handMaterial=ghost?spectral(0x86c5bd):mat(info.skin,{roughness:.63,side:T.DoubleSide});
  const uniform=ghost?spectral(0x376762):fabricOf(info.cloth);
  const cuffs=ghost?spectral(0x214c49):fabricOf(new T.Color(info.cloth).multiplyScalar(.64));
  const pants=ghost?spectral(0x32605d):fabricOf(info.uniform?0x252c34:info.student?0x313b42:0x494644);
  const belt=mat(0x1e2222,{roughness:.44});
  const metal=mat(info.uniform?0x9d8250:0x545c5b,{roughness:.37,metalness:.77});
  const shoe=mat(0x263034,{roughness:.58});
  const sole=mat(info.uniform?0x222528:0x696a62,{roughness:.89});
  const stitches=mat(0x737677);
  const hair=ghost?spectral(0x294542):mat(info.hair,{roughness:.64,side:T.DoubleSide});
  const neck=object(body,garment([[1.544,.055,.057,0,-.010],[1.514,.061,.062,0,-.007],
    [1.484,.060,.065],[1.453,.083,.073]],.08),handMaterial,0,0,0);
  neck.visible=!firstPerson;
  const skull=joint(body,0,1.507,.004);skull.visible=!firstPerson;
  const face=object(skull,faceGeometry(info.skin,name),skin,0,0,0);
  face.updateMorphTargets();
  fitHair(skull,face.geometry,hair,info.hairStyle,info.headgear);
  const depth=skinDepth(face.geometry),eyes=[];
  const eyebrow=mat(new T.Color(info.hair).multiplyScalar(.78));
  for(const s of [-1,1]){
    eyes.push(fitEye(skull,s,depth,faceProfiles[name].iris));
    const brow=[[.020,.1575],[.031,.162],[.043,.1628],[.054,.1597],[.061,.1558]];
    strip(skull,eyebrow,brow.map(([x,y])=>[s*x,y,depth(s*x,y)+.0008]),.00143);
    strip(skull,eyebrow,brow.slice(0,4).map(([x,y])=>[s*x,y-.0017,depth(s*x,y-.0017)+.001]),.00085);
    if(info.glasses){
      const eyeglass=new T.TorusGeometry(.022,.002,6,22);
      object(skull,eyeglass,metal,s*.039,.143,.105,1.05,.63,1);
      strip(skull,metal,[[s*.063,.149,.105],[s*.080,.150,.061],[s*.087,.14,.015]],.00145);
    }
  }
  if(info.glasses)box(skull,metal,0,.148,.104,.035,.005,.004);
  if(info.headgear)serviceCap(skull,cuffs,belt,insignia('POLÍCIA'));
  object(body,garment([
    [1.488,.068,.069],[1.473,.114,.083],[1.445,.173,.103,0,-.008],[1.414,.205,.118,0,-.009],[1.335,.203,.132],
    [1.266,.197,.134],[1.18,.183,.121],[1.126,.174,.112],[1.047,.158,.106],[.947,.167,.110],[.908,.169,.113]
  ],1.16),uniform,0,0,0);
  object(body,garment([[1.497,.069,.074],[1.470,.081,.086],[1.428,.101,.095],[1.415,.112,.103]],.5),cuffs,0,0,0);
  object(body,garment([[.945,.162,.109],[.924,.174,.113],[.882,.179,.111],[.842,.171,.105]],.97),pants,0,0,0);
  for(const s of [-1,1]){
    strip(body,cuffs,[[s*.071,1.476,.063],[s*.103,1.421,.095],[s*.129,1.382,.102]],.0046);
    strip(body,cuffs,[[s*.171,1.34,.086],[s*.171,1.17,.067],[s*.147,.935,.056]],.00235);
  }
  if(info.uniform){
    for(let k=0;k<5;k++){
      const z=[.124,.142,.139,.128,.118][k];
      oval(body,metal,.003,1.393-.093*k,z+.003,.0044,.0044,.0025);
    }
    strip(body,cuffs,[[0,1.423,.111],[.003,1.265,.142],[.003,1.09,.108],[0,.92,.110]],.0052);
    for(const s of [-1,1]){
      const pocket=joint(body,s*.096,1.249,.109);pocket.rotation.y=s*.34;
      box(pocket,uniform,0,0,0,.098,.092,.012);
      strip(pocket,cuffs,[[-.044,.019,.007],[-.043,-.039,.007],[0,-.044,.007],[.043,-.039,.007],[.044,.019,.007]],.0013);
      strip(pocket,uniform,[[-.046,.034,.014],[0,.026,.014],[.046,.034,.014]],.0011);
      box(pocket,cuffs,0,.039,.009,.104,.026,.009);
      oval(pocket,metal,0,.037,.015,.004,.004,.002);
      box(body,belt,s*.151,.919,.063,.043,.068,.076);
      const collar=box(body,cuffs,s*.048,1.448,.077,.059,.067,.012);
      collar.rotation.z=-s*.51;collar.rotation.y=s*.32;
    }
    const label=object(body,new T.PlaneGeometry(.105,.033),insignia(name==='Coronel'?'CORONEL':name==='PL1'?'INSPETOR':'AGENTE'),-.096,1.321,.121);
    label.rotation.y=-.33;
    const badge=object(body,new T.PlaneGeometry(.083,.031),insignia('POLÍCIA'),.095,1.323,.122);
    badge.rotation.y=.32;
    const mic=box(body,belt,-.132,1.389,.103,.039,.049,.019);mic.rotation.y=-.35;
    for(let i=0;i<4;i++)box(mic,stitches,0,.22-i*.13,.52,.66,.030,.05);
    strip(body,belt,[[-.132,1.367,.109],[-.144,1.31,.105],[-.172,1.17,.063],[-.152,.969,.067]],.0022);
    for(const s of [-1,1]){
      const strap=box(body,cuffs,s*.157,1.436,.014,.076,.016,.126);
      strap.rotation.z=-s*.24;
      box(body,metal,s*.151,1.444,.059,.026,.013,.018);
    }
    object(body,garment([[.944,.172,.117],[.933,.174,.117],[.898,.176,.118]],.32),belt,0,0,0);
    box(body,metal,0,.915,.128,.057,.039,.018);
  }else if(info.student){
    const patch=ghost?spectral(0x5c8882):mat(0xd0c2a2);
    const crest=object(body,new T.PlaneGeometry(.064,.034),insignia('CADI'),.092,1.328,.126);
    crest.rotation.y=.31;
    strip(body,patch,[[.061,1.310,.132],[.095,1.297,.122],[.122,1.310,.110]],.0022);
    strip(body,cuffs,[[-.075,1.431,.086],[0,1.396,.120],[.079,1.431,.086]],.0042);
  }
  if(name==='Professor'){
    for(const side of [-1,1]){
      strip(body,cuffs,[[side*.074,1.475,.073],[side*.105,1.433,.102],[side*.034,1.392,.132]],.0056);
    }
    strip(body,cuffs,[[0,1.442,.105],[0,1.293,.140],[0,1.096,.113],[0,.934,.113]],.0045);
    for(let i=0;i<5;i++)oval(body,metal,0,1.393-i*.101,.142-Math.max(0,i-1)*.006,.005,.005,.003);
  }
  if(name==='Layan'){
    const seam=ghost?spectral(0x4a7370):fabricOf(0x7d8b8d);
    for(const side of [-1,1]){
      strip(body,seam,[[side*.132,1.451,.073],[side*.166,1.412,.105],[side*.184,1.344,.127]],.0062);
    }
  }
  const limbs=[];
  for(const s of [-1,1]){
    const arm=joint(body,s*.194,1.402,-.008);
    if(info.uniform){
      const insign=object(arm,new T.PlaneGeometry(.084,.035),insignia('CADI'),s*.075,-.073,0);
      insign.rotation.y=s*Math.PI/2;
    }
    const elbow=joint(arm,s*.018,-.265,.008);
    const wrist=joint(elbow,s*.009,-.226,.003);
    object(arm,garment([[.072,.006,.009,-s*.018],[.065,.028,.039,-s*.015],[.048,.053,.061,-s*.009],
      [.024,.072,.073],[.001,.077,.074],[-.074,.072,.068],
      [-.138,.070,.063],[-.203,.064,.056],[-.258,.057,.054],[-.277,.054,.053]],1.35),uniform,0,0,0);
    object(elbow,garment([[.026,.058,.057],[0,.055,.054],[-.063,.055,.051],[-.117,.048,.045],
      [-.169,.040,.040],[-.215,.035,.035],[-.229,.032,.033]],1.3),uniform,0,0,0);
    object(elbow,garment([[-.210,.037,.037],[-.226,.037,.037],[-.247,.032,.030]],.57),cuffs,0,0,0);
    const hand=object(wrist,baseHand,handMaterial,0,.008,0,s*.85,.64,.74);
    hand.rotation.y=s*.19;
    arm.rotation.z=s*.109;
    const upper=joint(outer,s*.096,.874,0),knee=joint(upper,0,-.402,0),foot=joint(knee,0,-.378,.017);
    object(upper,garment([[.04,.085,.082],[.013,.095,.086],[-.067,.091,.087],[-.17,.085,.081],
      [-.253,.071,.069],[-.351,.063,.064],[-.394,.057,.058],[-.413,.054,.059]],1.25),pants,0,0,0);
    object(knee,garment([[.021,.055,.058],[.005,.057,.062],[-.064,.057,.061],[-.137,.056,.059],
      [-.218,.052,.054],[-.29,.044,.047],[-.358,.039,.043],[-.38,.041,.044]],1.32),pants,0,0,0);
    box(foot,sole,0,-.067,.058,.117,.035,.228);
    oval(foot,shoe,0,-.034,.05,.058,.048,.113);
    oval(foot,shoe,0,-.023,-.012,.051,.064,.079);
    for(let i=0;i<3;i++)box(foot,stitches,0,.010-i*.004,.071+i*.013,.057,.007,.005);
    limbs.push({s,arm,elbow,wrist,upper,knee,foot});
  }
  if(ghost){
    const light=new T.PointLight(0x5ce1cc,21,5.3,2);light.position.y=1.44;outer.add(light);
  }
  outer.userData.actor={body,face,skull,eyes,limbs,ghost,phase:[...name].reduce((h,c)=>(h*31+c.charCodeAt(0))%997,0)*.056};
  return outer;
}
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
function gait(limb,cycle,pace,lean){
  const duty=pace==='run'?.49:.65;
  const stride=pace==='run'?.79:.64;
  const swing=cycle>=duty;
  const u=swing?(cycle-duty)/(1-duty):cycle/duty;
  const y=swing?(.101+.115*Number(pace==='run'))*Math.sin(Math.PI*u):.008+.042*u;
  const z=swing?T.MathUtils.lerp(-stride*.53,stride*.52,ramp(0,1,u)):T.MathUtils.lerp(stride*.52,-stride*.53,u);
  const dy=-.776+y-lean;
  const a=.402,b=.378,dist=Math.min(Math.hypot(dy,z),a+b-.0001);
  const direction=Math.atan2(-z,-dy);
  const knee=Math.PI-Math.acos(T.MathUtils.clamp((a*a+b*b-dist*dist)/(2*a*b),-1,1));
  const hip=direction-Math.acos(T.MathUtils.clamp((a*a+dist*dist-b*b)/(2*a*dist),-1,1));
  limb.upper.rotation.x=hip;limb.knee.rotation.x=knee;
  limb.foot.rotation.x=-hip-knee+(swing?.13*Math.sin(u*Math.PI):u*.13-.06);
}
export function animateActor(actor,t,{speaking=false,run=false,moving=false,focus=null,distort=false,bodyLower=0,bodyStep=null,sideStep=0,air=0,strideWeight=1}={}){
  const state=actor.userData.actor;
  const {body,skull,face,eyes,limbs,ghost,phase}=state;
  const step=bodyStep??t*(run?1.74:1.14);
  const stride=(run||moving)&&strideWeight>.001;
  const breath=Math.sin(t*(speaking?3.7:2.4)+phase);
  const lift=run?-.042+Math.sin(step*Math.PI*4)*.016:moving?-.030+Math.sin(step*Math.PI*4)*.010:0;
  body.position.y=lift*strideWeight+.005*breath-bodyLower+(ghost?.035*Math.sin(t*2.1+phase):0);
  body.position.x=stride?.017*Math.cos(step*Math.PI*2)*strideWeight:.006*Math.sin(t*.53+phase);
  body.rotation.x=(run?.100*strideWeight:.006*breath)-bodyLower*.24;
  body.rotation.y=run?.045*Math.sin(step*Math.PI*2):.029*Math.sin(t*1.5+phase);
  body.rotation.z=run?.024*Math.sin(step*Math.PI*2):.009*breath;
  skull.rotation.y=T.MathUtils.clamp(focus??0,-.46,.46)*.45+.039*Math.sin(t*1.31+phase);
  skull.rotation.x=run?-.063*strideWeight:.026*Math.sin(t*2.41+phase)+(speaking?.027*Math.sin(t*3.24):0);
  skull.rotation.z=.012*Math.sin(t*1.23+phase);
  const phrase=.42+Math.sin((t+phase*.12)*3.25)*.24+Math.cos(t*6.7)*.17;
  const speech=.12+.54*Math.max(0,Math.sin(t*10.1+Math.sin(t*2.6)))*phrase;
  face.morphTargetInfluences[0]=speaking?speech:.052;
  const blink=(t+phase*.77)%3.76;
  const blinkV=blink<.15?Math.sin(blink*21):0;
  face.morphTargetInfluences[1]=Math.max(0,blinkV);
  for(const eye of eyes)eye.morphTargetInfluences[0]=Math.max(0,blinkV);
  for(const l of limbs){
    const s=l.s,cycle=T.MathUtils.euclideanModulo(step+(s===1?.5:0),1);
    l.upper.rotation.z=sideStep*.19*Math.cos(2*Math.PI*cycle)*strideWeight;
    const gesture=s===1&&speaking?Math.max(0,Math.sin(t*2.1+phase*.62))*.55*phrase:0;
    l.arm.rotation.z=s*(run?.13:.103)+(speaking?s*.074*gesture:0);
    l.arm.rotation.x=stride?strideWeight*(Math.cos(cycle*Math.PI*2)*(run?.55:.28)-.065):-.043-(.025*breath+.38*gesture)-bodyLower*.20;
    l.elbow.rotation.x=run?-.20+strideWeight*(-.65+Math.sin(cycle*Math.PI*2)*.18):-.20-(.027*breath+.95*gesture)-bodyLower*.63;
    l.wrist.rotation.z=.07*s+(.17*gesture);
    l.upper.position.y=.874-bodyLower+lift*strideWeight;
    if(stride&&bodyLower<.20){
      gait(l,cycle,run?'run':'walk',lift*strideWeight-bodyLower);
      l.upper.rotation.x=T.MathUtils.lerp(.018*breath,l.upper.rotation.x,strideWeight);
      l.knee.rotation.x=T.MathUtils.lerp(.034,l.knee.rotation.x,strideWeight);
      l.foot.rotation.x=T.MathUtils.lerp(-.034,l.foot.rotation.x,strideWeight);
    }
    else if(bodyLower>.001){
      const half=Math.acos(T.MathUtils.clamp((.78-bodyLower)/.78,.30,1.0));
      l.upper.rotation.x=-half+(stride?Math.sin(cycle*Math.PI*2)*.09:0);
      l.knee.rotation.x=2*half;l.foot.rotation.x=-l.upper.rotation.x-l.knee.rotation.x;
    }else{l.upper.rotation.x=.022*breath;l.knee.rotation.x=.035;l.foot.rotation.x=-l.upper.rotation.x-l.knee.rotation.x;}
    if(air>.08){
      l.upper.rotation.x-=air*(s===1?.30:.53);l.knee.rotation.x+=air*.64;
      l.foot.rotation.x=-l.upper.rotation.x-l.knee.rotation.x;
    }
  }
  if(distort){skull.scale.set(1+.064*Math.sin(t*12),1+.10*Math.cos(t*9),1+.038*Math.sin(t*7));}
  else skull.scale.setScalar(1);

}

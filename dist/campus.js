import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CELL,W,H,pitchDimensions} from './layout.js';
import {surface} from './graphics.js';

const block=new T.BoxGeometry(1,1,1),rounded=new RoundedBoxGeometry(1,1,1,2,.10);
const round=new T.CylinderGeometry(.5,.5,1,18);
const trunkShape=new T.CylinderGeometry(.22,.48,1,7);
const crownShape=new T.IcosahedronGeometry(1,1);
const c=(x,z)=>[x*CELL,z*CELL];
const matte=(color,p={})=>new T.MeshStandardMaterial({color,roughness:.85,...p});
const paint=(color,roughness=.32)=>new T.MeshPhysicalMaterial({color,roughness,metalness:.31,clearcoat:.84,clearcoatRoughness:.24});
function shape(parent,mat,x,y,z,w,h,d,geo=rounded){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);
  o.receiveShadow=!mat.transparent;o.castShadow=!mat.transparent;parent.add(o);return o;
}
function attach(group,material,start,end,width){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),middle=a.clone().lerp(b,.5);
  const item=shape(group,material,middle.x,middle.y,middle.z,width,a.distanceTo(b),width,round);
  item.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return item;
}
function rngFrom(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
}
const forestRng=rngFrom(74391);

export function buildSky(scene){
  const map=new T.TextureLoader().load('./assets/campus/night.webp');
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const geo=new T.SphereGeometry(180,48,30);
  const material=new T.ShaderMaterial({
    uniforms:{sky:{value:map},rotation:{value:.12}},
    side:T.BackSide,depthWrite:false,depthTest:false,toneMapped:false,
    vertexShader:`varying vec3 skyDirection;void main(){
      skyDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D sky;uniform float rotation;varying vec3 skyDirection;
      void main(){
        vec3 d=normalize(skyDirection);
        float u=fract(atan(d.x,-d.z)/6.2831853+.59+rotation);
        float v=clamp(.22+asin(d.y)*.67,.021,.965);
        vec3 tone=texture2D(sky,vec2(u,v)).rgb;
        tone*=mix(.59,1.1,smoothstep(-.13,.27,d.y));
        gl_FragColor=vec4(tone,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky=new T.Mesh(geo,material);sky.renderOrder=-100;sky.frustumCulled=false;
  scene.add(sky);
  return view=>{sky.position.copy(view.position);};
}
function setTransform(helper,transform,pos,scale,yaw,tilt=0){
  helper.position.fromArray(pos);helper.scale.fromArray(scale);helper.rotation.set(tilt,yaw,0);helper.updateMatrix();
  return transform.copy(helper.matrix);
}
export function buildLandscape(scene){
  const exterior=new T.Group();exterior.name='Campus exterior e mata';scene.add(exterior);
  const bark=matte(0x252520),foliage=matte(0x172923),asphalt=surface(matte(0x556164),'asphalt',{bump:.55,rough:.78});
  const grass=surface(matte(0x303c32),'concrete',{bump:.81});const curb=surface(matte(0x79817c),'concrete',{bump:1.0});
  const street=matte(0x7d7a61,{roughness:.81}),steel=matte(0x3d4850,{metalness:.48,roughness:.48});
  const [cx]=c((W-1)/2,0);
  // Leave an opening underneath both playgrounds so the landscape never cuts across a sunken pond.
  const left=cx-(W*CELL+78)/2,right=cx+(W*CELL+78)/2;
  const strip=(a,b,c,d)=>{if(b>a&&d>c)shape(exterior,grass,(a+b)/2,-.265,(c+d)/2,b-a,.41,d-c,block);};
  const parkWest=33.5*CELL,parkEast=48.5*CELL,advWest=77.5*CELL,advEast=110.5*CELL;
  strip(left,right,-57.5,2.5*CELL);strip(left,right,19.5*CELL,157.5);
  strip(left,parkWest,2.5*CELL,19.5*CELL);strip(parkEast,advWest,2.5*CELL,19.5*CELL);
  strip(advEast,right,2.5*CELL,19.5*CELL);strip(parkWest,parkEast,10.5*CELL,19.5*CELL);
  shape(exterior,asphalt,25.5*CELL,-.09,44.77*CELL,111,.15,17.2,block);
  shape(exterior,curb,25.5*CELL,-.064,40.91*CELL,108,.19,4.1,block);
  shape(exterior,asphalt,25.5*CELL,-.045,48.85*CELL,14.6,.14,14.3,block);
  for(const x of [5,9.5,14,18.5,33,37.5,42,46.5])for(let k=0;k<3;k++){
    shape(exterior,street,(x+k*.86)*CELL,.008,44.55*CELL,.052,.014,4.7,block);
  }
  const trees=[];
  for(let i=0;i<240;i++){
    const side=i%4,angle=forestRng()*Math.PI*2;
    let x,z;
    if(side===0){x=(forestRng()*(W+9)-5)*CELL;z=-4.9-forestRng()*23;}
    if(side===1){x=(W+forestRng()*9)*CELL;z=(forestRng()*52-5)*CELL;}
    if(side===2){x=-3.8-forestRng()*22;z=(forestRng()*50-5)*CELL;}
    if(side===3){x=(forestRng()*(W+9)-5)*CELL;z=(H+8+forestRng()*9)*CELL;}
    trees.push([x,z,3.7+forestRng()*8.3,.68+forestRng()*.90,angle,forestRng()]);
  }
  const trunks=new T.InstancedMesh(trunkShape,bark,trees.length),crowns=new T.InstancedMesh(crownShape,foliage,trees.length*3);
  const m=new T.Matrix4(),helper=new T.Object3D();
  trees.forEach(([x,z,h,mass,a,v],i)=>{
    trunks.setMatrixAt(i,setTransform(helper,m,[x,h*.39,z],[mass*.51,h*.83,mass*.51],a,v*.11-.05));
    for(let j=0;j<3;j++){
      const sway=(j-1)*mass*1.04;
      crowns.setMatrixAt(i*3+j,setTransform(helper,m,[x+Math.cos(a)*sway,h*(.71+j*.13),z+Math.sin(a)*sway],
        [mass*(1.66-j*.19),h*(.225-j*.026),mass*(1.52-j*.17)],a+j*.75,.15));
      const color=new T.Color().setHSL(.28+v*.13,.24,.29+v*.23);
      crowns.setColorAt(i*3+j,color);
    }
  });
  exterior.add(trunks,crowns);
  for(const x of [9,17,33,42]){
    const lx=x*CELL,lz=43*CELL;
    shape(exterior,steel,lx,2.30,lz,.105,4.63,.105,round);
    attach(exterior,steel,[lx,4.55,lz],[lx,4.80,lz+1.02],.092);
    shape(exterior,steel,lx,4.77,lz+1.08,.33,.136,.48);
    shape(exterior,new T.MeshBasicMaterial({color:0xcdb282}),lx,4.69,lz+1.08,.265,.027,.379);
  }
  return exterior;
}

const frame=surface(matte(0x637376,{metalness:.59}),'rust',{metal:.65,bump:.48});
const seal=matte(0x202625);
const paneGeometry=new T.PlaneGeometry(.811,.475),crackGeometry=new T.PlaneGeometry(.802,.472);
const glazing=new T.MeshPhysicalMaterial({color:0x809ba7,roughness:.15,metalness:.25,clearcoat:1,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
let crackMaterial;
function cracks(){
  if(crackMaterial)return crackMaterial;
  const cv=document.createElement('canvas');cv.width=cv.height=384;
  const ctx=cv.getContext('2d');const rand=rngFrom(6618);
  for(let k=0;k<13;k++){
    let x=132,y=232,angle=k*.484;
    ctx.beginPath();ctx.moveTo(x,y);
    for(let i=0;i<9;i++){
      x+=Math.cos(angle)*(7+rand()*15);y+=Math.sin(angle)*(7+rand()*15);angle+=(rand()-.5)*.8;ctx.lineTo(x,y);
      if(i%3===1){ctx.lineTo(x+11*Math.cos(angle+1.2),y+11*Math.sin(angle+1.2));ctx.lineTo(x,y);}
    }
    ctx.lineWidth=k%5===0?1.7:.77;ctx.strokeStyle='rgba(194,218,221,.64)';ctx.stroke();
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  crackMaterial=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.72});
  return crackMaterial;
}
function windowAssembly(parent,x,z,yaw,seed){
  const g=new T.Group();g.position.set(x,1.98,z);g.rotation.y=yaw;g.scale.x=CELL/2.15;parent.add(g);
  for(const border of [-.827,.827]){
    shape(g,seal,border,0,0,.103,1.092,.162);shape(g,frame,border,0,.071,.063,1.096,.114);
  }
  for(const y of [-.516,.516]){
    shape(g,seal,0,y,0,1.728,.112,.158);shape(g,frame,0,y,.08,1.743,.063,.115);
  }
  shape(g,frame,0,0,.069,.047,1.06,.086);
  shape(g,frame,0,.04,.073,1.71,.034,.087);
  shape(g,seal,0,-.57,.181,1.87,.079,.400);
  shape(g,frame,0,-.55,.222,1.91,.032,.431);
  for(const xx of [-.423,.420]){
    for(const yy of [-.236,.278]){
      if(seed%5===0&&xx>0&&yy<0)continue;
      const pane=new T.Mesh(paneGeometry,glazing);
      pane.position.set(xx,yy,.02);g.add(pane);
      if((seed+(yy<0?3:0)+(xx>0?2:0))%4===0){
        const crack=new T.Mesh(crackGeometry,cracks());
        crack.position.set(xx,yy,.024);g.add(crack);
      }
    }
  }
  shape(g,frame,.392,-.04,.105,.093,.025,.044);
}

// Window frames are fixed. Batch the opaque pieces locally so frustum culling remains effective.
export function installWindows(school,windows){
  const windowGroup=new T.Group();
  for(const entry of windows)windowAssembly(windowGroup,...entry);
  windowGroup.updateMatrixWorld(true);
  const groups=new Map();
  windowGroup.traverse(piece=>{
    if(!piece.isMesh||piece.material.transparent)return;
    const x=Math.floor(piece.matrixWorld.elements[12]/18),z=Math.floor(piece.matrixWorld.elements[14]/18);
    const key=[x,z,piece.geometry.uuid,piece.material.uuid].join(':');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(piece);
  });
  for(const pieces of groups.values()){
    const first=pieces[0],batch=new T.InstancedMesh(first.geometry,first.material,pieces.length);
    pieces.forEach((piece,i)=>{batch.setMatrixAt(i,piece.matrixWorld);piece.removeFromParent();});
    batch.castShadow=batch.receiveShadow=true;school.add(batch);
  }
  school.add(windowGroup);
}

export function dressOpenAreas(school,obstacles){
  const turf=surface(matte(0x384a32),'concrete',{bump:.88});
  const rubber=surface(matte(0x654d40),'asphalt',{bump:.70});
  const wood=surface(matte(0x664f34),'wood',{bump:.81});
  const metal=surface(matte(0x4d645e),'rust',{metal:.64,bump:.71});
  const yellow=matte(0x8b7838),blue=matte(0x354a62),stone=surface(matte(0x737765),'concrete',{bump:.88});
  const barrier=(x,z,w,d,y)=>{
    obstacles.push({x,z,w:w*.5,d:d*.5,height:y});
  };
  const bench=(x,z)=>{
    for(const zz of [-.19,0,.19])shape(school,wood,x,.48,z+zz,2.105,.087,.171);
    for(const y of [.77,.95])shape(school,wood,x,y,z-.27,2.10,.138,.069);
    for(const off of [-.77,.77]){
      shape(school,metal,x+off,.249,z,.086,.505,.48);
      attach(school,metal,[x+off,.25,z-.29],[x+off,1.01,z-.29],.066);
    }
    barrier(x,z,2.15,.57,1.03);
  };
  for(const [x,z,w,d] of [[19,16,4.6,1.25],[24.4,16,4.2,1.27],[30.3,16,4.2,1.30],[25.5,19.61,7.6,1.55]]){
    const [xx,zz]=c(x,z);
    shape(school,stone,xx,.19,zz,w,.39,d);
    shape(school,turf,xx,.405,zz,w-.25,.065,d-.263);
    barrier(xx,zz,w,d,.45);
    for(let j=0;j<7;j++)shape(school,turf,xx+(j-3)*w/8,.53+(j%3)*.14,zz,.70,.48+(j%3)*.21,.91,crownShape);
  }
  for(const [x,z] of [[18.78,16.66],[29.86,16.66],[27,19.04],[39,8.7],[45.5,8.7]])bench(...c(x,z));
  // Four tiers face the courtyard, split by access stairs and handrails.
  const [centerX,endZ]=c(25.1,20.72);
  const grout=surface(matte(0x7e7771),'concrete',{bump:.89});
  const rowDepth=.77,section=10.65;
  for(const shift of [-6.25,6.25]){
    const x=centerX+shift;
    for(let tier=0;tier<4;tier++){
      const h=.35*(tier+1),z=endZ+rowDepth*(tier-1.9);
      shape(school,stone,x,h*.5,z,section,h,rowDepth+.026,block);
      shape(school,grout,x,h+.022,z,section+.021,.049,rowDepth+.018);
      shape(school,wood,x,h+.071,z+.18,section-.16,.079,.34);
      barrier(x,z,section,rowDepth,h);
    }
    for(const xRail of [x-section*.5+.043,x+section*.5-.043]){
      attach(school,metal,[xRail,.42,endZ-1.94],[xRail,2.02,endZ+1.65],.051);
      for(let i=0;i<4;i++){
        const z=endZ+rowDepth*(i-1.9);
        attach(school,metal,[xRail,.35*(i+1),z],[xRail,1.13+.35*i,z],.048);
      }
    }
  }
  for(let i=0;i<8;i++){
    const h=.175*(i+1),z=endZ-1.70+i*.383;
    shape(school,stone,centerX,h*.5,z,1.665,h,.401,block);
    shape(school,grout,centerX,h+.022,z,1.71,.043,.402);
    barrier(centerX,z,1.665,.401,h);
  }
  const [px,pz]=c(41.7,6.67);
  shape(school,rubber,px,.028,pz,15.6,.054,7.98,block);
  for(const x of [-3.67,3.67]){
    for(const dz of [-1.12,1.12])attach(school,metal,[px+x,.07,pz+dz],[px+x,.07+3.37,pz],.116);
  }
  attach(school,yellow,[px-3.87,3.40,pz],[px+3.87,3.40,pz],.108);
  for(const x of [-2.23,0,2.23]){
    for(const s of [-.245,.245])attach(school,metal,[px+x+s,.62,pz],[px+x+s,3.38,pz],.028);
    shape(school,wood,px+x,.60,pz,.604,.087,.305);
  }
  const [sx,sz]=c(37.0,6.0);
  for(const dx of [-.68,.68])for(const dz of [-.68,.68])shape(school,metal,sx+dx,.835,sz+dz,.12,1.67,.12);
  shape(school,wood,sx,1.55,sz,1.53,.136,1.49);
  const slide=shape(school,blue,sx,.866,sz+1.93,.64,.087,2.55);
  slide.rotation.x=-.59;
  for(const dx of [-.342,.342]){
    const edge=shape(school,yellow,sx+dx,.92,sz+1.93,.043,.128,2.58);edge.rotation.x=-.59;
    attach(school,metal,[sx+dx,.09,sz-1.59],[sx+dx,1.60,sz-.65],.045);
  }
  for(let r=0;r<6;r++)shape(school,metal,sx,.24+r*.245,sz-1.48+r*.146,.69,.047,.049,round).rotation.z=Math.PI/2;
  barrier(sx,sz,1.68,1.54,1.6);
}

export function markCourt(school){
  const [x,z]=c(...pitchDimensions.center),a=pitchDimensions.length/2,b=pitchDimensions.width/2,y=.017;
  const line=new T.MeshBasicMaterial({color:0xb6bbab}),metal=matte(0x968d77,{roughness:.57,metalness:.42}),blue=matte(0x354754,{roughness:.64});
  const net=new T.LineBasicMaterial({color:0x656f66,opacity:.69,transparent:true,depthWrite:false});
  for(const dz of [-b,b])shape(school,line,x,y,z+dz,a*2,.018,.068,block);
  for(const dx of [-a,0,a])shape(school,line,x+dx,y,z,.068,.018,b*2,block);
  const ring=new T.Mesh(new T.RingGeometry(2.945,3.015,64),line);ring.rotation.x=-Math.PI/2;ring.position.set(x,y+.008,z);school.add(ring);
  for(const s of [-1,1]){
    const gx=x+s*a,back=gx+s*.88,seg=[];
    for(const dz of [-1.5,1.5]){
      attach(school,metal,[gx,0,z+dz],[gx,2,z+dz],.082);
      attach(school,blue,[back,0,z+dz],[gx,2,z+dz],.035);
    }
    attach(school,metal,[gx,2,z-1.5],[gx,2,z+1.5],.085);
    for(let j=0;j<=12;j++){
      const zz=z-1.5+j*.25;
      seg.push(gx,1.98,zz,back,.06,zz);
    }
    for(let j=1;j<=7;j++){
      const u=j/8,xx=T.MathUtils.lerp(gx,back,u),yy=T.MathUtils.lerp(1.98,.06,u);
      seg.push(xx,yy,z-1.5,xx,yy,z+1.5);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(seg,3));school.add(new T.LineSegments(geometry,net));
    const arc=new T.Mesh(new T.RingGeometry(4.97,5.04,40,1,s<0?-Math.PI/2:Math.PI/2,Math.PI),line);
    arc.rotation.x=-Math.PI/2;arc.position.set(gx,y+.008,z);school.add(arc);
  }
  for(const zz of [3.0,5.0,7.0,9.0]){
    const z=zz*CELL;
    attach(school,blue,[16.6*CELL,7.53,z],[31.40*CELL,7.53,z],.164);
    attach(school,blue,[16.6*CELL,7.43,z],[31.40*CELL,7.43,z],.078);
  }
}

function skin(rows,material,parent,dome=false){
  const vertices=[],indices=[],uv=[],bands=24;
  for(let j=0;j<rows.length;j++){
    const [z,w,y0,y1]=rows[j];
    for(let i=0;i<=bands;i++){
      const a=(dome?0:-Math.PI)*.5+i*Math.PI*(dome?1:2)/bands;
      const arch=Math.max(0,.343-Math.min(Math.abs(z+1.38),Math.abs(z-1.35))**2*.89);
      const x=w*Math.cos(a),y=dome?y0+(y1-y0)*Math.sin(a):y0+(y1-y0)*(.5+.5*Math.sin(a))+(Math.sin(a)<-.30?arch*Math.max(0,(Math.abs(x)-.40)/.55):0);
      vertices.push(x,y,z);uv.push(i/bands,j/(rows.length-1));
    }
  }
  const stride=bands+1;
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<bands;i++){
    const v=j*stride+i;indices.push(v,v+stride,v+1,v+1,v+stride,v+stride+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function stripe(parent,mat,x,z0,z1,y,width){
  const pole=shape(parent,mat,x,y,(z0+z1)/2,width,.039,Math.abs(z1-z0));
  return pole;
}
export function buildArrival(exterior){
  const car=new T.Group();car.visible=false;exterior.add(car);
  const body=paint(0x91999a,.34);body.side=T.DoubleSide;
  const darkPaint=paint(0x23303a,.33);darkPaint.side=T.DoubleSide;
  const lamination=matte(0x13252d,{roughness:.21,metalness:.63,side:T.DoubleSide});
  const trim=matte(0x25282a,{metalness:.62,roughness:.36});
  const rubber=matte(0x222425,{roughness:.88});
  const alloy=matte(0x818988,{metalness:.81,roughness:.25});
  const decal=matte(0x2d4154,{roughness:.46});
  const lamp=new T.MeshStandardMaterial({color:0xe3d9c0,emissive:0xffdfad,emissiveIntensity:2.0,roughness:.24});
  const rear=new T.MeshStandardMaterial({color:0x7b2219,emissive:0xff391e,emissiveIntensity:1.0,roughness:.30});
  const chassis=[[-2.35,.66,.45,.65],[-2.28,.83,.365,.80],[-1.98,.93,.34,.94],[-1.68,.947,.32,.959],[-1.35,.968,.37,.953],[-1.05,.947,.34,.946],[-.58,.94,.32,.939],[0,.94,.32,.936],[.58,.94,.32,.936],[1.01,.945,.34,.929],[1.35,.976,.36,.906],[1.67,.95,.34,.866],[1.97,.89,.34,.805],[2.24,.83,.39,.752],[2.34,.70,.47,.69]];
  skin(chassis,body,car);
  skin([[-1.45,.78,.90,.92],[-1.0,.759,.923,1.31],[-.64,.728,.935,1.47],[-.21,.737,.94,1.52],[.31,.734,.945,1.50],[.65,.713,.95,1.42],[1.07,.789,.922,.99]],lamination,car,true);
  skin([[-.93,.69,1.39,1.4],[-.58,.718,1.455,1.478],[-.18,.729,1.489,1.518],[.25,.728,1.483,1.516],[.58,.69,1.412,1.439]],darkPaint,car,true);
  for(const side of [-1,1]){
    stripe(car,decal,side*.939,-1.97,1.95,.715,.024).scale.y*=2.48;
    stripe(car,trim,side*.954,-1.04,1.10,.431,.049);
    for(const z of [-.80,.18,.89])attach(car,body,[side*.776,.945,z+.10],[side*.636,1.367,z-.07],.071);
    for(const z of [-.87,.19]){
      shape(car,trim,side*.944,.783,z,.023,.026,.145);
      shape(car,alloy,side*.955,.789,z+.019,.017,.013,.113);
    }
    shape(car,body,side*.966,1.02,.88,.207,.15,.252);
    shape(car,lamination,side*1.034,1.022,.768,.149,.101,.018);
    shape(car,lamp,side*.657,.675,2.229,.399,.161,.123);
    shape(car,rear,side*.687,.695,-2.218,.352,.174,.102);
    shape(car,alloy,side*.654,.486,2.302,.398,.055,.043);
  }
  shape(car,trim,0,.635,2.31,.941,.25,.113);
  for(let i=0;i<5;i++)shape(car,alloy,0,.555+i*.035,2.366,.872,.011,.017);
  shape(car,body,0,.64,-2.336,1.38,.426,.077);
  shape(car,trim,0,.41,-2.372,1.61,.159,.102);
  for(const side of [-1,1]){
    const wiper=shape(car,trim,side*.32,1.026,1.0,.47,.015,.028,block);
    wiper.rotation.z=side*.09;
    const reflector=shape(car,alloy,side*.71,.67,2.30,.24,.055,.027);
    reflector.rotation.y=side*.18;
    for(let i=0;i<4;i++)shape(car,trim,side*.69+(i-1.5)*.052,.70,-2.282,.012,.084,.01,block);
  }
  const cv=document.createElement('canvas');cv.width=512;cv.height=128;
  const label=cv.getContext('2d');label.fillStyle='#283c4c';label.fillRect(0,14,512,100);
  label.fillStyle='#d5d3be';label.font='700 69px sans-serif';label.textAlign='center';
  label.fillText('POLÍCIA 04',256,88);
  const livery=new T.CanvasTexture(cv);livery.colorSpace=T.SRGBColorSpace;
  const lettering=new T.MeshStandardMaterial({map:livery,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.56});
  for(const side of [-1,1]){
    const o=new T.Mesh(new T.PlaneGeometry(1.28,.224),lettering);
    o.position.set(side*.951,.738,.05);o.rotation.y=side*Math.PI/2;car.add(o);
  }
  shape(car,alloy,0,.634,-2.338,.405,.102,.044);
  shape(car,trim,0,1.548,-.205,1.08,.101,.242);
  shape(car,new T.MeshStandardMaterial({color:0x725f56,emissive:0x6d4a32,emissiveIntensity:.19}),0,1.589,-.205,1.03,.063,.198);
  attach(car,trim,[.52,1.521,-.48],[.53,1.881,-.69],.012);
  const wheels=[];
  for(const x of [-.891,.891])for(const z of [-1.38,1.35]){
    const steering=new T.Group(),spin=new T.Group();steering.position.set(x,.325,z);steering.add(spin);car.add(steering);
    shape(spin,rubber,0,0,0,.662,.218,.662,round).rotation.z=Math.PI/2;
    shape(spin,alloy,Math.sign(x)*.119,0,0,.453,.057,.453,round).rotation.z=Math.PI/2;
    shape(spin,trim,Math.sign(x)*.152,0,0,.365,.014,.365,round).rotation.z=Math.PI/2;
    for(let i=0;i<8;i++){
      const a=i*2*Math.PI/8,m=shape(spin,alloy,Math.sign(x)*.158,Math.cos(a)*.119,Math.sin(a)*.119,.023,.149,.047);
      m.rotation.x=a;
    }
    for(let i=0;i<28;i++){
      const a=i*2*Math.PI/28,m=shape(spin,rubber,0,Math.cos(a)*.327,Math.sin(a)*.327,.199,.014,.026);
      m.rotation.x=a;
    }
    shape(spin,alloy,Math.sign(x)*.165,0,0,.112,.039,.112,round).rotation.z=Math.PI/2;
    wheels.push({steering,spin,front:z>0});
  }
  const headlights=new T.SpotLight(0xffe0ab,91,24,.30,.73,2);
  headlights.position.set(0,.66,2.36);headlights.target.position.set(0,.16,15);
  car.add(headlights,headlights.target);
  const path=new T.CatmullRomCurve3([
    new T.Vector3(39.8*CELL,.015,45.3*CELL),
    new T.Vector3(34.0*CELL,.015,45.32*CELL),
    new T.Vector3(29.2*CELL,.015,45.16*CELL),
    new T.Vector3(26.2*CELL,.015,43.9*CELL),
    new T.Vector3(25.1*CELL,.015,42.50*CELL),
  ]);
  const length=path.getLength();
  const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  const at=(t)=>{
    const u=T.MathUtils.clamp(t/8.1,0,1);
    // The car is already moving at the cut, then settles as it brakes near the curb.
    const s=1-(1-u)**1.68;
    const location=path.getPointAt(s),direction=path.getTangentAt(s);
    const behind=path.getTangentAt(Math.max(0,s-.012));
    const next=path.getTangentAt(Math.min(1,s+.012));
    const heading=Math.atan2(direction.x,direction.z);
    const arc=Math.atan2(next.x*behind.z-next.z*behind.x,next.dot(behind));
    const wheelAngle=Math.atan(2.73*arc/(length*(Math.min(1,s+.012)-Math.max(0,s-.012))));
    car.position.copy(location);
    car.rotation.set(-.022*smooth(.66,.91,u)*(1-smooth(.92,1,u)),heading,
      T.MathUtils.clamp(wheelAngle*.045,-.055,.055));
    rear.emissiveIntensity=1.0+2.17*smooth(.60,.91,u);
    wheels.forEach(({steering,spin,front})=>{
      steering.rotation.y=front?T.MathUtils.clamp(wheelAngle,-.42,.42):0;
      spin.rotation.x=s*length/.331;
    });
    return location;
  };
  return {car,at};
}

export function decorateEntrance(host){
  const pale=surface(matte(0xa4aaa0),'plaster',{bump:.85});
  const deep=surface(matte(0x3b5852),'concrete',{bump:.81});
  const steel=surface(matte(0x546162),'rust',{metal:.54,bump:.62});
  const center=25.5*CELL,front=39.53*CELL;
  // Fixed masonry shares a draw per finish. UVs use meters so long beams retain the plaster grain.
  const parts=new Map();
  function slab(material,x,y,z,w,h,d,pitch=0){
    if(!parts.has(material))parts.set(material,[]);
    const piece=new T.Object3D();piece.position.set(center+x,y,front+z);
    piece.scale.set(w,h,d);piece.rotation.x=pitch;piece.updateMatrix();parts.get(material).push(piece.matrix);
  }
  const brick=surface(matte(0x855941),'spall',{bump:.68});
  const dark=matte(0x263638,{roughness:.87});
  for(const side of [-1,1]){
    for(const offset of [8.4,22.6,36.8,51]){
      const x=side*offset;
      slab(pale,x,3.91,.53,13.98,.41,2.24);
      slab(steel,x,4.16,1.54,14.08,.12,.22);
      slab(pale,x+side*6.55,1.90,1.32,.37,3.81,.45);
      slab(deep,x+side*6.55,.36,1.32,.42,.72,.50);
      slab(steel,x+side*6.15,1.98,.08,.108,3.97,.13);
      for(let l=0;l<3;l++)slab(brick,x,2.91+l*.26,1.20,12.3,.11,.38,-.28);
    }
    const screen=side*11.75;
    for(let i=0;i<=12;i++)slab(brick,screen+(i-6)*.45,1.66,3.15,.11,3.02,.33);
    for(let row=0;row<=7;row++)slab(brick,screen, .15+row*.43,3.15,5.51,.099,.33);
    slab(pale,screen,.12,3.15,5.85,.24,.61);
    for(const dz of [.43,3.91]){
      slab(pale,side*6.83,2.71,dz,.76,5.42,.83);
      slab(deep,side*6.83,.35,dz,.83,.7,.90);
    }
    // Barrel gutters and expansion joints give the long canopy depth in silhouette.
    slab(steel,side*7.19,2.72,3.95,.14,5.46,.15);
    for(let j=0;j<4;j++)slab(dark,side*(15+j*13),4.05,1.69,.039,.15,.026);
  }
  slab(pale,0,5.38,1.92,15.9,.39,5.50);
  slab(deep,0,5.75,4.49,15.96,1.03,.29);
  slab(steel,0,6.30,4.48,16.12,.12,.44);
  for(const x of [-5.9,-3.9,-1.9,.1,2.1,4.1,6.1])slab(steel,x,5.12,1.95,.11,.17,5.05);
  for(let j=0;j<4;j++)slab(pale,0,.025+j*.023,2.8-j*.42,12-j*.17,.05+j*.046,.89);
  const glow=new T.MeshBasicMaterial({color:0xaeb5a0});
  slab(steel,0,5.12,2.5,1.36,.13,.33);slab(glow,0,5.04,2.5,1.21,.033,.21);
  for(const [material,matrices] of parts){
    const solids=matrices.map(matrix=>{
      const geometry=block.clone().applyMatrix4(matrix);
      const {position,normal,uv}=geometry.attributes;
      for(let i=0;i<uv.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        const side=Math.abs(normal.getX(i))>.65,flat=Math.abs(normal.getY(i))>.65;
        uv.setXY(i,(side?z:x)*.71,(flat?z:y)*.71);
      }
      return geometry;
    });
    const mesh=new T.Mesh(mergeGeometries(solids),material);
    mesh.castShadow=mesh.receiveShadow=true;host.add(mesh);
    for(const solid of solids)solid.dispose();
  }
  const lit=new T.SpotLight(0xe4d5b3,32,12,.74,.85,1.7);
  lit.position.set(center,4.98,front+2.5);lit.target.position.set(center,0,front+3.2);
  lit.castShadow=true;lit.shadow.mapSize.set(256,256);lit.shadow.normalBias=.018;host.add(lit,lit.target);
  lit.userData.diffuser=glow;return [center,front,lit];
}

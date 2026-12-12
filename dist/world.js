import {repairCostume} from './costume.js';
import {age} from './patina.js';
import {slab,reliefAt,courtFinish,lawnFinish,tuft,tuftMat} from './ground.js';
import {workstations,floorTraces,fieldTorch} from './campus-props.js';
import * as T from 'three';
import {tr} from './locale.js';
import {nearbySurface} from './torch-meter.js';
import {cornerEyes} from './corner-eyes.js';
import {finishModels} from './model-surfaces.js';
import {buildCourtStands} from './court-stands.js';
import {reliefCell} from './terrain.js';
import {indoorCircuit,voltage} from './circuits.js';
import {placeStoredBags} from './stored-bags.js';
import {schoolNotebook,schoolKey,pupilNotebook} from './evidence-models.js';
import {journals} from './journals.js';
import {studentSet} from './student-furniture.js';
import {handheldCamcorder} from './handheld.js';
import {buildParkGround} from './park-ground.js';
import {caioClips,watch} from './caio-motion.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {reliefPanel} from './relief.js';
import {hasWindow,erodedFloor,eastGrounds,boardX} from './layout.js';
import {surface,installGraphics} from './graphics.js';
import {dressSchool} from './school-detail.js';
import {createActor,animateActor} from './actors.js';
import {enrichCutscenes} from './cutscene-sets.js';
import {buildSky,buildLandscape,buildArrival,decorateEntrance,installWindows,dressOpenAreas,markCourt} from './campus.js';
import {CELL, CEILING, W, H, grid, caioScale, lineClear, clues, lockers, doors, symbol, security, zones, roomLayouts, roomTypes, roomEntrances, openAir, edgeWall, pitchDimensions, exitCell, CHAIR_HEIGHT, classroomDesks} from './case.js';

const shade=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.89,...extra});
const palette={
  wall:shade(0x6a7268),wallWarm:shade(0x686e61),trim:shade(0x384e48),edge:shade(0x293a34),
  ceiling:shade(0x393d39),tile:shade(0x525957,{roughness:.47,metalness:.1}),
  classroom:shade(0x55544b,{roughness:.63}),court:shade(0x415849,{roughness:.54}),
  office:shade(0x586058),canteen:shade(0x5a5348),dirt:shade(0x252e2a),desk:shade(0xd0bfa7),
  steel:shade(0x3b4444,{metalness:.48,roughness:.46}),lock:shade(0x465755,{metalness:.28,roughness:.64}),
  structure:shade(0x685749),
  white:shade(0x9ba394),black:shade(0x202624),yellow:shade(0xb89754),rust:shade(0x58362a),
  exit:new T.MeshBasicMaterial({color:0x93c296}),
  emissive:new T.MeshBasicMaterial({color:0xa69161}),
};
const cube=new T.BoxGeometry(1,1,1);
function damagedPlaster(){
  const shape=new T.Shape();
  shape.moveTo(-1.086,-1.075);shape.lineTo(1.086,-1.075);shape.lineTo(1.086,1.075);shape.lineTo(-1.086,1.075);shape.closePath();
  const hole=new T.Path();
  const outline=[[-.65,-.33],[-.53,-.54],[-.30,-.56],[-.10,-.47],[.10,-.61],[.41,-.44],[.44,-.29],[.60,-.19],[.59,.07],[.48,.13],[.32,.39],[.03,.43],[-.17,.54],[-.38,.37],[-.39,.24],[-.60,.18],[-.64,-.04],[-.52,-.14]];
  const edge=outline.flatMap(([x,y],i)=>{
    const [nx,ny]=outline[(i+1)%outline.length];
    return Array.from({length:6},(_,j)=>{
      const t=j/6,n=i*6+j;
      return [T.MathUtils.lerp(x,nx,t)+.018*Math.sin(n*37),T.MathUtils.lerp(y,ny,t)+.026*Math.cos(n*29)];
    });
  });
  hole.moveTo(...edge[0]);for(const pair of edge.slice(1))hole.lineTo(...pair);hole.closePath();
  shape.holes.push(hole);
  return new T.ExtrudeGeometry(shape,{depth:.076,bevelEnabled:true,bevelThickness:.013,bevelSize:.017,bevelSegments:1,curveSegments:1});
}
const brokenPlaster=damagedPlaster();
const sphere=new T.SphereGeometry(1,14,9);
const p=(x,z,y=0)=>new T.Vector3(x*CELL,y,z*CELL);
function make(parent,geo,material,x,y,z,sx,sy,sz,ry=0){
  const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;parent.add(o);o.receiveShadow=!material.transparent;o.castShadow=!material.transparent&&sy>.12&&sx>.075;return o;
}
function box(parent,material,x,y,z,sx,sy,sz,ry=0){return make(parent,cube,material,x,y,z,sx,sy,sz,ry);}
function orb(parent,material,x,y,z,sx,sy,sz){return make(parent,sphere,material,x,y,z,sx,sy,sz);}
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function placard(text,{fg='#e1dabc',bg='#182521',size=50,width=512,lines}={}){
  const c=canvas(width,lines?220:104),ctx=c.getContext('2d');
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const paint=()=>{
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#879a81';ctx.lineWidth=4;ctx.strokeRect(8,8,c.width-16,c.height-16);
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+(lines?'px monospace':'px Georgia,serif');
  (lines||[text]).forEach((s,i,a)=>ctx.fillText(tr(s),c.width/2,(i+1)*c.height/(a.length+1),c.width-30));
    if(!lines)age(ctx,text.length*27);
    tex.needsUpdate=true;
  };
  paint();document.addEventListener('cma-language',paint);
  return new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.23,side:T.DoubleSide,roughness:.86});
}
function sign(parent,words,pos,sx=1.31,sy=.28,angle=0,style={}){
  const plane=make(parent,new T.PlaneGeometry(1,1),placard(words,style),pos.x,pos.y,pos.z,sx,sy,1,angle);
  return plane;
}
surface(palette.wall,'moss-plaster',{bump:1.26,rough:.94});
palette.wall.color.setHex(0xadb7ad);
surface(palette.wallWarm,'exposed-brick',{bump:1.12,rough:.98});
palette.wallWarm.color.setHex(0xbdb8a8);
for(const name of ['ceiling','trim','edge'])surface(palette[name],'concrete',{bump:.62,rough:.99});
for(const [name,tone] of Object.entries({tile:0xafbbb7,classroom:0xc8b99e,office:0xaba499,canteen:0xa3b3aa})){
  palette[name].color.setHex(tone);
  surface(palette[name],'flagstone',{wet:true,bump:1.09,rough:.96});
}
const exposedFace=palette.wallWarm.clone();
exposedFace.onBeforeCompile=s=>{
  s.uniforms.intact={value:palette.wall.map};
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D intact;')
  .replace('#include <map_fragment>',`#include <map_fragment>
    vec3 plaster=texture2D(intact,vMapUv).rgb;
    float edge=min(vMapUv.x,1.-vMapUv.x);
    float chip=smoothstep(.085,.26,edge+.48*plaster.r-.38*diffuseColor.r);
    diffuseColor.rgb=mix(plaster*vec3(.49,.48,.41),diffuseColor.rgb,chip);
  `);
};
surface(palette.structure,'spall',{bump:1.25,rough:.99});
surface(palette.desk,'veneer',{bump:.48,rough:.86});
for(const name of ['steel','lock','rust'])surface(palette[name],'rust',{metal:.56,bump:.84,rough:.94});

export function buildWorld(container,quality='cinema',progress){
  const assembly=assemble(container,quality);
  if(!progress){let part=assembly.next();while(!part.done)part=assembly.next();return part.value;}
  return (async()=>{
    let part=assembly.next();
    while(!part.done){
      progress(part.value);
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      part=assembly.next();
    }
    return part.value;
  })();
}

function* assemble(container,quality){
  const scene=new T.Scene();
  scene.background=new T.Color(0x090f12);
  scene.fog=new T.FogExp2(0x1c2c37,.017);
  const renderer=new T.WebGLRenderer({antialias:quality!=='low',alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;
  container.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(69,innerWidth/innerHeight,.045,253);
  const securityCam=new T.PerspectiveCamera(73,innerWidth/innerHeight,.05,253);
  addEventListener('resize',()=>{
    for(const c of [camera,securityCam]){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();}
    effects.resize();
  });
  scene.add(new T.HemisphereLight(0xb1c1ce,0x576155,.32));
  const fill=new T.DirectionalLight(0x9db5c9,.13);fill.position.set(1,8,3);scene.add(fill);
  const flashlight=new T.SpotLight(0xe5e6d7,51,25,.40,.88,1.44);flashlight.name='Lanterna do policial';
  scene.add(flashlight,flashlight.target,camera);
  const {root:torch,emitter:lensMesh,pose:poseTorch}=fieldTorch(camera,palette);
  const poseCamcorder=handheldCamcorder(camera);
  const lightOrigin=new T.Vector3();
  const spectralEyes=cornerEyes(scene);
  const school=new T.Group();
  scene.add(school);
  const entries=new Map(),fixtures=[],wallDamage=[];
  const batch=(mat,pos,size,rotation=0,geo=cube)=>{
    const span=geo===cube||geo===tuft||geo.userData.pavement?29:12;
    const id=[mat.uuid,geo.id,Math.floor(pos[0]/span),Math.floor(pos[2]/span)].join(':');
    if(!entries.has(id))entries.set(id,{mat,geo,records:[]});
    entries.get(id).records.push([pos,size,rotation]);
  };
  const obstacles=[],windows=[],parkCells=[];
  const entryCircuit=indoorCircuit(25,37);
  const concreteYard=surface(shade(0x9d9e94),'pavers',{bump:1.05,rough:.96,wet:true});
  const courtFloor=courtFinish();
  const wetCourt=courtFloor.onBeforeCompile;
  courtFloor.onBeforeCompile=shader=>{
    wetCourt(shader);
    // Diffuse bounce beneath each powered roof fixture, fixed to the markings on the court.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 court=vGround.xz-vec2(${(23*CELL).toFixed(2)},${(6*CELL).toFixed(2)});
      float pools=0.0;
      for(int i=-1;i<=1;i++){
        vec2 delta=court-vec2(float(i)*${(5*CELL).toFixed(3)},0.0);
        pools+=exp(-dot(delta,delta)*0.014);
      }
      outgoingLight+=(diffuseColor.rgb*vec3(1.0,1.11,1.14)+vec3(0.011,0.015,0.018))*(0.40+1.48*pools);
      #include <opaque_fragment>`);
  };
  courtFloor.customProgramCacheKey=()=> 'fnac-court-bounce';
  const courtCeiling=palette.ceiling.clone(),courtUpper=palette.wallWarm.clone();
  for(const material of [courtCeiling,courtUpper]){
    material.emissive.setHex(0x56646a);material.emissiveIntensity=.44;material.emissiveMap=material.map;
  }
  const meadow=lawnFinish();
  const ground={bosque:meadow,aventura:meadow,pomar:meadow,secretary:palette.office,office:palette.office,canteen:palette.canteen,court:courtFloor,park:meadow,patio:concreteYard};
  const low=quality==='low';
  const tiles=slab('floor',low?8:16,.012),pitch=slab('gym',low?6:12,.011);
  const lawn=slab('lawn',low?4:8,.034),pavers=slab('paving',low?6:12,.016);
  const grassBlades=[],tilePatches=new Map();
  const stuccoPanel=reliefPanel(false,quality==='low'),masonryPanel=reliefPanel(true,quality==='low');
  const soil=surface(shade(0x917a5a),'footpath',{bump:.94,rough:1});
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    if(x===0&&z%6===0)yield 5+35*z/H;
    const zone=grid[z][x];if(!zone)continue;
    const xx=x*CELL,zz=z*CELL,open=openAir.has(zone),court=zone==='court';
    const roof=court?pitchDimensions.height:CEILING;
    const floorMaterial=ground[zone]||(roomTypes[zone]==='class'?palette.classroom:palette.tile);
    if(erodedFloor.has(x+','+z)){
      const size=CELL/4,variation=(x+z)%3;
      batch(soil,[xx,-.17,zz],[CELL,.13,CELL]);
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const px=xx+(i-1.5)*size,pz=zz+(j-1.5)*size;
        const missing=j===1&&i>=variation&&i<=variation+1||j===2&&i===variation;
        if(!missing){
          batch(palette.structure,[px,-.08,pz],[size-.008,.14,size-.008]);
          if(!tilePatches.has(floorMaterial))tilePatches.set(floorMaterial,{xyz:[],uv:[]});
          const patch=tilePatches.get(floorMaterial),half=size*.5-.004;
          for(const [sx,sz] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){
            const tx=px+sx*half,tz=pz+sz*half;
            patch.xyz.push(tx,0,tz);patch.uv.push(.5+(tx-xx)/CELL,.5-(tz-zz)/CELL);
          }
          continue;
        }
        for(let k=0;k<14;k++){
          const a=(k*2.399+i+z)*2,b=(k*13+j*7)%17/17;
          const gx=px+Math.cos(a)*size*.37*b,gz=pz+Math.sin(a)*size*.39;
          const height=.07+.014*(k%7);
          grassBlades.push(gx-.015,-.107,gz,gx+.014,-.107,gz+.008,gx+Math.cos(a)*.043,height-.093,gz+.03);
        }
        batch(palette.structure,[px+.24,-.064,pz-.15],[.19,.049,.115],.48);
        batch(palette.wallWarm,[px-.21,-.055,pz+.19],[.135,.057,.094],-.34);
      }
    }else if((zone==='park'||zone==='aventura')&&reliefCell(x,z)){
      parkCells.push([x,z]);
    }else{
      const geo=court?pitch:floorMaterial===meadow?lawn:floorMaterial===concreteYard?pavers:tiles;
      batch(floorMaterial,[xx,0,zz],[CELL,1,CELL],0,geo);
      if(geo===lawn){
        const seed=x*57+z*173;
        for(let i=0;i<(zone==='park'?13:2);i++){
          const a=seed+i*113.45;
          const h=.06+.142*Math.sin(43*a)**2;
          batch(tuftMat,[xx+Math.sin(a)*1.37,-.014,zz+Math.cos(a*7)*1.4],[h*1.42,h,h*1.42],a,tuft);
        }
      }
    }
    if(!open)batch(court?courtCeiling:palette.ceiling,[xx,roof,zz],[CELL+.03,.15,CELL+.03]);
    const axis=zone==='hall'&&(z===12||z===24||z===28||z===33);
    const aligned=zone==='hall'&&(x===14||x===35||x===25);
    const circuit=indoorCircuit(x,z),powered=!!circuit||(court&&z===6&&[18,23,28].includes(x));
    const chosen=powered||!open&&(court?[18,23,28].includes(x)&&[3,6,9].includes(z):
      (aligned&&z%3===1)||(axis&&x%4===1)||((x*19+z*13)%32===0&&zone!=='hall'));
    if(chosen){
      const seed=x*19+z*13,active=powered;
      const warm=circuit?circuit.color===0xffcd91:seed%6===0||zone==='secretary';
      fixtures.push({at:p(x,z+(circuit&&axis?.32:0),court?5.57:CEILING-.197),active,axis:circuit&&axis?false:axis,warm,fault:!!circuit?.cycle,seed,circuit,zone,
        color:court?0xe4ede7:circuit?.color??(warm?0xffb479:0xa4dafa),power:court?108:circuit?.power??0,
        hang:court?2.79:0,span:court?1.58:1});
    }
    for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const adjacent=grid[z+dz]?.[x+dx];
      const cx=xx+dx*CELL*.5,cz=zz+dz*CELL*.5;
      const dims=(h,t)=>[dx?t:CELL+.07,h,dz?t:CELL+.07];
      if(!edgeWall(x,z,dx,dz)){
        if(court&&adjacent&&adjacent!=='court')batch(palette.wall,[cx,(CEILING+roof)*.5,cz],dims(roof-CEILING,.18));
        continue;
      }
      if(adjacent&&(dx<0||dz<0))continue;
      const frontage=z===39&&dz===1;
      const exitOpening=frontage&&x===25;
      if(exitOpening){batch(palette.wall,[cx,(2.65+CEILING)*.5,cz],dims(CEILING-2.65,.21));continue;}
      if(open&&!adjacent){
        const h=zone==='park'?.37:1.02;
        batch(palette.trim,[cx,h/2,cz],dims(h,.22));
        batch(palette.edge,[cx,h-.025,cz],dims(.1,.32));
        if(zone==='park'){
          for(let i=0;i<8;i++){
            const offset=(i-3.5)*CELL/8;
            batch(palette.steel,[cx+dz*offset,.78,cz+dx*offset],[.033,.88,.033]);
          }
          batch(palette.steel,[cx,1.24,cz],dims(.078,.079));
        }
        continue;
      }
      const seed=(x*37+z*59+dx*151+dz*83+411)%79;
      if(hasWindow(x,z,dx,dz,seed)){
        batch(palette.wall,[cx,(2.537+CEILING)*.5,cz],dims(CEILING-2.537,.19));
        batch(palette.wallWarm,[cx,1.21,cz],dims(.36,.19));
        for(const offset of [-CELL*.457,CELL*.457]){
          const ax=dx?cx:cx+offset,az=dz?cz:cz+offset;
          batch(palette.wall,[ax,1.97,az],dx?[.19,1.22,CELL*.108]:[CELL*.108,1.22,.19]);
        }
        windows.push([cx-dx*.012,cz-dz*.012,Math.atan2(-dx,-dz),seed]);
      }else if(seed%15===0&&zone!=='layans'&&!open){
        batch(palette.structure,[cx+dx*.062,(1.04+CEILING)*.5,cz+dz*.062],dims(CEILING-1.04,.19));
        wallDamage.push([cx-dx*.062,2.12,cz-dz*.062,Math.atan2(-dx,-dz)]);
        batch(palette.wallWarm,[cx,(3.18+CEILING)*.5,cz],dims(CEILING-3.18,.25));
      }else{
        const exposed=seed%7===0||seed%11===0;
        batch(exposed?exposedFace:palette.wall,[cx,(1.04+CEILING)*.5,cz],
          [CELL+.026,CEILING-1.04,.14],Math.atan2(-dx,-dz),exposed?masonryPanel:stuccoPanel);
      }
      if(court)batch(courtUpper,[cx,(CEILING+roof)*.5,cz],dims(roof-CEILING,.18));
      batch(palette.trim,[cx,.51,cz],dims(1.02,.145));
      batch(palette.edge,[cx,1.032,cz],dims(.055,.19));
      batch(palette.black,[cx,.078,cz],dims(.14,.19));
    }
  }
  for(const [material,patch] of tilePatches){
    const surface=new T.BufferGeometry();surface.setAttribute('position',new T.Float32BufferAttribute(patch.xyz,3));
    surface.setAttribute('uv',new T.Float32BufferAttribute(patch.uv,2));surface.computeVertexNormals();
    const tiles=new T.Mesh(surface,material);tiles.receiveShadow=true;school.add(tiles);
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute(grassBlades,3));blades.computeVertexNormals();
  const weeds=new T.Mesh(blades,shade(0x526040,{side:T.DoubleSide}));weeds.name='Ervas entre os ladrilhos';weeds.receiveShadow=true;school.add(weeds);
  yield 40;
  installWindows(school,windows);
  dressOpenAreas(school,obstacles);
  markCourt(school);
  const standPalette={...palette};
  // Low diffuse bounce from the three court lamps on north-facing concrete risers.
  for(const [key,color,power] of [['wallWarm',0x8e9692,.67],['wall',0x9e9b87,.73],['desk',0xa99164,.49],['steel',0x82918e,.28],['yellow',0xa38f5b,.55],['white',0xa3aca4,.58]]){
    const local=palette[key].clone();local.emissive.setHex(color);local.emissiveIntensity=power;local.emissiveMap=local.map;standPalette[key]=local;
  }
  buildCourtStands(batch,standPalette,obstacles);
  yield 46;
  const studentPieces=studentSet(palette);
  function desk(x,z,w=1.22,d=.68,t=.87,chair=false){
    const v=p(x,z);
    obstacles.push({x:v.x,z:v.z,w:w*.50,d:d*.5,height:chair?t+.0235:t+.026});
    if(chair){
      for(const [mat,geometry] of studentPieces)batch(mat,[v.x,0,v.z],[1,1,1],0,geometry);
      obstacles.push({x:v.x,z:v.z+.69,w:.232,d:.223,height:CHAIR_HEIGHT});
      return;
    }
    batch(palette.desk,[v.x,t,v.z],[w,.052,d]);
    batch(palette.structure,[v.x,t-.031,v.z],[w-.011,.011,d-.01]);
    if(w>1.6){
      // Suspended file drawer, recessed pull and a modesty panel inside the desk footprint.
      const side=w*.5-.29,front=z===30.86?-1:1;
      batch(palette.structure,[v.x+side,t-.169,v.z],[.44,.256,d*.75]);
      batch(palette.desk,[v.x+side,t-.161,v.z+front*d*.39],[.451,.207,.028]);
      batch(palette.black,[v.x+side,t-.143,v.z+front*(d*.39+.016)],[.14,.026,.009]);
      batch(palette.steel,[v.x+side,t-.134,v.z+front*(d*.39+.025)],[.117,.014,.016]);
      batch(palette.structure,[v.x,t-.254,v.z-front*(d*.5-.08)],[w-.18,.378,.026]);
    }
    for(const ax of [-1,1])for(const az of [-1,1])
      batch(palette.steel,[v.x+ax*(w*.5-.07),t*.50,v.z+az*(d*.5-.07)],[.043,t,.043]);
  }
  const props=Object.create(null);
  for(const [key,door] of Object.entries(doors)){
    const v=p(...door.at);
    const hinge=new T.Group();hinge.position.set(v.x-.97,0,v.z);school.add(hinge);
    const leaf=box(hinge,key==='officeGate'?palette.steel:palette.lock,.97,1.365,0,1.93,2.73,.104);
    leaf.name='Folha da porta';props[key]=hinge;
    for(const height of [.29,1.42,2.51])box(hinge,palette.rust,.037,height,.058,.074,.19,.038);
    for(const face of [-1,1]){
      box(hinge,palette.steel,1.76,1.05,face*.061,.061,.18,.026);
      box(hinge,palette.yellow,1.69,1.09,face*.098,.18,.043,.05);
    }
    box(hinge,palette.steel,.97,.24,.059,1.76,.36,.021);
    for(const dx of [-1,1]){
      box(school,palette.steel,v.x+dx*.99,1.47,v.z,.14,2.93,.29);
      const jamb=(CELL-2.08)*.5;
      box(school,palette.wallWarm,v.x+dx*(1.04+jamb*.5),CEILING*.5,v.z,jamb+.031,CEILING,.26);
      obstacles.push({x:v.x+dx*(.93+(CELL/2-.93)/2),z:v.z,w:(CELL/2-.93)/2,d:.14,height:CEILING});
    }
    box(school,palette.steel,v.x,2.89,v.z,2.12,.24,.30);
  }
  const labels=new Set(['secretary','office','canteen','court','park','chapel','classroom','layans','patio','kitchen']);
  for(const [id,gates] of Object.entries(roomEntrances)){
    if(!labels.has(id)&&roomTypes[id]!=='class')continue;
    const [x,z]=gates[0];
    for(const [dx,dz] of [[0,1],[0,-1],[-1,0],[1,0]]){
      if(grid[z+dz]?.[x+dx]!=='hall')continue;
      if(roomTypes[id]==='class'&&!['classroom','layans'].includes(id)){
        // The abandoned rooms have leaves resting open along the inside edge of the doorway.
        const frame=new T.Group();frame.position.copy(p(x+dx*.5,z+dz*.5));
        frame.rotation.y=Math.atan2(dx,dz);school.add(frame);
        const jamb=.57,cheek=CELL*.5-jamb;
        for(const side of [-1,1]){
          box(frame,palette.steel,side*jamb,1.28,0,.085,2.56,.17);
          box(frame,palette.wallWarm,side*(jamb+cheek*.5),CEILING*.5,0,cheek,CEILING,.21);
          const center=frame.localToWorld(new T.Vector3(side*(jamb+cheek*.5),0,0));
          obstacles.push({x:center.x,z:center.z,w:dx?.11:cheek*.5,d:dz?.11:cheek*.5,height:CEILING});
        }
        box(frame,palette.wallWarm,0,(2.63+CEILING)/2,0,2*jamb,CEILING-2.63,.21);
        box(frame,palette.steel,0,2.58,0,2*jamb+.1,.11,.17);
        const leaf=new T.Group();leaf.position.set(-jamb,0,-.06);
        leaf.rotation.y=1.47;frame.add(leaf);
        box(leaf,palette.desk,.52,1.22,0,1.04,2.42,.056);
        for(const y of [.27,1.28,2.21])box(leaf,palette.rust,.031,y,.037,.065,.114,.019);
        box(leaf,palette.steel,.88,1.03,.054,.13,.038,.061);
        box(leaf,palette.steel,.52,.22,.034,.90,.27,.015);
        const panel=leaf.localToWorld(new T.Vector3(.52,1.22,0));
        obstacles.push({x:panel.x,z:panel.z,w:dx?.52:.083,d:dz?.52:.083,height:2.43});
      }
      const text=id==='classroom'?'SALA 2B · Nº 19':id==='layans'?'SALA 7B':zones[id].split(' · ')[0].toUpperCase();
      const at=p(x+dx*(.5+.12/CELL),z+dz*(.5+.12/CELL),2.83);
      sign(school,text,at,1.70,.25,Math.atan2(dx,dz));
      break;
    }
  }
  const exit=p(exitCell[0],39.54);
  box(school,palette.lock,exit.x,1.24,exit.z,1.98,2.48,.16);
  for(const side of [-1,1]){
    const jamb=(CELL-2.00)*.5;
    box(school,palette.wallWarm,exit.x+side*(1.0+jamb*.5),1.325,exit.z,jamb+.037,2.65,.24);
  }
  box(school,palette.steel,exit.x,1.02,exit.z-.10,1.73,.089,.065);
  sign(school,'SAÍDA',p(exitCell[0],39.42,2.58),1.19,.29,Math.PI);
  const [facadeX,facadeZ,entranceLight]=decorateEntrance(school);
  sign(school,'C A D I',new T.Vector3(facadeX,5.76,facadeZ+4.67),6.90,.90);
  for(const [text,x,z] of [['ALA OESTE   /   SALAS',13.5,34.46],['SECRETARIA   /   DIREÇÃO',26,34.46],['ALA LESTE   /   SALAS',35.5,34.46]]){
    // Hung from the ceiling above the sightline at each corridor junction.
    const beam=p(x,z,3.33);
    box(school,palette.steel,beam.x,beam.y,beam.z,3.66,.43,.067);
    sign(school,text,new T.Vector3(beam.x,beam.y,beam.z+.038),3.59,.40);
    for(const offset of [-1.42,1.42])box(school,palette.steel,beam.x+offset,(3.54+CEILING)*.5,beam.z,.022,CEILING-3.54,.022);
  }
  // Each classroom has rows oriented toward its board, with the entry aisle clear.
  for(const [zone,[x0,z0,x1,z1]] of Object.entries(roomLayouts)){
    if(roomTypes[zone]!=='class')continue;
    const board=p(boardX(zone),z0-.428,1.72);
    if(zone!=='layans')box(school,palette.lock,board.x,board.y,board.z,3.35,1.01,.088);
    box(school,palette.steel,board.x,1.20,board.z+.076,3.47,.056,.207);
    for(const [x,z] of classroomDesks(zone))desk(x,z,.92,.55,.880,true);
  }
  for(const item of [
    [20,30.14,2.65,1.03,.91],[19.60,24.48,2.24,1.02,.89],[17.43,24.51,2.10,1.01,.88],[20.55,25.71,2.15,1.08,.88],
    [26,30.86,2.24,.98,.91],[30.55,9.73,.91,.67,.69],
  ])desk(...item);
  workstations(batch,p,palette);
  floorTraces(school,p);
  const lockerFinish=surface(shade(0x79928d),'locker-enamel',{bump:.48,rough:.70,metal:.44});
  const ventMetal=lockerFinish.clone();
  ventMetal.emissive.setHex(0x20292b);ventMetal.emissiveIntensity=.56;
  const ventEdge=palette.steel.clone();
  ventEdge.emissive.setHex(0x303b3b);ventEdge.emissiveIntensity=.57;
  const hiding=lockers.map(l=>{
    const g=new T.Group();g.name='Armário de esconderijo';g.position.copy(p(...l.at));g.rotation.y=l.face;school.add(g);
    for(const side of [-1,1])box(g,palette.lock,side*.347,1.225,0,.035,2.45,.64);
    box(g,palette.lock,0,1.225,-.306,.73,2.45,.038);
    for(const height of [.041,2.24,2.4275])box(g,palette.lock,0,height,0,.73,.045,.64);
    const leaf=new T.Group();leaf.position.set(-.329,0,.322);g.add(leaf);
    const broken=[1,3,7].includes(lockers.indexOf(l));
    const rest=broken?-.38:0;leaf.rotation.y=rest;
    const metal=broken?palette.rust:lockerFinish;
    // Framed opening with folded metal louvers. The clear gaps are visible from both sides.
    box(leaf,metal,.324,.663,0,.645,1.22,.039);
    box(leaf,metal,.324,2.081,0,.645,.626,.039);
    for(const x of [.042,.606])box(leaf,metal,x,1.522,0,.080,.50,.039);
    for(let i=0;i<7;i++){
      const y=1.285+i*.078;
      const lip=box(leaf,ventMetal,.324,y,.008,.49,.025,.043);
      lip.rotation.x=-.32;
      box(leaf,ventEdge,.324,y-.012,.030,.49,.007,.008);
    }
    box(leaf,palette.steel,.324,2.18,.028,.133,.065,.014);
    box(leaf,palette.white,.324,2.18,.038,.113,.044,.006);
    for(const y of [.18,1.04,2.22])box(leaf,palette.steel,.024,y,.030,.027,.093,.032);
    box(leaf,palette.yellow,.568,.98,.041,.047,.14,.042);
    if(broken)box(leaf,palette.rust,.18,.23,.034,.28,.035,.021,-.22);
    const front=g.localToWorld(new T.Vector3(0,1.04,.36));
    obstacles.push({x:g.position.x,z:g.position.z,w:.372,d:.352,height:2.45});
    return {group:g,leaf,front,rest,open:false,closeAfter:0};
  });
  for(const [key,item] of Object.entries(clues)){
    if(['door','trigger','exit','terminal'].includes(item.kind))continue;
    const v=p(...item.at,item.y);let mesh;
    if(item.kind==='wall'){
      const physical=p(...item.at,item.y);
      mesh=sign(school,symbol,physical,2.0,.65,0,{bg:'#412c25',fg:'#b56758',size:74});
    }else if(['name','symbols','pink','book'].includes(item.kind)){
      mesh=schoolNotebook(item.kind,symbol);
      mesh.position.set(v.x,item.kind==='book'?.009:.905,v.z);
      mesh.rotation.y=item.kind==='pink'?.14:-.10;school.add(mesh);
    }else if(item.kind==='key'){
      mesh=schoolKey(key==='classKey'?'019':'7B');
      mesh.position.set(v.x,key==='classKey'?.917:.717,v.z);mesh.rotation.y=.47;school.add(mesh);
    }else{
      mesh=box(school,palette.white,v.x,v.y-.038,v.z,.36,.021,.27,-.13);
    }
    mesh.userData.evidence=key;props[key]=mesh;
  }
  const pupilBooks=journals.map((entry,i)=>{
    const mesh=pupilNotebook(entry);mesh.position.copy(p(...entry.at,entry.y));
    mesh.rotation.y=(i%3-1)*.24;mesh.visible=false;school.add(mesh);return mesh;
  });
  yield 51;
  buildParkGround(school,parkCells,meadow);
  // Grounding under furniture with a shared soft contact shadow, even on low settings.
  const shadowTex=canvas(64,64),shadowCtx=shadowTex.getContext('2d');
  const gradient=shadowCtx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(0,0,0,.63)');gradient.addColorStop(.58,'rgba(0,0,0,.41)');gradient.addColorStop(1,'rgba(0,0,0,0)');
  shadowCtx.fillStyle=gradient;shadowCtx.fillRect(0,0,64,64);
  const shadeMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false});
  const contact=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  contact.userData.pavement=true;
  for(const {x,z,w,d,height} of obstacles){
    if(!w||!d||height<.33||height>3.4||Math.min(w,d)<.12||Math.max(w,d)>2.1)continue;
    const tx=Math.round(x/CELL),tz=Math.round(z/CELL);
    if(erodedFloor.has(tx+','+tz)||reliefCell(tx,tz))continue;
    batch(shadeMat,[x,.017,z],[w*3.06+.19,1,d*3.06+.19],0,contact);
  }
  for(const {mat,geo,records} of entries.values()){
    const instances=new T.InstancedMesh(geo,mat,records.length),obj=new T.Object3D();
    records.forEach(([pos,size,rot],i)=>{
      obj.position.fromArray(pos);obj.scale.fromArray(size);obj.rotation.y=rot;obj.updateMatrix();
      instances.setMatrixAt(i,obj.matrix);
      const tint=.86+(i*23%17)*.012;
      instances.setColorAt(i,new T.Color(tint,tint,tint));
    });
    instances.instanceMatrix.needsUpdate=true;
    instances.receiveShadow=true;
    instances.castShadow=[exposedFace,palette.wall,palette.wallWarm,palette.trim,palette.steel,palette.structure,palette.ceiling,palette.desk].includes(mat);
    school.add(instances);
  }
  const breaches=new T.InstancedMesh(brokenPlaster,palette.wallWarm,wallDamage.length);
  const plasterPlacement=new T.Object3D();
  wallDamage.forEach(([x,y,z,angle],i)=>{
    plasterPlacement.position.set(x,y,z);plasterPlacement.scale.x=CELL/2.15;plasterPlacement.rotation.y=angle;plasterPlacement.updateMatrix();
    breaches.setMatrixAt(i,plasterPlacement.matrix);
  });
  breaches.castShadow=true;breaches.receiveShadow=true;school.add(breaches);
  for(const [x,z,axis] of [[82.05,9.6,false],[45.18,7.25,true]]){
    fixtures.push({at:p(x,z,3.65),active:true,outdoor:true,axis,warm:true,fault:false,seed:0,color:0xffcf9e,power:54,hang:0,span:.82});
  }
  yield 58;
  dressSchool(school,fixtures,obstacles);
  placeStoredBags(school,obstacles,hiding);
  const followSky=buildSky(scene),landscape=buildLandscape(scene),arrival=buildArrival(landscape);
  let doorsClosed={};
  yield 65;
  const effects=installGraphics(renderer,scene,camera,school,flashlight,fixtures,
    (from,to)=>lineClear(from.x,from.z,to.x,to.z,doorsClosed));
  effects.quality(quality);
  const cast=new T.Group();scene.add(cast);cast.visible=false;
  const portraitFill=new T.HemisphereLight(0xe1edff,0x7b807f,.79);cast.add(portraitFill);
  const actors={};
  for(const name of ['PL1','PL2','Coronel','Professor','Ana Clara','Layan','Caio','Enzo','Kauã','Davi']){
    yield 70+Object.keys(actors).length;
    actors[name]=createActor(name);cast.add(actors[name]);
  }
  for(const name of ['Layan','Ana Clara']){
    actors[name+'Ghost']=createActor(name,true);cast.add(actors[name+'Ghost']);
  }
  const playerBody=createActor('PL2',false,true);
  playerBody.visible=false;scene.add(playerBody);
  const sets=new T.Group();scene.add(sets);sets.visible=false;
  const dressing={};
  function platform(key,x,z,color){
    const set=new T.Group();set.position.copy(p(x,z));sets.add(set);dressing[key]=set;
    const stageFloor=surface(shade(color),'flagstone',{bump:1.08,rough:.98,wet:true});
    const surfaceGeo=new T.PlaneGeometry(12,8,40,32).rotateX(-Math.PI/2);
    const {uv,position}=surfaceGeo.attributes;
    for(let k=0;k<uv.count;k++){
      const u=uv.getX(k)*4,v=uv.getY(k)*3;
      uv.setXY(k,u,v);position.setY(k,.009*reliefAt('floor',u,v));
    }
    surfaceGeo.computeVertexNormals();
    const mesh=new T.Mesh(surfaceGeo,stageFloor);mesh.receiveShadow=true;set.add(mesh);return set;
  }
  const police=platform('police',66,5,0x565951);
  box(police,palette.wall,0,1.8,-3.9,12,3.6,.2);box(police,palette.wall,-5.9,1.8,0,.21,3.6,8);
  for(const [x,z,w,d] of [[5.95,0,.19,8],[0,3.91,12,.18]])box(police,palette.wall,x,1.8,z,w,3.6,d);
  box(police,palette.ceiling,0,3.59,0,12,.15,8);
  box(police,palette.trim,0,.46,-3.74,11.6,.88,.10);box(police,palette.steel,0,.8,-.5,3.2,.13,1.3);
  for(const x of [-1.40,1.4])box(police,palette.steel,x,.4,-.5,.15,.8,1.2);
  sign(police,'POLÍCIA · ITABUNA',new T.Vector3(0,2.54,-3.435),3.4,.46);
  const bedroom=platform('bedroom',66,13,0x4b4b49);
  box(bedroom,palette.wall,0,1.7,-3.8,12,3.4,.17);
  for(const [x,z,w,d] of [[-5.95,0,.19,8],[5.95,0,.19,8],[0,3.91,12,.18]])box(bedroom,palette.wall,x,1.7,z,w,3.4,d);
  box(bedroom,palette.ceiling,0,3.42,0,12,.15,8);box(bedroom,palette.desk,1.5,.26,-1.3,2.0,.53,3.0);
  box(bedroom,shade(0x70596d),1.5,.60,-1.3,1.98,.19,2.96);box(bedroom,palette.white,1.5,.72,-2.35,1.75,.15,.58);
  const phone=new T.Group();
  phone.position.set(.25,1.0,-.83);phone.rotation.set(-.32,-.29,.045);bedroom.add(phone);
  box(phone,palette.black,0,0,0,.30,.54,.035);
  sign(phone,'',new T.Vector3(0,0,.021),.265,.454,0,{lines:['CAIO','HOJE · 19:00','Evento de jogos'],bg:'#223c34',fg:'#e8e0bf',size:44});
  const circus=platform('circus',66,30,0x4c3e32);
  box(circus,palette.classroom,0,-.16,0,36,.25,33);
  for(const [dx,dz,w,d] of [[0,-6.8,15,.16],[-7,0,.12,13],[7,0,.12,13],[0,6.2,15,.14]])box(circus,palette.wallWarm,dx,1.19,dz,w,2.4,d);
  const canvasRed=shade(0x7a4037,{side:T.DoubleSide});
  const tent=make(circus,new T.ConeGeometry(4.8,2.6,12,1,true),canvasRed,0,3.62,0,1,1,1);tent.rotation.y=.19;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=4.65*Math.cos(a),z=4.65*Math.sin(a);
    if(i!==3)box(circus,i%2?canvasRed:palette.white,x,1.16,z,2.53,2.32,.11,-a+Math.PI/2);
  }
  box(circus,palette.desk,0,.26,-1.75,2.4,.51,1.23);
  yield 84;
  enrichCutscenes(dressing);
  const ball=orb(cast,palette.white,0,.14,0,.13,.13,.13);ball.visible=false;
  const enemy=new T.Group();scene.add(enemy);
  const movieCaio=new T.Group();scene.add(movieCaio);movieCaio.visible=false;
  const weapon=new T.Group();
  box(weapon,palette.black,0,0,0,.065,.175,.053);
  const blade=new T.Shape();
  blade.moveTo(-.038,.075);blade.lineTo(.041,.075);blade.lineTo(.031,.31);blade.lineTo(-.038,.245);blade.closePath();
  make(weapon,new T.ExtrudeGeometry(blade,{depth:.009,bevelEnabled:false}),palette.steel,0,0,0,1,1,1);
  weapon.visible=false;enemy.add(weapon);
  function finalWeapon(visible){
    weapon.visible=visible;
    if(!visible)return;
    const hand=enemy.getObjectByName('Mão.D')||enemy.getObjectByName('MãoD');
    (hand||enemy).add(weapon);
    if(hand){
      weapon.position.set(0,-.045,.015);weapon.rotation.set(.40,0,.27);
    }else{
      weapon.position.set(-.43,1.08,.21);weapon.rotation.set(.42,.2,.0);
    }
  }
  const placeholder=()=>{
    const g=new T.Group(),blue=shade(0x203677),gold=shade(0xaa803a);
    orb(g,blue,0,1.93,0,.29,.29,.30);orb(g,gold,0,1.83,.25,.16,.074,.086);
    orb(g,blue,0,1.23,0,.35,.47,.22);orb(g,gold,0,1.25,.185,.21,.30,.07);
    for(const s of [-1,1]){
      orb(g,blue,s*.19,2.38,0,.087,.34,.085);orb(g,palette.black,s*.12,1.98,.255,.084,.079,.058);
      orb(g,blue,s*.42,1.18,0,.10,.43,.105);orb(g,blue,s*.19,.46,0,.14,.45,.14);
      orb(g,blue,s*.19,.12,.075,.16,.12,.25);
    }
    g.scale.setScalar(caioScale);return g;
  };
  const fallback=placeholder(),fallbackMovie=placeholder();enemy.add(fallback);movieCaio.add(fallbackMovie);
  const anims=new Map();
  const ready=new GLTFLoader().loadAsync('./assets/caio.glb').then(gltf=>{
    // Keep one action per name, even when a cached GLB also includes the runtime clips.
    const actions=new Map(gltf.animations.map(c=>[c.name,c]));
    for(const motion of [...caioClips(),watch()])actions.set(motion.name,motion);
    const clips=[...actions.values()];
    for(const [host,old] of [[enemy,fallback],[movieCaio,fallbackMovie]]){
      host.remove(old);
      const model=clone(gltf.scene);host.add(model);
      repairCostume(model);finishModels(model);
      model.scale.setScalar(caioScale);
      model.traverse(n=>{if(n.isMesh){n.frustumCulled=false;n.castShadow=true;n.receiveShadow=true;}});
      const mixer=new T.AnimationMixer(model);
      anims.set(host,{mixer,model,clips:new Map(clips.map(c=>[c.name,mixer.clipAction(c)])),current:null,name:'',lean:0,scan:0});
      play(host,'Parado');
    }
    return true;
  }).catch(error=>{console.error('Modelo do Caio',error);return false;});
  function play(host,name,once=false,motion=null){
    const a=anims.get(host);if(!a)return;
    a.motion=motion;
    if(a.name===name)return;
    const next=a.clips.get(name);if(!next)return;
    const stride=['Andando','Correndo'];
    const phase=stride.includes(a.name)&&stride.includes(name)?(a.current.time/a.current.getClip().duration)%1:0;
    a.current?.fadeOut(name==='Bote'?.075:.18);
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);
    next.time=phase*next.getClip().duration;next.clampWhenFinished=once;next.fadeIn(name==='Bote'?.075:.18).play();a.current=next;a.name=name;
  }
  function facePoint(host,out){
    const head=host.getObjectByName('Cabeça');
    if(head)return head.localToWorld(out.set(0,.187,.16));
    return out.copy(host.position).add(new T.Vector3(0,2.067*caioScale,0));
  }
  function turn(host,from,to){host.rotation.y=Math.atan2(to.x-from.x,to.z-from.z);}
  function place(name,x,z,face=0,walk=false){
    const a=actors[name];if(!a)return;
    a.visible=true;a.position.copy(p(x,z));a.rotation.y=face;a.userData.walk=walk;
  }
  const meter=nearbySurface(obstacles);
  let torchGain=1,useProgress=0,lightingTime=0;
  const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function use(){useProgress=1;}
  for(const name of Object.keys(doors))props[name].userData.angle=0;
  function render(active,direction,lit,dt,shot=null,t=0,securityIndex=-1,_darkness=1,viewBody=null,attack=false,infrared=false,voltageLevel=1,tapeLift=0){
    for(const a of anims.values()){
      if(a.motion){
        const {speed,turn,search}=a.motion;
        if(a.name==='Andando'||a.name==='Correndo'){
          const pace=a.name==='Correndo'?3.77:1.39;
          a.current.setEffectiveTimeScale(T.MathUtils.clamp(speed/pace,.55,2.0));
        }
        a.lean=T.MathUtils.damp(a.lean,T.MathUtils.clamp(-turn*speed*.014,-.14,.14),7,dt);
        a.scan=T.MathUtils.damp(a.scan,search?.055:0,6,dt);
      }else{a.lean=T.MathUtils.damp(a.lean,0,9,dt);a.scan=0;}
      a.mixer.update(dt);a.model.rotation.z=a.lean;a.model.rotation.x=a.scan;
    }
    for(const name of Object.keys(doors)){
      const panel=props[name],target=panel.userData.angle;
      panel.rotation.y=T.MathUtils.damp(panel.rotation.y,target,9,dt);
      if(Math.abs(target-panel.rotation.y)<.002)panel.rotation.y=target;
    }
    for(const locker of hiding){
      if(locker.closeAfter>0){
        locker.closeAfter=Math.max(0,locker.closeAfter-dt);
        if(locker.closeAfter===0)locker.open=false;
      }
      locker.leaf.rotation.y=T.MathUtils.damp(locker.leaf.rotation.y,locker.open?-1.54:locker.occupied?0:locker.rest,9,dt);
    }
    useProgress=Math.max(0,useProgress-dt*3.1);
    const reach=Math.sin(useProgress*Math.PI);
    poseTorch(reach);
    poseCamcorder(!shot&&!attack&&securityIndex<0?tapeLift:0);
    cast.visible=!!shot;
    playerBody.visible=!!viewBody&&securityIndex<0&&!shot;
    const baseFov=viewBody?.fov??69;
    const optic=T.MathUtils.smoothstep(tapeLift,.42,.98);
    const targetFov=shot?.fov??(shot?62:attack?72:securityIndex>=0?baseFov:T.MathUtils.lerp(baseFov,42,optic));
    if(Math.abs(camera.fov-targetFov)>.03){camera.fov=targetFov;camera.updateProjectionMatrix();}
    if(playerBody.visible){
      const {pos,face,motion,step,side,run,lower,air,time,stride}=viewBody;
      playerBody.position.copy(pos);
      playerBody.position.x-=Math.sin(face)*.15;
      playerBody.position.z-=Math.cos(face)*.15;
      playerBody.rotation.y=face;
      for(const limb of playerBody.userData.actor.limbs)limb.arm.visible=tapeLift===0;
      animateActor(playerBody,time,{moving:motion>.22,run,bodyLower:lower,bodyStep:step,sideStep:side,air,strideWeight:stride??1});
    }
    school.visible=!shot?.stage;
    sets.visible=!!shot?.stage;
    landscape.visible=!shot?.stage;
    const garden=eastGrounds.has(grid[Math.round(active.z/CELL)]?.[Math.round(active.x/CELL)]);
    const openView=garden||shot?.campus||grid[Math.round(active.z/CELL)]?.[Math.round(active.x/CELL)]==='park';
    fill.intensity=openView?.31:.13;
    scene.fog.density=shot?.campus?.010:shot?.019:securityIndex>=0?.032:garden?.019:.034;
    flashlight.visible=!!(lit||infrared)&&!shot&&securityIndex<0&&voltageLevel>.005;
    torch.visible=!!viewBody&&!!lit&&!infrared&&tapeLift<.03&&!shot&&securityIndex<0;

    if(shot){
      const from=shot.from.clone(),to=shot.to.clone();
      const progress=T.MathUtils.smoothstep(t,0,7.6);
      from.addScaledVector(shot.drift||new T.Vector3(.093,.019,.119),progress);
      if(shot.arrival){
        const carPosition=arrival.at(t);
        if(t<3.15){
          from.set((33.5-.31*t)*CELL,.94+.07*t,47.08*CELL);
          to.copy(carPosition);to.y=1.05;
        }else{
          const stop=T.MathUtils.smoothstep(t,5.3,8.4);
          from.set(22.55*CELL+.5*stop,1.49+.88*stop,46.26*CELL-.65*stop);
          to.set(T.MathUtils.lerp(carPosition.x,facadeX,stop*.72),1.08+2.36*stop,
            T.MathUtils.lerp(carPosition.z,facadeZ,stop*.68));
        }
      }
      camera.position.copy(from);camera.lookAt(to);
      for(const [name,a] of Object.entries(actors)){
        if(!a.visible)continue;
        const movement=a.userData.motion;
        let stride=0,travel=0;
        const jogging=!!a.userData.walk&&!!movement&&movement.length()>6;
        if(movement){
          const seconds=a.userData.walk?2.65:4.0;
          const u=T.MathUtils.clamp(t/seconds,0,1);
          const f=u*u*(3-2*u);
          travel=movement.length()*f;
          stride=T.MathUtils.smoothstep(u,0,.125)*(1-T.MathUtils.smoothstep(u,.81,1));
          a.position.copy(a.userData.base).addScaledVector(movement,f);
          if(movement.length()>.03)a.rotation.y=Math.atan2(movement.x,movement.z);
        }
        const partner=actors[shot.speaker]!==a&&actors[shot.speaker]?.visible?actors[shot.speaker]:
          Object.values(actors).find(b=>b!==a&&b.visible);
        const gaze=partner?.position||to,dx=gaze.x-a.position.x,dz=gaze.z-a.position.z;
        const offset=Math.atan2(Math.sin(Math.atan2(dx,dz)-a.rotation.y),Math.cos(Math.atan2(dx,dz)-a.rotation.y));
        animateActor(a,t,{speaking:shot.speaker===name||shot.speaker+'Ghost'===name,
          run:jogging&&stride>.01,moving:stride>.01,focus:offset,
          bodyStep:movement?travel/(jogging?2.12:1.48):null,strideWeight:stride,
          distort:!!shot.distort&&name==='LayanGhost'});
      }
      if(shot.futsal){ball.position.copy(p(23.1+t*1.47,6+Math.sin(t*1.4)*.42,.15+Math.max(0,Math.sin(t*5))*.10));ball.rotation.x=t*11;}

      if(shot.monsterMove)movieCaio.position.copy(shot.monsterMove[0]).lerp(shot.monsterMove[1],Math.min(1,t/2.2));
      if(shot.lunge&&t>2.05){
        play(movieCaio,'Gritando',true);
        movieCaio.position.copy(shot.lunge[0]).lerp(shot.lunge[1],Math.min(1,(t-2.05)/1.3));
      }

    }else{
      camera.position.copy(active);camera.lookAt(active.clone().add(direction));
      if(viewBody)camera.rotateZ(viewBody.roll);
    }
    if(torch.visible){
      lensMesh.getWorldPosition(lightOrigin);
      const clear=lineClear(active.x,active.z,lightOrigin.x,lightOrigin.z,doorsClosed);
      flashlight.position.copy(clear?lightOrigin:active);
    }else flashlight.position.copy(active);
    if(flashlight.visible&&!attack&&!infrared){
      const range=meter(flashlight.position,direction,doorsClosed);
      const level=.037+.963*T.MathUtils.smoothstep(range,.25,1.97);
      torchGain=T.MathUtils.damp(torchGain,level,level<torchGain?22:7,dt);
    }
    const nearSuit=enemy.visible?T.MathUtils.smoothstep(active.distanceTo(enemy.position),2.6,7.8):1;
    flashlight.intensity=(attack?4.7:infrared?114:(8+43*nearSuit)*torchGain)*voltageLevel;
    flashlight.distance=infrared?30:25;flashlight.angle=attack?.78:infrared?.80:.40;
    if(attack){
      flashlight.position.y-=.26;
      flashlight.position.x+=direction.z*.16;flashlight.position.z-=direction.x*.16;
    }
    flashlight.target.position.copy(flashlight.position).addScaledVector(direction,13);
    let renderCam=camera;
    if(securityIndex>=0){
      const [,a,b]=security[securityIndex];
      securityCam.position.copy(p(...a,2.84));securityCam.lookAt(p(...b,.87));
      renderCam=securityCam;
    }
    entranceLight.visible=!shot?.stage&&renderCam.position.z>facadeZ-1.2
      &&Math.abs(renderCam.position.x-facadeX)<60;
    lightingTime+=dt;
    const porchLevel=voltage(entryCircuit,lightingTime,reducedMotion?.matches)*voltageLevel;
    entranceLight.intensity=112*porchLevel;
    entranceLight.userData.diffuser.color.setHex(0xffd5a1).multiplyScalar(.12+1.7*porchLevel);
    followSky(renderCam);
    effects.render(renderCam,dt,!!shot?.stage,securityIndex>=0,voltageLevel,!!shot&&Object.values(actors).some(a=>a.visible));
  }
  const makeShot=(name,who)=>{
    for(const a of Object.values(actors)){a.visible=false;delete a.userData.motion;}
    for(const g of Object.values(dressing))g.visible=false;
    movieCaio.visible=false;ball.visible=false;arrival.car.visible=false;
    const q=(x,z,h)=>p(x,z,h), shot=(from,to,extra={})=>({from:q(...from),to:q(...to),speaker:who,...extra});
    const move=(key,dx,dz)=>{const a=actors[key];a.userData.base=a.position.clone();a.userData.motion=new T.Vector3(dx*CELL,0,dz*CELL);};
    const monster=(x,z,face,action='Parado')=>{movieCaio.visible=true;movieCaio.position.copy(p(x,z));movieCaio.rotation.y=face;play(movieCaio,action,action==='Gritando');};
    if(name==='police'||name==='colonel'){
      dressing.police.visible=true;
      place('Coronel',66,4.31,.31);place('PL1',65.56,5.42,2.09);place('PL2',66.50,5.45,-2.15);
      const target=who==='PL1'?[65.56,5.42,1.49]:who==='PL2'?[66.50,5.45,1.54]:[66,4.31,1.58];
      const from=who==='PL1'?[66.06,5.27,1.59]:who==='PL2'?[66.07,5.19,1.64]:[66.32,4.91,1.65];
      return shot(from,target,{stage:true,fov:33,drift:new T.Vector3(.046,.012,.031)});
    }
    if(['arrival','exterior','anaOutside'].includes(name)){
      if(name==='arrival'){
        arrival.car.visible=true;arrival.at(0);
        return shot([23.0,47.7,2.57],[34,45.3,1.3],{campus:true,arrival:true,fov:61,drift:new T.Vector3(.72,.14,-1.31)});
      }
      if(name==='anaOutside'){
        place('Ana Clara',25.59,40.61,0);monster(26.14,41.71,Math.PI,'Andando');
        return shot([28.05,42.18,1.79],[25.89,40.98,1.76],{campus:true,fov:53,lunge:[q(26.14,41.71,0),q(25.65,41.12,0)]});
      }
      return shot([18.5,46.4,3.12],[25.69,39.53,2.65],{campus:true,fov:54,drift:new T.Vector3(1.21,.18,-1.32)});
    }
    if(name==='phone'){
      dressing.bedroom.visible=true;place('Ana Clara',66.21,12.50,.52);
      return shot([65.52,13.15,1.51],[66.17,12.60,1.24],{stage:true,fov:46});
    }
    if(name==='circus'){
      dressing.circus.visible=true;place('Caio',65.40,30.28,.7,true);move('Caio',.71,-.28);
      monster(66.49,29.91,.04);
      return shot([66.03,31.34,1.63],[65.99,29.97,1.82],{stage:true,fov:58});
    }
    if(name==='futsal'||name==='layanghost'){
      place(name==='layanghost'?'LayanGhost':'Layan',24.52,6.41,.2,name==='futsal');
      if(name==='futsal'){
        place('Caio',26.75,5.88,-1.05,true);place('Kauã',22.77,6.90,1.33,true);
        place('Enzo',24.73,4.83,.66,true);place('Davi',28.77,7.16,-1.04,true);
        move('Layan',2.64,-.66);move('Caio',-.99,.40);move('Kauã',1.83,-.64);move('Enzo',.82,1.48);move('Davi',-1.55,.24);
        ball.visible=true;return shot([29.24,9.26,3.15],[25,6.30,1.00],{futsal:true,fov:59,drift:new T.Vector3(-1.12,.12,-.61)});
      }
      return shot([24.66,7.34,1.53],[24.52,6.41,1.47],{distort:true,fov:48});
    }
    if(name==='mark')return shot([49.59,30.43,1.71],[49,28.56,1.56]);
    if(name==='grades'||name==='caioClass'){
      place('Ana Clara',9.54,21.45,2.85);place('Professor',9.73,20.54,.37);place('Caio',10.79,21.63,-.56);
      if(who==='Ana Clara')return shot([9.75,20.84,1.57],[9.55,21.42,1.43],{fov:39});
      return shot([10.96,22.28,1.73],name==='grades'?[9.62,21.04,1.42]:[10.77,21.62,1.49],{fov:49});
    }
    if(name==='anaghost'){
      place('Ana ClaraGhost',26.21,30.58,Math.PI);
      return shot([26.46,29.55,1.52],[26.21,30.58,1.41],{fov:51});
    }
    if(name==='rescue'){
      place('LayanGhost',13.93,24.98,Math.PI,true);move('LayanGhost',-.12,-1.49);
      monster(13.58,22.36,0,'Correndo');
      return shot([14.51,26.16,1.38],[13.96,24.13,1.82],{monsterMove:[q(13.58,22.36,0),q(13.83,24.15,0)]});
    }
    if(name==='running'){
      for(const [i,n] of ['Layan','Kauã','Caio','Davi'].entries()){
        place(n,13.75+i%2*.50,25.88+i*.52,Math.PI,true);move(n,0,-3.78);
      }
      return shot([14.71,20.32,1.64],[14.23,24.25,1.24],{drift:new T.Vector3(0,.055,-.80)});
    }
    if(name==='classTalk'){
      place('Layan',9.12,20.88,.72);place('Caio',10.31,21.50,-2.11);
      return who==='Layan'?shot([9.56,21.43,1.56],[9.15,20.90,1.46],{fov:39}):shot([9.84,21.14,1.54],[10.28,21.49,1.53],{fov:40});
    }
    if(name==='trap'||name==='drag'){
      place('Layan',48.32,30.36,Math.PI,name==='drag');monster(48.41,29.25,.02,name==='drag'?'Andando':'Parado');
      if(name==='drag')move('Layan',.17,-.61);
      return shot([49.54,31.28,1.64],[48.40,29.92,1.92],{lunge:name==='trap'&&who==='Caio'?[q(48.41,29.25,0),q(48.41,30.03,0)]:null});
    }
    return shot([10.69,22.30,1.56],[9.12,20.03,1.15],{fov:56});
  };
  function sync(stepKey,closed){
    doorsClosed=closed;
    for(const book of pupilBooks)book.visible=['notebook','anaBook','notes3','free'].includes(stepKey);
    for(const o of school.children){
      if(o.userData.evidence)o.visible=o.userData.evidence===stepKey||o.userData.evidence==='wallPhoto';
      if(o.userData.door)o.visible=closed[o.userData.door];
    }
    for(const name of Object.keys(doors))props[name].userData.angle=closed[name]?0:1.48;
  }
  finishModels(scene);
  // Three normally traverses hidden descendants for transforms on every rendered frame.
  for(const group of [cast,sets,school,landscape,enemy,movieCaio,playerBody,...Object.values(actors),...Object.values(dressing)]){
    const update=group.updateMatrixWorld;
    group.updateMatrixWorld=function(force){if(this.visible)update.call(this,force);};
  }
  return {scene,renderer,camera,spectralEyes,use,setQuality:effects.quality,enemy,movieCaio,school,ready,play,turn,facePoint,render,makeShot,sync,finalWeapon,p,obstacles,hiding,props};
}

import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {voltage} from './circuits.js';
import {spatialDrawGroups} from './mobile-visibility.js';

import {CELL,grid,W,H,erodedFloor,eastGrounds,edgeWall} from './layout.js';

const surfaceCache=new Map();
const textures=new T.TextureLoader();
function surfaceFiles(key){
  if(surfaceCache.has(key))return surfaceCache.get(key);
  const load=(suffix,colorSpace=T.NoColorSpace)=>{
    const image=textures.load('./assets/surfaces/'+key+suffix+'.webp');
    image.colorSpace=colorSpace;
    image.wrapS=image.wrapT=T.RepeatWrapping;
    image.anisotropy=8;
    return image;
  };
  const maps={map:load('',T.SRGBColorSpace),normalMap:load('-n'),packed:load('-orm')};
  surfaceCache.set(key,maps);
  return maps;
}
export function surface(material,key,{bump=.64,rough=.82,metal=0,wet=false}={}){
  const maps=surfaceFiles(key);
  Object.assign(material,{map:maps.map,normalMap:maps.normalMap,normalScale:new T.Vector2(bump,bump),roughnessMap:maps.packed,
    aoMap:maps.packed,aoMapIntensity:.45,roughness:rough,metalness:metal,metalnessMap:metal?maps.packed:null});
  if(wet){
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vec4 gPos=vec4(transformed,1.0);
          #ifdef USE_INSTANCING
            gPos=instanceMatrix*gPos;
          #endif
          vGround=(modelMatrix*gPos).xyz;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 vGround;
        float groundHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        float groundNoise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
          return mix(mix(groundHash(i),groundHash(i+vec2(1,0)),f.x),mix(groundHash(i+vec2(0,1)),groundHash(i+1.0),f.x),f.y);
        }`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          float pooled=smoothstep(.36,.68,groundNoise(vGround.xz*.78)*.72+groundNoise(vGround.xz*3.4)*.28);
          roughnessFactor=mix(roughnessFactor*.72+.24,.068,pooled*.88);
        `).replace('#include <color_fragment>',`#include <color_fragment>
          float damp=groundNoise(vGround.xz*.83);
          diffuseColor.rgb *= mix(.49,1.11,damp);`);
    };
    material.customProgramCacheKey=()=> 'fnac-wet-surface';
  }
  return material;
}

const film={
  uniforms:{tDiffuse:{value:null},time:{value:0},nightVision:{value:0},grain:{value:.38}},
  vertexShader:`varying vec2 frameUV;
    void main(){frameUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D tDiffuse;
    uniform float time,nightVision,grain;
    varying vec2 frameUV;
    float hash(vec2 x){return fract(52.9829189*fract(dot(x,vec2(0.06711056,0.00583715))));}
    void main(){
      vec2 t=frameUV-.5;
      vec3 c=texture2D(tDiffuse,frameUV).rgb;
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,vec3(l)*vec3(.78,1.03,.88),nightVision*.73);
      c*=mix(.73,1.0,1.0-smoothstep(.26,.73,length(t)));
      c=mix(c,c*vec3(.87,1.02,1.12),.15);
      float n=(hash(gl_FragCoord.xy+floor(time*24.)*vec2(1.68,4.39))-.5)*.055;
      c+=n*(.55+.45*sqrt(max(0.,l)))*(grain+nightVision*.58);
      gl_FragColor=vec4(max(c,0.),1.);
    }`,
};

const reflectionShader={
  uniforms:{...Reflector.ReflectorShader.uniforms,mode:{value:1},texel:{value:new T.Vector2(1/416,1/256)}},
  vertexShader:`uniform mat4 textureMatrix;
    varying vec4 mirrorUv;varying vec3 reflectionWorld;
    void main(){
      mirrorUv=textureMatrix*vec4(position,1.);
      reflectionWorld=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 texel;uniform float mode;
    varying vec4 mirrorUv;varying vec3 reflectionWorld;
    float hash(vec2 p){return fract(sin(dot(p,vec2(67.41,38.19)))*43758.5453);}
    float noise(vec2 p){vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);}
    void main(){
      vec2 tile=(reflectionWorld.xz+vec2(${CELL*.5}))/${CELL*.25};
      vec2 seam=abs(fract(tile)-.5);
      float edge=1.-smoothstep(.478,.499,max(seam.x,seam.y));
      float wet=smoothstep(.27,.72,noise(tile*.43)*.67+noise(tile*1.79)*.33);
      vec3 ray=normalize(cameraPosition-reflectionWorld);
      float fresnel=pow(max(0.,1.-abs(ray.y)),1.6);
      float fade=1.-smoothstep(5.,31.,distance(cameraPosition,reflectionWorld));
      vec2 uv=mirrorUv.xy/mirrorUv.w;
      uv+=vec2(noise(tile*12.2)-.5,noise(tile*9.9)-.5)*texel*3.5*(1.-wet*.6);
      vec2 h=texel*(1.25+2.*(1.-wet));
      vec3 col=texture2D(tDiffuse,uv).rgb*.48
        +(texture2D(tDiffuse,uv+vec2(h.x,0.)).rgb+texture2D(tDiffuse,uv-vec2(h.x,0.)).rgb+
          texture2D(tDiffuse,uv+vec2(0.,h.y)).rgb+texture2D(tDiffuse,uv-vec2(0.,h.y)).rgb)*.13;
      gl_FragColor=vec4(col*vec3(.73,.88,.96),edge*fade*wet*(.09+.43*fresnel)*mode);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
function reflectionFloor(){
  const verts=[],index=[];
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    if(!grid[z][x]||grid[z][x]==='park'||eastGrounds.has(grid[z][x])||erodedFloor.has(x+','+z))continue;
    const a=(x-.5)*CELL,b=(x+.5)*CELL,c=(z-.5)*CELL,d=(z+.5)*CELL,i=verts.length/3;
    verts.push(a,-c,0,b,-c,0,b,-d,0,a,-d,0);index.push(i,i+2,i+1,i,i+3,i+2);
  }
  const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3));mesh.setIndex(index);
  const reflector=new Reflector(mesh,{shader:reflectionShader,textureWidth:416,textureHeight:256,multisample:0,clipBias:.003});
  reflector.rotation.x=-Math.PI/2;reflector.position.y=.012;
  reflector.material.transparent=true;reflector.material.depthWrite=false;reflector.renderOrder=5;
  return reflector;
}

const volumeMaterial=(tint,opacity)=>new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(tint)},time:{value:0},intensity:{value:opacity}},
  vertexShader:`varying vec3 vPos,vNormal,vWorld;
    void main(){
      vPos=position;vNormal=normalize(mat3(modelMatrix)*normal);
      vWorld=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`uniform vec3 tint;uniform float time,intensity;varying vec3 vPos,vNormal,vWorld;
    void main(){
      vec3 ray=normalize(cameraPosition-vWorld);
      float density=pow(abs(dot(vNormal,ray)),2.4);
      float lengthFade=smoothstep(-1.66,-.56,vPos.y)*(1.0-smoothstep(1.45,1.66,vPos.y));
      float haze=.83+.12*sin(vWorld.z*7.6+vWorld.x*3.3+time*.55);
      float nearFade=smoothstep(.21,.78,distance(cameraPosition,vWorld));
      gl_FragColor=vec4(tint,intensity*density*lengthFade*haze*nearFade);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side:T.FrontSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
});
function beam(lamp){
  const geo=new T.CylinderGeometry(.18,1.85,3.32,24,4,true);
  const cone=new T.Mesh(geo,volumeMaterial(lamp.color,.098));
  cone.position.copy(lamp.at).add(new T.Vector3(0,-1.64,0));
  cone.scale.z=.62;cone.renderOrder=8;return cone;
}

// Indirect light on a room's own floor remains visible even beyond the two shadowed spotlights.
function floorBounce(lamp){
  const cx=Math.round(lamp.at.x/CELL),cz=Math.round(lamp.at.z/CELL),zone=grid[cz][cx];
  const radius=lamp.power>=60?6.8:3.6,vertices=[],uv=[],colors=[],indices=[];
  for(let z=cz-2;z<=cz+2;z++)for(let x=cx-2;x<=cx+2;x++){
    if(grid[z]?.[x]!==zone||erodedFloor.has(x+','+z))continue;
    let rx=cx,rz=cz,blocked=false;
    while(rx!==x){const dx=Math.sign(x-rx);if(edgeWall(rx,rz,dx,0)||grid[rz]?.[rx+dx]!==zone){blocked=true;break;}rx+=dx;}
    while(!blocked&&rz!==z){const dz=Math.sign(z-rz);if(edgeWall(rx,rz,0,dz)||grid[rz+dz]?.[rx]!==zone){blocked=true;break;}rz+=dz;}
    if(blocked)continue;
    const start=vertices.length/3;
    for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
      const wx=(x-.5+i*.25)*CELL,wz=(z-.5+j*.25)*CELL;
      const r2=((wx-lamp.at.x)**2+(wz-lamp.at.z)**2)/(radius*radius),gain=Math.max(0,1-r2)**2;
      vertices.push(wx,.008,wz);uv.push(i*.25,1-j*.25);colors.push(gain,gain,gain);
      if(i<4&&j<4){const a=start+j*5+i;indices.push(a,a+5,a+1,a+1,a+5,a+6);}
    }
  }
  const geometry=new T.BufferGeometry();
  for(const [key,data,n] of [['position',vertices,3],['uv',uv,2],['color',colors,3]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geometry.setIndex(indices);
  const paint=new T.MeshBasicMaterial({color:lamp.color,map:surfaceFiles(zone==='court'?'gym':'flagstone').map,vertexColors:true,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:lamp.power*.0021});
  if(zone==='hall'){
    // A shallow highlight stretches toward the eye. It uses the room-clipped bounce
    // geometry, so a light can never paint through a wall or across a missing slab.
    paint.onBeforeCompile=s=>{
      s.uniforms.source={value:lamp.at};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 groundPoint;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPoint=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 groundPoint; uniform vec3 source;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec3 viewDir=normalize(cameraPosition-groundPoint);
          vec3 delta=normalize(source-groundPoint);
          vec3 halfWay=normalize(viewDir+delta);
          vec2 along=normalize(viewDir.xz+vec2(.00001));
          vec2 across=vec2(along.y,-along.x);
          float fine=texture2D(map,vMapUv*2.6).r;
          float axis=dot(halfWay.xz,across)+.46*(fine-.13);
          float shine=exp(-42.*axis*axis-6.*pow(abs(dot(halfWay.xz,along)),2.));
          diffuseColor.rgb+=diffuse*shine*(.09+fine*1.43);
        `);
    };
  }
  const mesh=new T.Mesh(geometry,paint);mesh.name='Luz refletida no piso';return mesh;
}
function airborne(){
  let seed=31;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const pos=[];
  for(let i=0;i<470;i++)pos.push((rand()-.5)*14,rand()*2.7,(rand()-.5)*14);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const mat=new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`uniform float time;varying float fade;
      void main(){vec3 p=position;p.y+=.16*sin(time*.48+position.x*2.);p.x+=.21*sin(time*.3+position.z);
      vec4 v=modelViewMatrix*vec4(p,1.);fade=(1.-smoothstep(2.,8.,-v.z))*smoothstep(.7,1.7,-v.z);
      gl_Position=projectionMatrix*v;gl_PointSize=clamp(10./max(1.,-v.z),1.,3.);}`,
    fragmentShader:`varying float fade;void main(){float p=1.-smoothstep(.13,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.75,.84,.88,fade*p*.135);}`,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  });
  const mesh=new T.Points(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=8;return mesh;
}

export function installGraphics(renderer,scene,camera,school,flashlight,lamps,isVisible=()=>true){
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  flashlight.shadow.mapSize.set(768,768);flashlight.shadow.bias=-.00017;flashlight.shadow.normalBias=.024;
  const reflector=reflectionFloor();school.add(reflector);
  const dust=airborne();school.add(dust);
  const powered=lamps.filter(l=>l.active);
  const circuits=powered.filter(l=>l.circuit);
  for(const l of circuits){l.bounce=floorBounce(l);school.add(l.bounce);}
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const cull=spatialDrawGroups(school);
  // A faint optical halo shares the power and line of sight of the real diffuser.
  const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=128;
  const gc=haloCanvas.getContext('2d'),ramp=gc.createRadialGradient(64,64,0,64,64,64);
  for(const [f,v] of [[0,.94],[.16,.59],[.41,.18],[.78,.027],[1,0]])ramp.addColorStop(f,'rgba(255,255,255,'+v+')');
  gc.fillStyle=ramp;gc.fillRect(0,0,128,128);
  const glowMap=new T.CanvasTexture(haloCanvas);
  const volumes=powered.map(l=>{
    const mesh=beam(l);school.add(mesh);
    const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:l.color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.copy(l.at);glow.position.y-=.189;glow.scale.set(3.41,1.51,1);
    school.add(glow);return {mesh,glow,lamp:l};
  });
  const practicals=Array.from({length:2},()=>{
    const key=new T.SpotLight(0xaed0e1,0,11,.82,.69,1.6);key.name='Luminária escolar';
    key.castShadow=true;
    key.shadow.mapSize.set(512,512);
    key.shadow.bias=-.00008;key.shadow.normalBias=.010;key.shadow.camera.near=.10;
    scene.add(key,key.target);
    return key;
  });
  const cinemaKey=new T.SpotLight(0xffe0bf,0,9,.76,.74,1.62);
  cinemaKey.castShadow=true;cinemaKey.shadow.mapSize.set(512,512);cinemaKey.shadow.normalBias=.014;
  scene.add(cinemaKey,cinemaKey.target);
  const aim=new T.Vector3(),offset=new T.Vector3();
  const slots=practicals.map(()=>({lamp:null,strength:0}));
  let composer, renderPass, bloom, filmPass;
  function post(){
    if(composer)return;
    composer=new EffectComposer(renderer);
    renderPass=new RenderPass(scene,camera);
    bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.19,.55,1.24);
    // Reject invalid HDR highlights before they spread to neighbouring pixels in the blur.
    const bright=bloom.materialHighPassFilter;
    bright.fragmentShader=bright.fragmentShader.replace('float v = luminance( texel.xyz );',`
      if(any(isnan(texel))||any(isinf(texel)))texel=vec4(0.);
      texel=clamp(texel,0.,12.);
      float v=luminance(texel.xyz);`);
    filmPass=new ShaderPass(film);
    composer.addPass(renderPass);composer.addPass(bloom);composer.addPass(filmPass);composer.addPass(new OutputPass());
  }
  let mode,time=0,res=1,lastFrame=0,elapsed=0,frames=0;
  let beamRefresh=0;const lastBeam=new T.Vector3(),lastAim=new T.Vector3();
  function resize(){
    renderer.setSize(innerWidth,innerHeight,false);
    if(composer){composer.setPixelRatio(res);composer.setSize(innerWidth,innerHeight);}
    const target=reflector.getRenderTarget();
    const width=416,height=Math.max(175,Math.min(330,Math.round(width*innerHeight/innerWidth)));
    target.setSize(width,height);reflector.material.uniforms.texel.value.set(1/width,1/height);
  }
  function quality(next){
    mode=['cinema','balanced','low'].includes(next)?next:'balanced';
    res=Math.min(devicePixelRatio||1,mode==='cinema'?1.38:mode==='balanced'?1:.76);
    lastFrame=elapsed=frames=0;
    for(const lamp of practicals){lamp.shadow.autoUpdate=mode!=='low';lamp.shadow.needsUpdate=true;}
    renderer.setPixelRatio(res);
    renderer.shadowMap.enabled=true;
    flashlight.castShadow=true;flashlight.shadow.autoUpdate=mode!=='low';
    flashlight.shadow.needsUpdate=true;beamRefresh=0;
    const side=mode==='low'?256:mode==='balanced'?512:768;
    for(const source of [flashlight,cinemaKey,...practicals]){
      if(source.shadow.mapSize.x!==side&&source.shadow.map){source.shadow.map.dispose();source.shadow.map=null;}
      source.shadow.mapSize.set(side,side);
    }
    if(mode!=='low')post();
    resize();
  }
  function render(view,dt,cutscene,cctv,voltageLevel=1,portrait=false){
    time+=dt;cull(view,mode==='low'&&!cutscene);
    if(mode==='low'&&dt>0){
      const now=performance.now(),interval=lastFrame?now-lastFrame:0;lastFrame=now;
      if(interval>0&&interval<2000){elapsed+=Math.min(160,interval);frames++;}
      if(elapsed>=1250){
        const ms=elapsed/frames;
        const next=T.MathUtils.clamp(res+(ms>38?-.055:ms<23?.025:0),.54,.76);
        if(Math.abs(next-res)>.001){res=next;renderer.setPixelRatio(res);}
        elapsed=frames=0;
      }
    }else lastFrame=0;
    for(const l of circuits){
      l.level=voltageLevel*voltage(l.circuit,time,reduced?.matches);
      if(l.diffuser)l.diffuser.emissiveIntensity=l.glow*l.level;
      l.bounce.material.opacity=l.power*.0021*l.level;
    }
    reflector.visible=!cutscene&&!cctv&&mode==='cinema';
    dust.visible=!cutscene&&!cctv&&(mode!=='low'||flashlight.visible);
    dust.position.set(view.position.x,0,view.position.z);dust.material.uniforms.time.value=time;
    view.getWorldDirection(aim);
    if(mode==='low'&&flashlight.visible){
      if(time>=beamRefresh||lastBeam.distanceToSquared(flashlight.position)>.028||lastAim.dot(aim)<.997){
        flashlight.shadow.needsUpdate=true;beamRefresh=time+.10;
        lastBeam.copy(flashlight.position);lastAim.copy(aim);
      }
    }else beamRefresh=0;
    const candidates=[];
    const inCourt=grid[Math.round(view.position.z/CELL)]?.[Math.round(view.position.x/CELL)]==='court';
    if(!cutscene)for(const lamp of powered){
      if(inCourt&&lamp.circuit)continue;
      offset.copy(lamp.at).sub(view.position);
      const distance=offset.length(),facing=offset.dot(aim)/Math.max(.01,distance);
      if(distance>64||(distance>12&&facing<-.12)||!isVisible(view.position,lamp.at))continue;
      const retained=slots.some(slot=>slot.lamp===lamp);
      candidates.push({lamp,rank:distance*(distance<9?.50:1.16-.55*facing)*(retained?.83:1)});
    }
    candidates.sort((a,b)=>a.rank-b.rank);
    const close=candidates.slice(0,2).map(entry=>entry.lamp);
    for(let i=0;i<slots.length;i++){
      const slot=slots[i],light=practicals[i];
      // Keep each fixture in its slot while it stays visible. Fade before reusing a slot.
      const eligible=slot.lamp&&close.includes(slot.lamp);
      const visible=slot.lamp&&isVisible(view.position,slot.lamp.at)&&!cutscene;
      if(!visible)slot.strength=0;
      if(!eligible)slot.strength=Math.max(0,slot.strength-dt*4);
      if(!eligible&&slot.strength<.002){
        slot.lamp=close.find(lamp=>!slots.some(other=>other!==slot&&other.lamp===lamp))||null;
      }
      const lamp=slot.lamp;
      if(lamp&&close.includes(lamp))slot.strength=Math.min(1,slot.strength+dt*3.5);
      light.visible=!!lamp&&slot.strength>.001;
      if(!light.visible)continue;
      light.position.copy(lamp.at).y-=.16;light.target.position.set(lamp.at.x,.19,lamp.at.z);
      if(mode==='low'&&(slot.shadowSource!==lamp||time>=(slot.refreshAt||0))){
        light.shadow.needsUpdate=true;slot.shadowSource=lamp;slot.refreshAt=time+.12;
      }
      light.color.setHex(lamp.color);light.angle=lamp.hang?1.06:lamp.outdoor?1.04:lamp.circuit&&lamp.power>=60?1.0:.82;
      light.distance=lamp.outdoor?13:lamp.hang?21:lamp.circuit&&lamp.power>=60?15:10.5;
      light.intensity=lamp.power*(lamp.level??voltageLevel)*slot.strength*(cctv?.73:1);
    }
    cinemaKey.visible=!!cutscene||portrait;
    if(cinemaKey.visible){
      view.getWorldDirection(aim);
      cinemaKey.position.copy(view.position).add(new T.Vector3(-1.18,1.08,.43));
      cinemaKey.target.position.copy(view.position).addScaledVector(aim,2.1);
      cinemaKey.intensity=portrait?5.2:12;
    }
    for(const {mesh,lamp,glow} of volumes){
      const inHall=lamp.zone==='hall';
      const visible=!cctv&&!cutscene&&close.includes(lamp);
      mesh.visible=(mode!=='low'||inHall)&&visible;
      glow.visible=visible&&inHall;
      glow.material.opacity=.53*(lamp.level??voltageLevel)*(slots.find(slot=>slot.lamp===lamp)?.strength||0);
      mesh.material.uniforms.time.value=time;
      mesh.material.uniforms.intensity.value=(inHall?(mode==='low'?.119:.048):.054)*(lamp.level??voltageLevel)*(slots.find(slot=>slot.lamp===lamp)?.strength||0);
    }
    if(mode==='low'){renderer.render(scene,view);return;}
    renderPass.camera=view;filmPass.uniforms.time.value=time;filmPass.uniforms.nightVision.value=cctv?1:0;
    bloom.enabled=!cctv&&mode==='cinema';
    composer.render(dt);
  }
  return {quality,resize,render};
}

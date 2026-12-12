import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {repairCostume} from './costume.js';

const el=id=>document.getElementById(id);
let en=false;
try{en=JSON.parse(localStorage.getItem('fnac1-settings-v1'))?.language==='en';}catch{}
const tr=(pt,english)=>en?english:pt;
const labels={'Parado':'Still','Andando':'Walk','Correndo':'Run','Agachado':'Crouch','Acenando':'Wave','Olhar para cima':'Look up','Gritando':'Scream','Neutro':'Neutral','Olhar lateral':'Side glance','Sorriso':'Smile','Mau humor':'Scowl','Bote':'Lunge'};
if(en){
  document.documentElement.lang='en';
  document.querySelectorAll('[data-en]').forEach(n=>n.textContent=n.dataset.en);
  for(const [id,label] of Object.entries({stage:'Caio. Rotate with the arrow keys.',back:'Turn left',forward:'Turn right',take:'Animation',scrub:'Animation progress'}))el(id).setAttribute('aria-label',label);
}

async function inspect(){
  const host=el('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.04,35);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.46;
  host.append(renderer.domElement);
  const lamp=(color,intensity,x,y,z)=>{
    const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
  };
  lamp(0xffedd6,2.39,-2,3,3.4);lamp(0x6fc4ff,5.7,-1,3,-1.6);lamp(0xf79a5a,2.52,3,1,-2.5);
  scene.add(new T.HemisphereLight(0xe4edff,0x869baa,1.06));
  const floorTexture=new T.TextureLoader().load('./assets/surfaces/flagstone.webp');
  floorTexture.colorSpace=T.SRGBColorSpace;floorTexture.wrapS=floorTexture.wrapT=T.RepeatWrapping;
  floorTexture.repeat.set(3,3);
  const mat=new T.MeshStandardMaterial({map:floorTexture,color:0x354453,roughness:.56,transparent:true});
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float radius=length(vMapUv-1.5);
      diffuseColor.a*=1.-smoothstep(.30,1.46,radius);
      diffuseColor.rgb*=.25+.75*smoothstep(.08,.39,radius);
    `);
  };
  const floor=new T.Mesh(new T.PlaneGeometry(6,6).rotateX(-Math.PI/2),mat);scene.add(floor);
  const download=document.querySelector('.download');
  const response=await fetch(download.href);
  if(!response.ok)throw Error('GLB '+response.status);
  const blob=await response.blob();
  download.href=URL.createObjectURL(blob);
  const {scene:model,animations}=await new GLTFLoader().parseAsync(await blob.arrayBuffer(),'');
  repairCostume(model);scene.add(model);
  const mixer=new T.AnimationMixer(model),focus=new T.Vector3(),head=model.getObjectByName('Cabeça');
  const select=el('take'),bar=el('scrub');
  select.replaceChildren(...animations.map((clip,i)=>new Option(en?labels[clip.name]||clip.name:clip.name,i)));
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing=!still,close=false,action,angle=-.115,pitch=.038,dirty=true,drag=null;
  const setPlay=v=>{
    playing=v;el('pause').textContent=v?'Ⅱ':'▶';
    el('pause').setAttribute('aria-label',v?tr('Pausar','Pause'):tr('Reproduzir','Play'));
  };
  function choose(i){
    mixer.stopAllAction();select.value=String(i);
    action=mixer.clipAction(animations[i]).reset().play();mixer.setTime(i===0?.46:0);
    dirty=true;
  }
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=host;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;
  };
  new ResizeObserver(resize).observe(host);resize();
  const zoom=v=>{close=v;el('zoom').textContent=v?tr('Corpo','Body'):tr('Rosto','Face');dirty=true;};
  select.disabled=false;choose(0);setPlay(playing);
  select.onchange=()=>{choose(+select.value);setPlay(true);};
  el('pause').onclick=()=>setPlay(!playing);
  el('reset').onclick=()=>{angle=-.115;pitch=.038;zoom(false);choose(0);setPlay(!still);};
  el('zoom').onclick=()=>zoom(!close);
  bar.oninput=()=>{setPlay(false);mixer.setTime(action.getClip().duration*Math.min(.99999,+bar.value/1000));dirty=true;};
  const rotate=delta=>{angle+=delta;dirty=true;};
  el('back').onclick=()=>rotate(-Math.PI/4);el('forward').onclick=()=>rotate(Math.PI/4);
  host.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotate(e.key==='ArrowLeft'?-.24:.24);}
  };
  host.onpointerdown=e=>{
    if(drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};host.setPointerCapture(e.pointerId);
  };
  host.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    rotate((drag.x-e.clientX)*5.8/host.clientWidth);
    pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.003,-.13,.39);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  host.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
  let last=0;
  function frame(t){
    requestAnimationFrame(frame);
    const dt=Math.min(.067,(t-last)/1000);last=t;
    if(document.hidden||(!playing&&!dirty))return;
    if(playing)mixer.update(dt);
    bar.value=Math.round(action.time/action.getClip().duration*1000);
    const wide=['Gritando','Bote','Acenando'].includes(action.getClip().name);
    const h=close?Math.max(1.47,.99/camera.aspect):Math.max(3.10,(wide?2.83:1.49)/camera.aspect);
    const radius=h/(2*Math.tan(camera.fov*Math.PI/360));
    if(close)head.localToWorld(focus.set(0,.311,.045));else focus.set(0,1.39,0);
    camera.position.setFromSphericalCoords(radius,Math.PI/2-pitch,angle).add(focus);
    camera.lookAt(focus);renderer.render(scene,camera);
    dirty=false;el('wait').hidden=true;
  }
  requestAnimationFrame(frame);
}
inspect().catch(error=>{
  console.error(error);
  el('wait').textContent=tr('Não foi possível exibir o modelo. Use Baixar GLB.','Could not display the model. Use Download GLB.');
});

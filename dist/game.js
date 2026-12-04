import * as T from 'three';
import {journals} from './journals.js';
import {creditList,endingSequence} from './credits.js';
import {setLanguage,language,tr} from './locale.js';
import {newEncounter,encounterKind,apparitionSpot,powerFailure,cornerSighting} from './encounters.js';
import {tapeFault,cameraBattery,moveCamcorder,tapeTime,infraredFilter} from './camcorder.js';
import {attachStick} from './touch-stick.js';
import {buildWorld} from './world.js';
import {enterLocker,tickLocker,lockerView,peekLocker} from './locker.js';
import {groundY} from './terrain.js';
import {makeNavigation} from './stalker.js';
import {Sound} from './audio.js';
import {drawSchoolMap} from './direction-map.js';
import {defaultBindings,actionLabels,keyName,validBinding,savedBindings,bind} from './bindings.js';
import {CELL,caioRadius,clearForSuit,zones,doors,spawn,startAI,pursuit,security,clues,nights,notes,scenes,symbol,tile,zoneAt,walkable,safePoint,lineClear,route,officeApproach,officeRetreat} from './case.js';

const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const map=$('map').getContext('2d');
const audio=new Sound();
document.documentElement.style.setProperty('--ir-filter',infraredFilter);
const keys=new Set();
const saveKey='fnac1-campaign-v1', settingsKey='fnac1-settings-v1',bindingKey='fnac1-bindings-v1';
const storage={
  read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}},
  write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}},
  del(key){try{localStorage.removeItem(key);}catch{}},
};
const preference={volume:.53,muted:false,sensitivity:1,brightness:1,cameraMotion:.34,voice:true,quality:matchMedia('(pointer:coarse)').matches?'low':'balanced',...storage.read(settingsKey)};
setLanguage(preference.language||'pt-BR');
let mode='normal',creditsTick=null;
const rewardKey='cma1-free-unlocked';
let bindings=savedBindings(storage.read(bindingKey)),awaitingBind=null;
const key=action=>keyName(bindings[action]);
const touchScreen=matchMedia('(pointer:coarse)');
const touchNames={interact:'AÇÃO',photo:'FOTO',door:'FECHAR PORTA',cameras:'CÂMERAS',crouch:'ABAIXAR',map:'MAPA DO CADI',dossier:'EVIDÊNCIAS'};
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const controlName=action=>touchScreen.matches?touchNames[action]:key(action);
const alternate={forward:'ArrowUp',back:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',sprint:'ShiftRight',crouch:'ControlLeft'};
const pressed=action=>keys.has(bindings[action])||bindings[action]===defaultBindings[action]&&!Object.values(bindings).includes(alternate[action])&&keys.has(alternate[action]);
function keysInMenu(){
  $('ir-toggle').querySelector('kbd').textContent=key('nightVision');
  $('menu-move').textContent=['forward','left','back','right'].map(key).join(' ');
  $('menu-action').textContent=key('interact');$('menu-light').textContent=key('light');
  $('map-toggle').querySelector('kbd').textContent=key('map');
  $('camera-control').querySelector('kbd').textContent=key('cameras');
  $('sprint-toggle').querySelector('kbd').textContent=key('sprint');
}
audio.settings(preference);
let phase='menu',run=null,movie=null,modalKind='',death=null;
let yaw=0,pitch=0,clock=0,toastTime=0,rafPrevious=0,mapClock=0;
let firstFrame=true,drag=null,captureRequested=false,touchRun=false;
let world,nav,loadingTrip=false,tripReady=false;
const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
const loadingTips=['O mapa marca a porta mais próxima do destino.','A filmadora e a lanterna usam baterias separadas.','Leia as anotações antes de escolher um caderno.'];
function loadProgress(value,title){
  const box=$('loading');box.hidden=false;
  $('loading-title').textContent=title;
  $('loading-progress').value=value;
  $('loading-tip').textContent=loadingTips[Math.min(2,Math.floor(value/34))];
}
async function prepareTrip(resume){
  if(loadingTrip)return;
  loadingTrip=true;
  try{
    loadProgress(8,'A caminho do CADI');await paint();
    const arrival=world.makeShot('arrival','');
    world.render(eye,direction(),false,0,arrival,0);
    loadProgress(48,'Preparando a entrada');await paint();
    const [x,z]=spawn[1];world.makeShot('exterior','');
    world.render(world.p(x,z,1.64),forward.set(0,0,-1),true,0,null);
    loadProgress(100,'Entrada principal');await paint();
    tripReady=true;resume();
  }finally{loadingTrip=false;$('loading').hidden=true;}
}

const stick=attachStick($('walk-stick'),()=>phase==='play'&&!modalKind&&!run.hidden&&run.night!==4);
const pos=new T.Vector3(),forward=new T.Vector3(),eye=new T.Vector3();
const direction=()=>forward.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
let photoQueue=null;
const snapshots=[];
const facing=new T.Vector3();

const hints={
  note1:'Ler o bilhete',classKey:'Pegar a chave',classGate:'Destrancar sala 19',notebook:'Examinar caderno',
  layanKey:'Pegar a chave',layanGate:'Destrancar a sala',notes3:'Ler os bilhetes',anaBook:'Examinar caderno',
  terminal:'Usar o computador',exit:'Abrir a saída',
};
const stage=()=>run&&mode!=='free'?nights[run.night].stages[run.step]:null;
const gateState=()=>Object.fromEntries(Object.entries(doors).map(([id,d])=>[id,mode!=='free'&&!d.openAt(run?.night??1,run?.step??0,run?.door??false)]));

function adjustMenu(){
  const save=storage.read(saveKey);
  $('free-mode').hidden=storage.read(rewardKey)!==true;
  $('continue').hidden=!(Number.isInteger(save?.night)&&save.night>=1&&save.night<=5);
  $('save-label').textContent=save?.night?'NOITE '+String(save.night).padStart(2,'0'):'';
}
function setPhase(next){
  stick.reset();phase=next;world?.spectralEyes?.();
  $('menu').hidden=next!=='menu';$('ending').hidden=next!=='ending';
  $('hud').hidden=next!=='play';
  $('hud').classList.remove('inside-locker');
  $('cinema').hidden=next!=='scene';
  if(next!=='play'){if(run)run.view.vx=run.view.vz=0;keys.clear();void document.exitPointerLock?.();}
  document.body.dataset.phase=next;
  if(next!=='play'){
    document.body.classList.remove('tape-on');
    $('tape-image').hidden=$('tape-frame').hidden=true;
    $('power-cut').style.opacity='0';
    if(run&&next==='scene'){run.encounter=newEncounter(run.night);run.ai.state='waiting';}
  }
}
function unlock(){if(document.pointerLockElement)void document.exitPointerLock?.();}
function showToast(text,time=3){
  $('toast').textContent=text;$('toast').hidden=false;toastTime=time;
}
function blink(red=false){
  const f=$('flash');f.classList.remove('blink','red');void f.offsetWidth;
  if(red)f.classList.add('red');f.classList.add('blink');
}
function closeModal(){
  $('modal').hidden=true;modalKind='';awaitingBind=null;keys.clear();
}
function modal(kind,title,body,actions,kicker='CASO 019'){
  unlock();stick.reset();keys.clear();if(run)run.view.vx=run.view.vz=0;awaitingBind=null;modalKind=kind;
  $('dialog-kicker').textContent=kicker;
  $('dialog-title').textContent=title;
  $('dialog-body').replaceChildren();
  if(typeof body==='string')$('dialog-body').innerHTML=body;
  else if(body)$('dialog-body').append(body);
  const btns=$('dialog-actions');btns.replaceChildren();
  for(const [name,fn,primary] of actions){
    const b=document.createElement('button');b.textContent=name;
    if(primary)b.className='primary';
    b.onclick=()=>{audio.event('button');fn();};
    btns.append(b);
  }
  $('modal').hidden=false;
  const field=$('dialog-body').querySelector('input:not([type=range]):not([type=checkbox])');
  (field||btns.firstChild)?.focus({preventScroll:true});
}
function menu(){
  closeModal();if('speechSynthesis' in window)speechSynthesis.cancel();
  setPhase('menu');run=null;movie=null;death=null;photoQueue=null;
  audio.mood(0,true);adjustMenu();
}
function options(){
  const panel=document.createDocumentFragment();
  const langRow=document.createElement('label');langRow.className='setting';
  const langTitle=document.createElement('span');langTitle.textContent='Idioma';
  const lang=document.createElement('select');lang.id='game-language';lang.setAttribute('aria-label','Idioma');
  for(const [v,n] of [['pt-BR','Português - BR'],['en','English / Inglês']]){
    const o=document.createElement('option');o.value=v;o.textContent=n;lang.append(o);
  }
  lang.value=language();lang.onchange=()=>{preference.language=lang.value;storage.write(settingsKey,preference);setLanguage(lang.value);options();if(run)redrawHUD();};
  langRow.append(langTitle,lang);panel.append(langRow);
  const values=[['volume','Volume','range',0,1,.01],['sensitivity','Sensibilidade','range',.45,2,.05],
    ['brightness','Brilho','range',.72,1.8,.02],['cameraMotion','Balanço da câmera','range',0,1,.02],['voice','Voz sintetizada','checkbox'],['muted','Silenciar tudo','checkbox']];
  for(const [key,label,type,min,max,step] of values){
    const row=document.createElement('label');row.className='setting';
    const name=document.createElement('span'),input=document.createElement('input');
    name.textContent=label;input.type=type;
    if(type==='range')Object.assign(input,{min,max,step,value:preference[key]});else input.checked=preference[key];
    input.oninput=()=>{
      preference[key]=type==='range'?Number(input.value):input.checked;
      storage.write(settingsKey,preference);audio.settings(preference);
      if(world)world.renderer.toneMappingExposure=1.23*preference.brightness;
    };
    row.append(name,input);panel.append(row);
  }
  const qualityRow=document.createElement('label');qualityRow.className='setting';
  const qualityLabel=document.createElement('span');qualityLabel.textContent='Qualidade gráfica';
  const quality=document.createElement('select');quality.setAttribute('aria-label','Qualidade gráfica');
  for(const [value,label] of [['cinema','Cinemática'],['balanced','Equilibrada'],['low','Leve']]){
    const choice=document.createElement('option');choice.value=value;choice.textContent=label;quality.append(choice);
  }
  quality.value=preference.quality;
  quality.onchange=()=>{
    preference.quality=quality.value;storage.write(settingsKey,preference);
    world?.setQuality?.(quality.value);
  };
  qualityRow.append(qualityLabel,quality);panel.append(qualityRow);
  const controls=document.createElement('p');
  controls.textContent='Clique no cenário para controlar a câmera com o mouse ou arraste para olhar.';
  panel.append(controls);
  modal('options','Opções',panel,[['CONFIGURAR TECLAS',keySettings,true],['VOLTAR',()=>phase==='play'?pause():closeModal()]]);
}
function keySettings(status='Selecione uma ação para trocar a tecla.'){
  const list=document.createElement('div');list.className='key-grid';
  const hint=document.createElement('p');hint.textContent=status;hint.setAttribute('role','status');
  for(const [action,label] of Object.entries(actionLabels)){
    const row=document.createElement('div'),title=document.createElement('span'),button=document.createElement('button');
    row.className='key-row';title.textContent=label;button.textContent=key(action);
    button.setAttribute('aria-label',label+', tecla '+key(action));
    button.onclick=()=>{
      awaitingBind={action,hint};
      for(const b of list.querySelectorAll('button')){b.removeAttribute('aria-pressed');b.textContent=b.dataset.label;}
      button.textContent='PRESSIONE';button.setAttribute('aria-pressed','true');
      hint.textContent='Pressione uma tecla para '+label.toLowerCase()+'. Esc cancela.';
    };
    button.dataset.label=key(action);row.append(title,button);list.append(row);
  }
  const panel=document.createDocumentFragment();panel.append(hint,list);
  modal('bindings','Controles',panel,[['VOLTAR',options,true],['RESTAURAR PADRÃO',()=>{
    bindings={...defaultBindings};storage.write(bindingKey,bindings);keysInMenu();keySettings('Teclas padrão restauradas.');
  }]]);
}

function pause(){
  if(phase!=='play')return;
  modal('pause','Pausado','<p>A investigação está pausada.</p>',[['RETOMAR',closeModal,true],['EVIDÊNCIAS',dossier],['OPÇÕES',options],['MENU PRINCIPAL',menu]]);
}
function credits(){
  modal('credits','Créditos',creditList(),[['VOLTAR',closeModal,true]],'CAIO MURDER ADVENTURE 1');
}
function selectMode(){
  modal('mode','Dificuldade','<p>No difícil, Caio aparece mais vezes e você tem menos tempo para fechar a porta da diretoria. Termine as cinco noites para desbloquear Livre.</p>',
    [['NORMAL',()=>startNew('normal'),true],['DIFÍCIL',()=>startNew('hard')],['VOLTAR',closeModal]]);
}
function startNew(selected='normal'){
  mode=selected;
  audio.start();closeModal();storage.del(saveKey);snapshots.splice(0);photoQueue=null;run=null;death=null;
  showMovie('opening',()=>beginNight(1));
}
function showMovie(id,onEnd){
  const source=scenes[id];
  movie={id,line:0,source,onEnd,elapsed:0,seconds:0,shot:null};
  setPhase('scene');world.enemy.visible=false;
  $('scene-label').textContent=source.title;audio.event(id==='court'||id==='office'?'ghost':'signal');
  lineOfMovie();blink();
}
function lineOfMovie(){
  const [set,speaker,words,length]=movie.source.lines[movie.line];
  if(set==='arrival'&&!tripReady&&world.ready){void prepareTrip(lineOfMovie);return;}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.querySelector('.caption-text')?.animate?.([{opacity:.24},{opacity:1}],{duration:195});
  }
  movie.elapsed=0;movie.seconds=length??clamp(words.length/15+1.4,3.5,14);
  $('scene-count').textContent=String(movie.line+1).padStart(2,'0')+' / '+String(movie.source.lines.length).padStart(2,'0');
  $('next-text').textContent=movie.line===movie.source.lines.length-1?'CONTINUAR':'AVANÇAR';
  $('cinema').dataset.presence=['Ana Clara','Layan'].includes(speaker)&&/ghost|rescue/i.test(set)?'spirit':'human';
  $('speaker').textContent=speaker;$('speaker').hidden=!speaker;
  $('subtitle').textContent=words;
  movie.shot=world.makeShot(set,speaker);
  audio.speak(tr(words),preference.voice,speaker,language());
  if(set==='layanghost'||set==='anaghost')audio.event('ghost');
  if(set==='arrival')audio.tone(87,41,2.2,.14,'triangle');
  if(set==='mark')world.sync('wallPhoto',gateState());
}
function finishMovie(){
  if(!movie||loadingTrip&&!tripReady)return;
  if(movie.id==='opening'&&!tripReady&&world.ready){void prepareTrip(finishMovie);return;}
  const end=movie.onEnd;movie=null;
  if('speechSynthesis' in window)speechSynthesis.cancel();
  setPhase('play');end();
  if(phase==='play'){world.enemy.visible=run.night===4;updateTape();redrawHUD();}
}
function nextMovieLine(){
  if(!movie||loadingTrip)return;
  if(++movie.line>=movie.source.lines.length)finishMovie();else lineOfMovie();
}
function checkpoint(n){if(mode!=='free')storage.write(saveKey,{night:n,mode});}
function beginNight(n,withWake=true){
  closeModal();checkpoint(n);touchRun=false;showSprintMode();
  const [px,pz]=spawn[n], [ex,ez]=startAI[n];
  pos.set(px*CELL,0,pz*CELL);
  yaw=n===4||n===5?Math.PI:0;pitch=0;
  for(const l of world.hiding){l.open=false;l.occupied=false;l.closeAfter=0;l.leaf.rotation.y=l.rest||0;}
  run={
    tape:{on:false,raised:false,lift:0,charge:100},encounter:newEncounter(n,true),night:n,step:0,elapsed:0,torchCharge:100,stamina:100,exhausted:false,crouch:false,flashlight:true,dy:0,height:1.64,
    stunned:0,hidden:null,door:false,power:100,doorCooldown:false,camera:-1,view:{travel:0,legCycle:0,vx:0,vz:0,side:0,blend:0,roll:0,fall:0,speed:0,fov:69,sprinting:false},
    ai:{x:ex*CELL,z:ez*CELL,angle:n===5?Math.PI:0,path:[],dest:null,state:n===4?'approach':'waiting',nav:0,
      grace:n===1?18:n===5?3.25:5,atGate:0,sequence:0,routing:null,local:[],speed:0},
  };
  world.renderer.toneMappingExposure=1.23*preference.brightness;
  world.finalWeapon(false);world.enemy.position.set(run.ai.x,0,run.ai.z);world.play(world.enemy,'Parado');
  if(n===2)snapshots.splice(0);
  setPhase('play');world.enemy.visible=n===4;updateTape();
  if(n===4){run.flashlight=false;run.ai.grace=7;}
  updateTorch();$('photo-action').hidden=n!==2&&n!==3;
  world.sync(mode==='free'?'free':stage()?.[0],gateState());redrawHUD();blink();
  if(mode==='free'){showToast('Explore a escola livremente.',3.5);return;}
  if(n===2&&withWake){showMovie('wake2',()=>{showToast(touchScreen.matches?'Use FOTO para registrar pistas. Consulte as evidências no menu de pausa.':key('photo')+' · Fotografar       '+key('dossier')+' · Evidências',4);});}
  else if(n===4&&withWake){showMovie('office',()=>{showToast(touchScreen.matches?'Use a porta e as câmeras para vigiar a diretoria.':key('door')+' · Porta     '+key('cameras')+' · Câmeras',4);});}
  else if(n===5&&withWake){showMovie('layan',()=>{showToast('Encontre a saída. Corra quando precisar.',4);});}
  else showToast(n===1&&touchScreen.matches?'Arraste o joystick para andar. Deslize no cenário para olhar. Destino: Secretaria.':n===1?'Primeiro destino: Secretaria. '+key('map')+' abre o mapa. '+key('interact')+' examina objetos.':'Noite '+n+' iniciada.',3.5);
}
function completeNight(){
  const finished=run.night;
  checkpoint(finished+1);
  if(finished===3){showMovie('ana',()=>beginNight(4));return;}
  blink();
  modal('transition','Noite '+String(finished).padStart(2,'0')+' concluída',
    '<p>'+['','O caderno conecta Caio ao símbolo da parede.','As três evidências foram registradas.','','Você sobreviveu à diretoria.'][finished]+'</p>',
    [['INICIAR NOITE '+String(finished+1).padStart(2,'0'),()=>beginNight(finished+1),true]],'INQUÉRITO CADI');
}
function advance(){
  run.step++;
  world.sync(mode==='free'?'free':stage()?.[0],gateState());
  audio.event('clue');
  if(!stage())completeNight();else redrawHUD();
}
function redrawHUD(){
  if(!run)return;
  const current=stage();
  $('night-label').textContent=mode==='free'?'LIVRE':(mode==='hard'?'DIFÍCIL · ':'')+'NOITE '+String(run.night).padStart(2,'0')+' / 05';
  $('objective').hidden=!current;
  $('objective-progress').textContent=current?'OBJETIVO '+String(run.step+1).padStart(2,'0')+' / '+String(nights[run.night].stages.length).padStart(2,'0'):'OBJETIVO ATUAL';
  $('objective-text').textContent=current?.[1]||'';
  $('objective-room').textContent=current?'DESTINO · '+(current[0]==='exit'?'Saída principal':zones[current[2]]):'';
  drawMap();
  $('hud').classList.toggle('office-mode',run.night===4);
  $('office').hidden=run.night!==4;
  $('stamina-wrap').hidden=run.night===4;
  $('stamina').value=run.stamina;
  $('danger').hidden=run.ai.state!=='chase'||!!run.hidden||run.night===4;
  const doorKey=document.createElement('kbd');doorKey.textContent=key('door');
  $('door-control').replaceChildren(doorKey,document.createTextNode(run.door?' ABRIR PORTA':' FECHAR PORTA'));
  $('door-control').setAttribute('aria-pressed',String(run.door));
  $('door-control').disabled=run.doorCooldown;
  $('camera-control').setAttribute('aria-pressed',String(run.camera>=0));
  $('camera-list').hidden=run.camera<0;
  $('camera-label').hidden=run.camera<0;
  $('camera-label').textContent=run.camera<0?'':String(run.camera+1).padStart(2,'0')+' / '+security[run.camera][0];
  $('hud').classList.toggle('cctv',run.camera>=0);
}

function goodPosition(x,z,r,closed,height=0){
  if(!safePoint(x,z,r,closed))return false;
  return !nav.occupied(x,z,r,height);
}
function playerTick(dt,closed){
  const view=run.view;
  if(run.hidden&&tickLocker(run.hidden,dt)){
    run.hidden=null;showToast('Você saiu do armário.',1.4);
  }
  if(run.night===4||run.hidden||run.stunned>0){
    view.speed=view.vx=view.vz=view.side=0;view.sprinting=false;
    run.stunned=Math.max(0,run.stunned-dt);
    return;
  }
  const f=Number(pressed('forward'))-Number(pressed('back'))+stick.y;
  const s=Number(pressed('right'))-Number(pressed('left'))+stick.x;
  const moving=f!==0||s!==0,oldX=pos.x,oldZ=pos.z;
  const wantsSprint=pressed('sprint')||touchRun;
  const sprint=moving&&wantsSprint&&!run.exhausted&&run.stamina>0;
  if(sprint&&run.crouch)run.crouch=false;
  const speed=sprint?6.32:run.crouch?1.58:2.91;
  if(sprint){
    run.stamina=Math.max(0,run.stamina-13*dt);
    if(run.stamina===0)run.exhausted=true;
  }else{
    run.stamina=Math.min(100,run.stamina+17*dt);
    if(run.stamina>=34)run.exhausted=false;
  }
  // Integrate the damped velocity over the frame so a turn or a short tap feels
  // the same at different refresh rates. Wall contact cancels only the blocked axis.
  const length=Math.max(1,Math.hypot(f,s)),cos=Math.cos(yaw),sin=Math.sin(yaw);
  const tx=(s*cos-f*sin)*speed/length,tz=(-f*cos-s*sin)*speed/length;
  const rate=moving?(sprint?8.5:13):24,decay=Math.exp(-rate*dt);
  const dx=tx*dt+(view.vx-tx)*(1-decay)/rate,dz=tz*dt+(view.vz-tz)*(1-decay)/rate;
  view.vx=tx+(view.vx-tx)*decay;view.vz=tz+(view.vz-tz)*decay;
  if(goodPosition(pos.x+dx,pos.z,.235,closed,pos.y))pos.x+=dx;else view.vx=0;
  if(goodPosition(pos.x,pos.z+dz,.235,closed,pos.y))pos.z+=dz;else view.vz=0;
  if(!moving&&Math.hypot(view.vx,view.vz)<.025)view.vx=view.vz=0;
  const mx=pos.x-oldX,mz=pos.z-oldZ,distance=Math.hypot(mx,mz);
  view.speed=dt>0?distance/dt:0;view.sprinting=sprint&&distance>.0001;
  const side=distance>.001?(mx*cos-mz*sin)/distance:0;
  view.side+=(side-view.side)*(1-Math.exp(-12*dt));
  if(distance>.0001&&pos.y<.06&&run.dy<=0){
    const previous=view.travel,stepLength=sprint?3.12:run.crouch?1.28:2.08;
    const cycles=distance/stepLength;
    view.travel+=cycles;
    view.legCycle+=(-mx*sin-mz*cos<-.32*distance?-cycles:cycles);
    if(Math.floor(view.travel*2)!==Math.floor(previous*2))audio.event(run.crouch?'softStep':'step');
  }
  if(pos.y>0||run.dy>0){
    run.dy-=10.5*dt;pos.y+=run.dy*dt;
    if(pos.y<0){view.fall=clamp(-run.dy*.017,0,.085);pos.y=0;run.dy=0;audio.event('step');}
  }
  const targetH=run.crouch?1.06:1.64;
  run.height+=(targetH-run.height)*(1-Math.exp(-12*dt));
}
function stepAI(a,target,dt,speed,closed){
  const distTo=Math.hypot(target[0]-a.x,target[1]-a.z);
  if(distTo<.13)return false;
  const [tx,tz]=tile(...target);
  a.nav-=dt;
  const pathKey=tx+':'+tz;
  if(a.routing!==pathKey){a.local=[];a.nav=0;}
  if(a.nav<=0){
    a.path=route(tile(a.x,a.z),[tx,tz],closed);a.routing=pathKey;a.nav=.83;
  }
  const near=p=>Math.hypot(p[0]-a.x,p[1]-a.z);
  while(a.local.length&&near(a.local[0])<.12)a.local.shift();
  while(a.path.length&&near(a.path[0].map(v=>v*CELL))<.34)a.path.shift();
  let next=a.local[0];
  if(!next){
    const way=a.path.slice(0,4).map(c=>c.map(v=>v*CELL));
    if(distTo<5*CELL)way.push(target);
    for(let i=way.length-1;i>=0;i--){
      if(nav.clear(a.x,a.z,...way[i],closed)){next=way[i];break;}
    }
    if(!next){
      if(a.retry>0){a.retry-=dt;return false;}
      const aim=way[Math.min(1,way.length-1)]||target;
      a.local=nav.detour(a.x,a.z,...aim,closed);next=a.local[0];
      if(!next){a.retry=.40;return false;}
    }
  }
  const dx=next[0]-a.x,dz=next[1]-a.z,len=Math.hypot(dx,dz);
  if(len<.0001)return false;
  const angle=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(angle-a.angle),Math.cos(angle-a.angle));
  a.angle+=delta*(1-Math.exp(-dt*8.5));
  a.speed+=(speed-a.speed)*(1-Math.exp(-dt*5));
  const distance=Math.min(len,a.speed*dt*(1-.38*Math.min(1,Math.abs(delta)/Math.PI)));
  const nx=a.x+dx/len*distance,nz=a.z+dz/len*distance;
  if((run.night!==4&&!clearForSuit(nx,nz))||!nav.clear(a.x,a.z,nx,nz,closed)){a.local=[];a.nav=0;return false;}
  a.x=nx;a.z=nz;return distance>.0001;
}
function tickOffice(dt,closed){
  const a=run.ai;
  run.power=clamp(run.power+(run.door?-5.8:run.camera>=0?1.3:3.05)*dt,0,100);
  if(run.power===0&&run.door){
    run.door=false;run.doorCooldown=true;audio.event('door');showToast('Energia esgotada. A porta abriu.');
    world.sync(mode==='free'?'free':stage()?.[0],gateState());redrawHUD();
  }
  if(run.doorCooldown&&run.power>=28){run.doorCooldown=false;redrawHUD();}
  const remain=Math.max(0,nights[4].duration-run.elapsed);
  $('timer').textContent=String(Math.floor(Math.ceil(remain)/60)).padStart(2,'0')+':'+String(Math.ceil(remain)%60).padStart(2,'0');
  $('power').value=run.power;
  if(remain<=0){completeNight();return false;}
  if(a.grace>0){a.grace-=dt;return false;}
  const target=(a.state==='retreat'?officeRetreat[a.sequence%officeRetreat.length]:officeApproach).map(v=>v*CELL);
  if(Math.hypot(target[0]-a.x,target[1]-a.z)<.35){
    if(a.state==='retreat'){a.state='approach';a.grace=2.5+Math.random()*2.3;a.atGate=0;a.nav=0;return false;}
    a.atGate+=dt;
    if(a.atGate<dt*1.1){audio.event('heavy');audio.event('pursuit');}
    if(a.atGate>1.05&&run.door){
      audio.event('door');a.state='retreat';a.sequence++;a.nav=0;return false;
    }
    if(a.atGate>(mode==='hard'?1.28:1.62)&&!run.door){capture(false);return false;}
    return false;
  }
  return stepAI(a,target,dt,a.state==='retreat'?4.65:pursuit[4].speed*(mode==='hard'?1.23:1),closed);
}
function animatePursuit(a,oldX,oldZ,oldAngle,moving,dt){
  world.enemy.position.set(a.x,groundY(a.x,a.z),a.z);world.enemy.rotation.y=a.angle;
  const speed=Math.hypot(a.x-oldX,a.z-oldZ)/Math.max(dt,.001);
  if(!moving)a.speed*=Math.exp(-dt*7);
  world.play(world.enemy,moving?(speed>3.05?'Correndo':'Andando'):'Parado',false,{speed,turn:(a.angle-oldAngle)/Math.max(.001,dt)});
}
function tickAI(dt,closed,elapsed=dt){
  const a=run.ai,e=run.encounter;
  if(run.night===4){
    const x=a.x,z=a.z,angle=a.angle;
    const moving=tickOffice(dt,closed);
    if(phase==='play')animatePursuit(a,x,z,angle,moving,dt);
    return;
  }
  if(e.phase==='waiting'){
    world.enemy.visible=false;
    if(run.hidden||pos.y>.18)return;
    e.remaining-=elapsed*(mode==='hard'?1.48:1);
    if(e.remaining>0)return;
    let kind=encounterKind(run.night);
    if(kind==='eyes'||kind==='crossing'){
      const path=cornerSighting(pos,yaw,pitch,CELL,(x,z)=>zoneAt(x,z)==='hall',
        (x,z)=>lineClear(pos.x,pos.z,x,z,closed)&&nav.clear(pos.x,pos.z,x,z,closed,true,run.height),
        (x,z,ex,ez)=>nav.clear(x,z,ex,ez,closed),(x,z)=>!lineClear(pos.x,pos.z,x,z,closed));
      if(path){
        Object.assign(e,{phase:'corner',path,kind,age:0,hold:kind==='eyes'?.42:.27});
        a.state='sighting';a.x=path.x;a.z=path.z;
        world.enemy.visible=kind==='crossing';
        if(kind==='crossing'){world.enemy.position.set(path.x,groundY(path.x,path.z),path.z);world.enemy.rotation.y=Math.atan2(path.ex-path.x,path.ez-path.z);world.play(world.enemy,'Parado');audio.event('softStep');}
        return;
      }
      kind='watch';
    }
    const spot=apparitionSpot(pos,yaw,pitch,kind,(x,z)=>goodPosition(x,z,caioRadius,closed)&&clearForSuit(x,z)&&zoneAt(x,z)===zoneAt(pos.x,pos.z),
      (x,z)=>Math.abs(groundY(x,z)-groundY(pos.x,pos.z))<.75&&nav.clear(pos.x,pos.z,x,z,closed,true,run.height));
    if(!spot){e.remaining=1.1+Math.random()*1.2;return;}
    [a.x,a.z]=spot;a.angle=Math.atan2(pos.x-a.x,pos.z-a.z);
    a.speed=0;a.nav=0;a.local=[];a.routing=null;a.retry=0;
    e.phase='visible';e.kind=kind;e.age=0;
    e.remaining=kind==='rush'?.32:kind==='startle'?.24:kind==='wave'?.84:.52;
    a.state=kind==='rush'?'chase':'sighting';
    world.enemy.position.set(a.x,groundY(a.x,a.z),a.z);world.enemy.rotation.y=a.angle;world.enemy.visible=true;
    world.play(world.enemy,kind==='startle'?'Bote':kind==='wave'?'Acenando':'Parado',kind==='startle');
    audio.event(kind==='startle'?'shock':kind==='rush'?'pursuit':'ghost');
    audio.mood(kind==='rush'?1:0);
    return;
  }
  e.age+=elapsed;
  if(e.phase==='corner'){
    const {path,kind}=e,d=Math.hypot(pos.x-path.x,pos.z-path.z);
    if(d<4.8)e.hold=Math.min(e.hold,e.age);
    const t=T.MathUtils.smoothstep(e.age,e.hold,e.hold+(kind==='eyes'?.45:.61));
    const x=T.MathUtils.lerp(path.x,path.ex,t),z=T.MathUtils.lerp(path.z,path.ez,t);
    a.x=x;a.z=z;
    if(kind==='eyes'){
      const opacity=T.MathUtils.smoothstep(e.age,0,.16)*(1-T.MathUtils.smoothstep(t,.85,1));
      world.spectralEyes?.(x,z,Math.atan2(pos.x-x,pos.z-z),opacity,2.84-.17*t);
    }else{
      if(t>0)world.play(world.enemy,'Andando');
      world.enemy.position.set(x,groundY(x,z),z);world.enemy.rotation.y=Math.atan2(path.ex-path.x,path.ez-path.z);
    }
    if(t>=1||run.hidden||d<2.9){
      world.spectralEyes?.();world.enemy.visible=false;a.state='waiting';run.encounter=newEncounter(run.night);
    }
    return;
  }
  if(e.phase==='blackout'){
    e.light=powerFailure(e,motionPreference.matches);
    if(e.age>=.22)world.enemy.visible=false;
    if(e.age>=e.blackout+.72){run.encounter=newEncounter(run.night);a.state='waiting';world.play(world.enemy,'Parado');audio.event('latch');}
    return;
  }
  // A rush is a brief apparition. Only the office defense can end an attempt.
  if(e.kind==='rush'&&e.age<e.remaining&&!run.hidden){
    const x=a.x,z=a.z,angle=a.angle;
    if(zoneAt(a.x,a.z)!==zoneAt(pos.x,pos.z)||!nav.clear(a.x,a.z,pos.x,pos.z,closed,true,run.height))e.remaining=0;
    else if(Math.hypot(pos.x-a.x,pos.z-a.z)<pursuit[run.night].reach)e.remaining=0;
    else{
      const moving=stepAI(a,[pos.x,pos.z],dt,pursuit[run.night].speed*(mode==='hard'?1.23:1),closed);
      animatePursuit(a,x,z,angle,moving,dt);
    }
  }
  if(e.age>=e.remaining||run.hidden){
    world.enemy.visible=false;e.phase='blackout';e.blackout=1.35+Math.random()*.9;e.age=0;a.state='waiting';
    audio.mood(0);audio.event('breaker');
  }
}

function testAim(point,maxDist,threshold=0.75,checkWalls=true){
  const origin=eye.set(pos.x,groundY(pos.x,pos.z)+pos.y+run.height,pos.z);
  const delta=point.clone().sub(origin),length=delta.length();
  if(length>maxDist||length<.10||direction().dot(delta.normalize())<threshold)return false;
  return !checkWalls||lineClear(pos.x,pos.z,point.x,point.z,gateState());
}
function currentTarget(){
  const key=stage()?.[0],c=clues[key];
  if(['anaBook','notebook','notes3'].includes(key)||mode==='free'){
    let best=null,score=-Infinity;
    const choices=journals.map(entry=>({entry,point:world.p(...entry.at,entry.y+.017)}));
    if(c)choices.push({key,c,point:world.p(...c.at,c.y)});
    for(const item of choices){
      if(!testAim(item.point,2.85,.87))continue;
      const delta=item.point.clone().sub(eye),dist=delta.length();
      const rank=direction().dot(delta.normalize())-.027*dist;
      if(rank>score){score=rank;best={...item,aimed:true,photo:false};}
    }
    if(best)return best;
    if(mode==='free')return null;
  }
  if(!c||c.kind==='trigger')return null;
  const photo=key.endsWith('Photo');
  const point=key==='wallPhoto'?world.props.wallPhoto.position.clone():world.p(...c.at,c.y);
  const aimed=testAim(point,photo?5.3:c.kind==='door'?3.5:2.9,photo?.976:.69,c.kind!=='door');
  return {key,c,point,photo,aimed};
}
function closestLocker(){
  if(pos.y>.1)return null;
  let best=null,range=2.05;
  for(const l of world.hiding){
    const rx=pos.x-l.front.x,rz=pos.z-l.front.z;
    if(rx*Math.sin(l.group.rotation.y)+rz*Math.cos(l.group.rotation.y)<.06)continue;
    const dist=Math.hypot(rx,rz);
    if(dist<range&&testAim(l.front,2.3,.63)){range=dist;best=l;}
  }
  return best;
}
function hintTick(){
  $('hud').classList.toggle('inside-locker',!!run.hidden);
  const prompt=$('hint');
  const reticle=$('reticle');
  reticle.classList.remove('photo-ready');
  let hint='';
  if(run.hidden)hint=run.hidden.phase==='inside'?controlName('interact')+'  ·  Sair do armário':'';
  else if(run.stunned>0)hint='';
  else if(run.night===4){
    if(run.ai.atGate>.15&&!run.door)hint='CAIO ESTÁ NA PORTA  ·  '+(touchScreen.matches?'TOQUE EM FECHAR PORTA':key('door')+' PARA FECHAR');
  }else{
    const t=currentTarget();
    if(t?.aimed){
      hint=t.photo?controlName('photo')+'  ·  Fotografar evidência':controlName('interact')+'  ·  '+(t.entry?'Examinar caderno':hints[t.key]);
      if(t.photo)reticle.classList.add('photo-ready');
    }else if(closestLocker())hint=controlName('interact')+'  ·  Esconder no armário';
    else if(t?.photo&&zoneAt(pos.x,pos.z)===stage()[2])hint='Enquadre a evidência com a mira e pressione '+controlName('photo');
  }
  prompt.hidden=!hint;if(hint&&prompt.textContent!==hint)prompt.textContent=hint;
}
function dossier(){
  const fragment=document.createDocumentFragment();
  if(!snapshots.length){
    const p=document.createElement('p');p.textContent='Nenhuma foto nesta sessão. Na noite 2, aponte a mira para a evidência e pressione '+controlName('photo')+'.';
    fragment.append(p);
  }
  for(const item of snapshots){
    const f=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption');
    img.src=item.url;img.alt=item.label;cap.textContent=item.label;f.append(img,cap);fragment.append(f);
  }
  modal('dossier','Evidências',fragment,[['VOLTAR',closeModal,true]]);
}
function photo(){
  if(phase!=='play'||modalKind||run.hidden||run.stunned>0)return;
  const t=currentTarget();
  if(!t?.photo){showToast('Nenhuma evidência fotográfica neste objetivo.');return;}
  if(!t.aimed){showToast('Aproxime-se e enquadre a evidência.');return;}
  if(photoQueue)return;
  useCue();photoQueue=t;
}
function savePhoto(){
  if(!photoQueue)return;
  const t=photoQueue;photoQueue=null;
  if(run.encounter.light<.25){showToast('Sem luz para registrar a evidência.');return;}
  const source=world.renderer.domElement;
  const output=document.createElement('canvas');output.width=440;output.height=Math.round(440*source.height/source.width);
  const ctx=output.getContext('2d');
  if(run.tape.on)ctx.filter=infraredFilter;
  ctx.drawImage(source,0,0,output.width,output.height);
  if(run.tape.on){
    ctx.filter='none';ctx.font='13px monospace';ctx.fillStyle='#d7eacb';
    ctx.fillText('HI8  IR   '+tapeTime(run.elapsed),12,output.height-12);
  }
  snapshots.push({label:t.c.label,url:output.toDataURL('image/jpeg',.76)});
  audio.event('shutter');blink();
  showToast('Evidência registrada  ·  '+(touchScreen.matches?'Consulte o menu de pausa':key('dossier')+' abre o arquivo'));
  advance();
}
function password(){
  const form=document.createElement('form');
  const desc=document.createElement('p');desc.textContent='Identifique quem escreveu os bilhetes para acessar o registro da secretaria.';
  const input=document.createElement('input');input.type='text';input.autocomplete='off';input.placeholder='NOME COMPLETO';input.maxLength=44;input.setAttribute('aria-label','Senha');
  const feedback=document.createElement('p');feedback.setAttribute('role','status');
  const submit=()=>{
    const value=input.value.trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
    if(value==='ANA CLARA'){closeModal();advance();}
    else{feedback.textContent='Acesso negado. Confira as pistas do caderno e dos bilhetes.';audio.event('signal');}
  };
  form.append(desc,input,feedback);form.onsubmit=e=>{e.preventDefault();submit();};
  modal('password','Terminal da secretaria',form,[['CONFIRMAR',submit,true],['VOLTAR',closeModal]]);
}
function useCue(){
  world?.use?.();
  const reticle=$('reticle');
  if(reticle&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    reticle.animate?.([{scale:'1'},{scale:'1.65',opacity:.48},{scale:'1',opacity:1}],{duration:230});
  }
}
function readClue(key){
  useCue();
  if(key==='terminal'){password();return;}
  if(key==='exit'){capture(true);return;}
  if(key==='classGate'||key==='layanGate'){
    audio.event('door');showToast('Porta destrancada.');advance();return;
  }
  if(key==='classKey'||key==='layanKey'){
    showToast(key==='classKey'?'Chave da sala 19 recolhida.':'Chave da sala do Layan recolhida.');advance();return;
  }
  const data={
    note1:['Bilhete da secretaria','<p>'+notes.note1+'</p>'],
    notebook:['Caderno de Caio','<p>Os desenhos são idênticos aos símbolos registrados na parede.</p><p class="clue-symbol">'+symbol+'</p>'],
    notes3:['Dois bilhetes','<p>'+notes.notes3+'</p><hr><p>'+notes.riddle.replaceAll('\n','<br>')+'</p>'],
    anaBook:['Caderno de flamingos','<p>As atividades têm o visto dos professores. Na última página, você encontra um nome escrito à mão:</p><p><strong>Ana</strong></p>'],
  };
  const entry=data[key];if(!entry)return;
  modal('clue',entry[0],entry[1],[['GUARDAR',()=>{closeModal();advance();},true]],'EVIDÊNCIA');
}
function interact(){
  if(phase!=='play'||modalKind||run.stunned>0)return;
  if(run.hidden){
    if(run.hidden.phase==='inside'){
      run.hidden.phase='exit';run.hidden.time=0;run.hidden.locker.open=true;
      audio.event('latch');
    }
    return;
  }
  if(run.night===4){toggleDoor();return;}
  const t=currentTarget();
  if(t?.aimed){
    if(t.entry){
      const j=t.entry,en=language()==='en';useCue();
      modal('journal',j.owner,'<div class="journal-file"><img src="./assets/cadernos/'+j.art+'.webp" alt=""><div><h3>'+(en?j.enSubject:j.subject)+'</h3><p>'+(en?j.enNote:j.note)+'</p></div></div>',[['FECHAR',closeModal,true]],'CADERNO ESCOLAR');
    }else if(t.photo)photo();else readClue(t.key);
    return;
  }
  const home=closestLocker();
  if(!home)return;
  useCue();home.open=true;home.occupied=true;home.closeAfter=0;
  run.hidden=enterLocker(home,pos,run.height,yaw,pitch);
  keys.clear();stick.reset();touchRun=false;audio.event('latch');

}
function toggleDoor(){
  if(phase!=='play'||run.night!==4||modalKind)return;
  if(run.doorCooldown){showToast('A porta precisa recarregar.');return;}
  useCue();run.door=!run.door;audio.event('door');
  world.sync(mode==='free'?'free':stage()?.[0],gateState());redrawHUD();
}
function changeCamera(index){
  if(phase!=='play'||run.night!==4||modalKind)return;
  useCue();run.camera=index;if(index>=0){run.tape.on=run.tape.raised=false;run.tape.lift=0;}updateTape();
  document.querySelectorAll('#camera-list button').forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  audio.event('signal');redrawHUD();blink();
}
function toggleCameras(){changeCamera(run?.camera>=0?-1:0);}
function capture(canonical){
  if(phase!=='play')return;
  run.camera=-1;rowCapture();
  storage.del(saveKey);
  setPhase('shock');world.renderer.toneMappingExposure=1.23*preference.brightness;audio.event('heavy');
  const from=pos.clone();from.y+=groundY(pos.x,pos.z)+run.height;
  const gaze=direction().clone(),h=run.hidden;
  if(h){lockerView(h,from,gaze);h.locker.open=true;h.locker.closeAfter=0;}
  const enemy=world.enemy,axis=enemy.position.clone().sub(from);axis.y=0;
  let distance=axis.length();
  if(canonical||distance>3.1||distance<.16){axis.copy(gaze);axis.y=0;distance=1.88;}
  if(axis.lengthSq()<.001)axis.set(-Math.sin(yaw),0,-Math.cos(yaw));
  axis.normalize();
  if(!h){
    while(distance>.61&&!lineClear(from.x,from.z,from.x+axis.x*distance,from.z+axis.z*distance,gateState()))distance-=.12;
  }
  death={canonical,time:0,from,gaze,axis,distance:Math.max(.60,distance),impact:false,locker:!!h};
  enemy.visible=true;world.finalWeapon(canonical);
  enemy.position.set(from.x+axis.x*death.distance,0,from.z+axis.z*death.distance);
  enemy.position.y=groundY(enemy.position.x,enemy.position.z);
  world.turn(enemy,enemy.position,from);world.play(enemy,'Bote',true);
  if(canonical){
    death.end='Caio alcançou o policial na saída. O caso terminou dentro da escola.';
  }else death.end='Caio encontrou o policial. A tentativa foi encerrada.';
}
function rowCapture(){closeModal();$('hint').hidden=true;photoQueue=null;}
function deathScreen(){
  if(!death||phase!=='shock')return;
  if(death.canonical){
    if(mode==='hard')storage.write(rewardKey,true);
    setPhase('ending');audio.mood(0,true);snapshots.splice(0);
    creditsTick=endingSequence($('credit-roll'),$('end-title'),audio,()=>{creditsTick=null;$('replay').focus();});return;
  }
  setPhase('dead');
  modal('dead','Final ruim','<p>'+death.end+'</p>',[['REINICIAR',menu,true]],'CASO ENCERRADO');
  snapshots.splice(0);audio.mood(0,true);
}
function mapInformation(large=false){
  return {pos,heading:yaw,goal:stage(),closed:gateState(),large};
}
function drawMap(){
  if(!run||!map||touchScreen.matches||run.hidden||run.camera>=0)return;
  const location=drawSchoolMap(map,mapInformation());
  $('where').textContent=run.hidden?'ESCONDIDO · '+location:'VOCÊ · '+location;
}
function openMap(){
  if(phase!=='play'||modalKind)return;
  const pane=document.createDocumentFragment();
  const text=document.createElement('p');
  text.className='map-objective';
  text.textContent=mode==='free'?'Explore a escola livremente.':stage()?.[1]??'Aguardando a próxima noite.';
  const canvas=document.createElement('canvas');
  canvas.width=678;canvas.height=544;canvas.className='expanded-map';
  canvas.setAttribute('aria-label','Planta do CADI. A linha tracejada indica o caminho aproximado.');
  const footer=document.createElement('div');
  footer.className='map-legend';
  for(const [kind,label] of [['person','Você'],['goal','Destino'],['locked','Porta trancada'],['classes','Salas'],['common','Áreas comuns'],['admin','Administração']]){
    const item=document.createElement('span'),badge=document.createElement('i');
    badge.className=kind;item.append(badge,document.createTextNode(label));footer.append(item);
  }
  pane.append(text,canvas,footer);
  modal('map','Mapa do CADI',pane,[['VOLTAR AO JOGO',closeModal,true]],'PLANTA DA ESCOLA');
  drawSchoolMap(canvas.getContext('2d'),mapInformation(true));
}
function toggleTape(){
  if(phase!=='play'||modalKind||run.camera>=0)return;
  const tape=run.tape;
  if(!tape.raised&&tape.charge<=0){showToast('A bateria da filmadora acabou.');return;}
  tape.raised=!tape.raised;audio.event('cameraGrip');updateTape();
}
function updateTape(){
  const tape=run.tape,on=tape.on&&phase==='play'&&run.camera<0;
  const frame=$('tape-frame');
  document.body.classList.toggle('tape-on',on);
  if(frame.hidden===on)frame.hidden=$('tape-image').hidden=!on;
  const button=$('ir-toggle');button.disabled=run.camera>=0||tape.charge<=0;
  if(button.getAttribute('aria-pressed')!==String(tape.raised))button.setAttribute('aria-pressed',String(tape.raised));
  const fault=on?tape.fault||'':'';
  if($('tape-image').dataset.fault!==fault)$('tape-image').dataset.fault=fault;
  if(on){
    const pct=Math.ceil(tape.charge),label=pct+'%';
    if($('tape-charge').textContent!==label){$('tape-charge').textContent=label;$('tape-cells').style.width=label;}
    frame.classList.toggle('low-charge',pct<=20);
    const time=tapeTime(run.elapsed);
    if($('tape-clock').textContent!==time)$('tape-clock').textContent=time;
  }
}
function updateTorch(){
  const pct=Math.ceil(run.torchCharge),status=$('torch-charge'),button=$('touch-light');
  if(status.textContent!==pct+'%')status.textContent=pct+'%';
  if(button.disabled!==(pct===0))button.disabled=pct===0;
  const on=String(run.flashlight);
  if(button.getAttribute('aria-pressed')!==on)button.setAttribute('aria-pressed',on);
}
function actions(name){
  if(phase!=='play'||modalKind)return;
  if(name==='nightVision'){toggleTape();return;}
  if(name==='photo'){photo();return;}
  if(name==='interact'){interact();return;}
  if(name==='light'&&!run.hidden&&run.night!==4){if(run.torchCharge<=0){showToast('A bateria da lanterna acabou.');return;}useCue();run.flashlight=!run.flashlight;updateTorch();audio.event('button');return;}
  if(run.hidden||run.night===4||run.stunned>0)return;
  if(name==='jump'&&pos.y<=.002){useCue();run.dy=4.22;audio.event('step');}
  if(name==='crouch'){run.crouch=!run.crouch;if(run.crouch)showToast('Agachado · '+controlName('crouch')+' para levantar',1.25);}
}
function moveView(dx,dy){
  if(phase!=='play'||modalKind||run.stunned>0||run.camera>=0)return;
  const optical=T.MathUtils.smoothstep(run.tape.lift,.42,.98);
  const gain=.00215*preference.sensitivity*(1-.50*optical);
  if(run.hidden){peekLocker(run.hidden,dx*gain,dy*gain);return;}
  yaw-=dx*gain;pitch=clamp(pitch-dy*gain,-1.38,1.38);
  if(run.night===4){yaw=clamp(yaw,Math.PI-1.40,Math.PI+1.40);pitch=clamp(pitch,-1.17,.55);}
}
function lookFallback(canvas){
  canvas.addEventListener('pointerdown',e=>{
    if(phase!=='play'||modalKind)return;
    if(e.button===2){photo();return;}
    if(e.pointerType==='mouse'&&!captureRequested&&!document.pointerLockElement&&typeof canvas.requestPointerLock==='function'){
      captureRequested=true;
      try{
        const requested=canvas.requestPointerLock({unadjustedMovement:true});
        requested?.catch(error=>{
          if(error.name==='NotSupportedError'&&phase==='play'&&!modalKind)canvas.requestPointerLock()?.catch(()=>{});
        });
      }catch{}
    }
    if(!document.pointerLockElement&&!drag){
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      try{canvas.setPointerCapture(e.pointerId);}catch{}
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(document.pointerLockElement||drag?.id!==e.pointerId)return;
    if(e.pointerType==='mouse'&&!(e.buttons&1)){drag=null;return;}
    moveView(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
}
let settlingLock=false;
document.addEventListener('mousemove',e=>{
  if(!world||document.pointerLockElement!==world.renderer.domElement)return;
  if(settlingLock){settlingLock=false;return;}
  const dx=e.movementX,dy=e.movementY;
  if(!Number.isFinite(dx+dy)||Math.abs(dx)>Math.max(280,innerWidth*.45)||Math.abs(dy)>Math.max(220,innerHeight*.45))return;
  moveView(dx,dy);
});
document.addEventListener('pointerlockchange',()=>{drag=null;settlingLock=!!document.pointerLockElement;if(!document.pointerLockElement){keys.clear();captureRequested=false;}});
document.addEventListener('pointerlockerror',()=>{captureRequested=true;showToast('Arraste o mouse sobre o cenário para olhar.',3);});
addEventListener('blur',()=>{drag=null;if(run)run.view.vx=run.view.vz=0;keys.clear();touchRun=false;showSprintMode();});
addEventListener('keydown',e=>{
  if(awaitingBind){
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Escape'){keySettings('Troca cancelada.');return;}
    if(!validBinding(e.code)){awaitingBind.hint.textContent='Use uma letra, uma seta, Espaço, Shift, Ctrl ou um número de 0 ou 5 a 9.';return;}
    const action=awaitingBind.action;
    bind(bindings,action,e.code);storage.write(bindingKey,bindings);keysInMenu();
    keySettings(actionLabels[action]+' · '+key(action));return;
  }
  if(e.code==='Escape'){
    if(phase==='play'){
      if(modalKind==='pause')closeModal();
      else if(modalKind==='bindings')options();
      else if(modalKind==='options')pause();
      else if(modalKind==='journal'||modalKind==='password'||modalKind==='dossier'||modalKind==='map')closeModal();
      else if(!modalKind)pause();
    }else if(phase==='menu'&&modalKind){if(modalKind==='bindings')options();else closeModal();}
    return;
  }
  if(e.target instanceof HTMLInputElement)return;
  if(phase==='scene'){
    if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();nextMovieLine();}
    return;
  }
  if(phase==='play'&&modalKind==='map'&&e.code===bindings.map){closeModal();return;}
  if(phase!=='play'||modalKind)return;
  const command=Object.keys(bindings).find(action=>bindings[action]===e.code)||
    Object.keys(alternate).find(action=>alternate[action]===e.code&&bindings[action]===defaultBindings[action]);
  if(command||['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(['interact','light','crouch','jump','photo','nightVision'].includes(command))actions(command);
  if(command==='dossier')dossier();
  if(command==='map')openMap();
  if(command==='door')toggleDoor();
  if(command==='cameras')toggleCameras();
  if(/^Digit[1-4]$/.test(e.code)&&run.camera>=0)changeCamera(Number(e.code.at(-1))-1);
});
addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerdown',()=>audio.start(),{once:true});
$('new').onclick=selectMode;
$('replay').onclick=()=>startNew(mode);$('end-menu').onclick=menu;
$('free-mode').onclick=()=>{if(storage.read(rewardKey)!==true)return;mode='free';audio.start();snapshots.splice(0);beginNight(1,false);};
$('continue').onclick=()=>{const n=storage.read(saveKey)?.night;if(n>=1&&n<=5){mode=storage.read(saveKey)?.mode==='hard'?'hard':'normal';audio.start();beginNight(n);}};
$('ir-toggle').onclick=toggleTape;
$('map-toggle').onclick=openMap;$('touch-map').onclick=openMap;
$('options').onclick=options;$('credits').onclick=credits;$('pause').onclick=pause;
$('skip').onclick=finishMovie;$('next-line').onclick=nextMovieLine;
$('door-control').onclick=toggleDoor;$('camera-control').onclick=toggleCameras;
for(let i=0;i<security.length;i++){
  const button=document.createElement('button');button.textContent='CAM '+String(i+1).padStart(2,'0');button.title=security[i][0];
  button.onclick=()=>changeCamera(i);$('camera-list').append(button);
}
for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>actions(b.dataset.action);
function showSprintMode(){
  for(const id of ['touch-run','sprint-toggle'])$(id).setAttribute('aria-pressed',String(touchRun));
}
function toggleSprint(){
  if(phase!=='play'||!run||run.night===4||run.hidden||modalKind)return;
  touchRun=!touchRun;showSprintMode();
}
$('touch-run').onclick=toggleSprint;
$('sprint-toggle').onclick=toggleSprint;

function playTick(dt,elapsed=dt){
  if(!run||mode!=='free'&&!stage())return;
  if(!modalKind){
    run.elapsed+=elapsed;
    let closed=gateState();
    playerTick(dt,closed);
    const objective=stage();
    if(objective?.[0]==='courtArea'&&zoneAt(pos.x,pos.z)==='court'){
      run.step++;world.sync(mode==='free'?'free':stage()?.[0],gateState());
      showMovie('court',()=>{showToast('Você recobrou a consciência na quadra.',3);});
      return;
    }
    if(mode!=='free')tickAI(dt,closed,elapsed);
    if(phase==='play'&&!modalKind){
      const wasOn=run.tape.on;
      moveCamcorder(run.tape,elapsed,motionPreference.matches);
      if(!wasOn&&run.tape.on)audio.event('signal');
    }
    if(phase==='play'&&!modalKind&&cameraBattery(run.tape,elapsed)){audio.event('signal');showToast('A bateria da filmadora acabou.');}
    if(phase!=='play')return;
    tapeFault(run.tape,elapsed);
    if(run.flashlight&&!run.hidden&&run.camera<0&&!run.tape.on&&run.encounter.light>.005){
      run.torchCharge=Math.max(0,run.torchCharge-elapsed*100/360);
      if(run.torchCharge===0){run.flashlight=false;showToast('A bateria da lanterna acabou.');}
      updateTorch();
    }
    hintTick();$('stamina').value=run.stamina;
    $('sprint-toggle').classList.toggle('is-running',run.view.sprinting);
    $('movement-status').textContent=run.view.sprinting?'CORRENDO':run.exhausted?'RECUPERANDO O FÔLEGO':run.crouch?'AGACHADO':'';
    $('movement-status').hidden=!$('movement-status').textContent;
    $('danger').hidden=run.ai.state!=='chase'||!!run.hidden||run.stunned>0||run.night===4;
    if(toastTime>0&&(toastTime-=dt)<=0)$('toast').hidden=true;
    mapClock-=dt;
  }
  if(mapClock<=0||firstFrame){drawMap();mapClock=.22;}
  const view=run.view,delta=modalKind?0:dt,blend=1-Math.exp(-delta*10);
  const gaitTarget=pos.y>.065?0:clamp(view.speed/2.9,0,1);
  view.blend+=(gaitTarget-view.blend)*blend;
  view.fall*=Math.exp(-delta*12.0);
  const cycle=view.travel*Math.PI*2;
  const strength=preference.cameraMotion*(run.crouch?.58:view.sprinting?1.19:1);
  const bob=Math.sin(cycle*2-.42)*.007*view.blend*strength;
  const height=run.stunned>0?.97:run.height;
  const elevation=groundY(pos.x,pos.z);
  view.ground=view.ground===undefined?elevation:T.MathUtils.damp(view.ground,elevation,18,delta);
  view.ground=clamp(view.ground,elevation-.12,elevation+.12);
  const active=eye.set(pos.x,view.ground+pos.y+height+bob-view.fall*preference.cameraMotion,pos.z);
  const angle=pitch,look=forward.set(-Math.sin(yaw)*Math.cos(angle),Math.sin(angle),-Math.cos(yaw)*Math.cos(angle));
  view.roll=0;
  view.fov+=((view.sprinting?71.4:run.crouch?67.9:69)-view.fov)*delta*4.6;
  const playerPose=run.hidden?null:{pos:elevation?new T.Vector3(pos.x,pos.y+elevation,pos.z):pos,face:yaw+Math.PI,motion:view.speed,step:view.legCycle,side:view.side,run:view.sprinting,
    lower:clamp(1.64-height,0,.57)*.76,air:clamp(pos.y,0,1),time:run.elapsed,stride:view.blend,roll:view.roll,fov:view.fov};
  if(run.hidden)lockerView(run.hidden,active,look);
  view.adaptation=T.MathUtils.damp(view.adaptation||0,run.hidden?.phase==='inside'?1:0,2.8,delta);
  updateTape();
  const voltage=run.encounter.light;
  $('power-cut').style.opacity=String(1-voltage);
  world.renderer.toneMappingExposure=1.23*preference.brightness*(1+.59*view.adaptation)*(run.tape.on?2.15:1);
  world.render(active,look,run.flashlight&&!run.hidden,modalKind?0:dt,null,0,run.camera,run.hidden?.34:1,playerPose,false,run.tape.on,voltage,run.tape.lift);
  if(!modalKind)savePhoto();
}
function frame(now){
  const elapsed=rafPrevious&&!document.hidden?Math.min(.28,(now-rafPrevious)/1000):0;
  const dt=Math.min(.062,elapsed);
  rafPrevious=now;clock+=dt;
  requestAnimationFrame(frame);
  if(document.hidden||loadingTrip||modalKind)return;
  if(phase==='ending'){creditsTick?.(elapsed);return;}
  if(phase==='menu'){audio.mood(0,true);return;}
  if(phase==='scene'&&movie){
    movie.elapsed+=dt;
    world.render(eye,direction(),false,dt,movie.shot,movie.elapsed);
    if(movie.shot.lunge&&movie.elapsed>=3.28&&movie.elapsed-dt<3.28){audio.event('shock');blink(true);}
    if(movie.elapsed>=movie.seconds)nextMovieLine();
    return;
  }
  if(phase==='play'){playTick(dt,elapsed);firstFrame=false;return;}
  if(phase==='shock'&&death){
    death.time+=elapsed;
    const {time:t,from,gaze,axis}=death,enemy=world.enemy;
    const brace=T.MathUtils.smoothstep(t,0,.10),lunge=T.MathUtils.smoothstep(t,.08,.21);
    const pull=death.locker?.46*lunge:0;
    const contact=Math.min(1.31,death.distance)+pull;
    const distance=T.MathUtils.lerp(death.distance,contact,lunge);
    enemy.position.set(from.x+axis.x*distance,0,from.z+axis.z*distance);
    enemy.position.y=groundY(enemy.position.x,enemy.position.z);
    world.turn(enemy,enemy.position,from);
    const kick=lunge*Math.exp(-Math.max(0,t-.55)*7.5)*preference.cameraMotion;
    eye.copy(from).addScaledVector(axis,pull);eye.y+=.036*brace-.085*lunge+.032*kick;
    const face=world.facePoint(enemy,facing);
    const desired=face.sub(eye).normalize(),startYaw=Math.atan2(gaze.x,gaze.z),targetYaw=Math.atan2(desired.x,desired.z);
    const turn=T.MathUtils.smoothstep(t,0,.15);
    const horizontal=startYaw+Math.atan2(Math.sin(targetYaw-startYaw),Math.cos(targetYaw-startYaw))*turn;
    const tilt=T.MathUtils.lerp(Math.asin(clamp(gaze.y,-1,1)),Math.asin(clamp(desired.y,-1,1)),turn)+.025*kick;
    const look=forward.set(Math.sin(horizontal)*Math.cos(tilt),Math.sin(tilt),Math.cos(horizontal)*Math.cos(tilt));
    if(!death.impact&&t>=.14){death.impact=true;audio.event('shock');}
    world.render(eye,look,true,dt,null,0,-1,1.55,null,true);
    if(t>=.33){enemy.visible=false;world.render(eye,look,false,0,null);deathScreen();}
  }
}

adjustMenu();
keysInMenu();
try{
  loadProgress(1,'Preparando o CADI');
  const assembled=buildWorld($('world'),preference.quality,value=>loadProgress(value,'Preparando o CADI'));
  world=assembled?.then?await assembled:assembled;
  if(world.ready){loadProgress(92,'Carregando o traje de Caio');await world.ready;loadProgress(100,'Preparando o CADI');await paint();}
  $('loading').hidden=true;
  nav=makeNavigation(world.obstacles,caioRadius);
  world.renderer.toneMappingExposure=1.23*preference.brightness;
  lookFallback(world.renderer.domElement);
  requestAnimationFrame(frame);
}catch(error){
  $('loading').hidden=true;console.error(error);
  $('fatal').hidden=false;
  $('fatal').textContent='O navegador não conseguiu iniciar o 3D. Use um navegador atualizado com WebGL 2 ativado.';
  $('new').disabled=true;$('continue').disabled=true;
}

document.addEventListener('click',event=>{
  const button=event.target.closest?.('button');
  if(!button||button.disabled||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  button.animate?.([{filter:'brightness(.85)'},{filter:'brightness(1.20)'},{filter:'brightness(1)'}],{duration:165});
},true);

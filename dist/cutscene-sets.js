import {age} from './patina.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {surface} from './graphics.js';

const geometry=new RoundedBoxGeometry(1,1,1,1,.10);
const cylinder=new T.CylinderGeometry(.5,.5,1,12);
const pebble=new T.DodecahedronGeometry(.5,0);
const mat=(c,extras={})=>new T.MeshStandardMaterial({color:c,roughness:.87,...extras});
const seedRand=initial=>{
  let s=initial;return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
};
function layer(host,material,x,y,z,w,h,d,rotation=0,form=geometry){
  const mesh=new T.Mesh(form,material);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=rotation;
  mesh.receiveShadow=!material.transparent;mesh.castShadow=!material.transparent;
  host.add(mesh);return mesh;
}
function notice(p,text,x,y,z,{width=1.1,height=.66,header='CADI',tone='#98877a'}={}){
  const cv=document.createElement('canvas');cv.width=512;cv.height=360;
  const c=cv.getContext('2d');c.fillStyle=tone;c.fillRect(0,0,512,360);
  c.fillStyle='#202829';c.fillRect(16,16,480,64);c.fillStyle='#e6dccc';c.font='bold 31px monospace';c.fillText(header,34,58);
  c.fillStyle='#252c29';c.font='bold 28px Georgia,serif';c.fillText(text,32,129,444);
  for(let row=0;row<7;row++)for(let k=0;k<5;k++)c.fillRect(32+k*89,168+row*22,66-(k*7+row*8)%22,2);
  age(c,text.length*73);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:tex,roughness:.95,side:T.DoubleSide}));
  board.position.set(x,y,z);board.receiveShadow=true;p.add(board);
}
export function enrichCutscenes(sets){
  const wood=surface(mat(0xd1c6af),'veneer',{bump:.48,rough:.86});
  const metal=surface(mat(0x747c7b),'rust',{bump:.76,metal:.63,rough:.75});
  const plaster=surface(mat(0x7b7b70),'concrete',{bump:.92,rough:.95});
  const concrete=surface(mat(0x5d6560),'concrete',{bump:1.2});
  const brick=surface(mat(0x8a7964),'brick',{bump:.92});
  const green=surface(mat(0x527169),'concrete',{bump:.70,rough:.79});
  const glass=new T.MeshPhysicalMaterial({color:0x475661,transparent:true,opacity:.47,metalness:.62,roughness:.19,depthWrite:false,clearcoat:.92});
  const black=mat(0x252b29),paper=mat(0xa6a18d),tan=mat(0x857863),copper=mat(0x79634a,{metalness:.44,roughness:.62});
  const circuit=new T.MeshBasicMaterial({color:0x466255}),bulb=new T.MeshBasicMaterial({color:0xaea689});
  const rng=seedRand(1214), police=sets.police, bedroom=sets.bedroom, circus=sets.circus;
  // Police office as a layered set, lit warmer than the gameplay corridors.
  layer(police,plaster,0,1.86,-3.66,11.72,3.41,.12);
  layer(police,green,0,.44,-3.565,11.76,.87,.081);
  layer(police,metal,0,.895,-3.508,11.76,.065,.10);
  layer(police,black,0,.098,-3.507,11.76,.19,.10);
  for(const side of [-1,1]){
    const x=side*3.68;
    layer(police,wood,x,1.595,-3.38,1.50,2.16,.39);
    for(const y of [.77,1.23,1.69,2.15]){
      layer(police,metal,x,y,-3.15,1.38,.393,.085);
      layer(police,copper,x,y+.081,-3.094,.26,.039,.067);
      layer(police,paper,x-.35,y+.070,-3.087,.23,.079,.024);
    }
  }
  notice(police,'REGISTRO DE OCORRÊNCIAS',-.36,2.02,-3.46,{header:'POLÍCIA CIVIL',width:1.38,height:.76,tone:'#a29478'});
  layer(police,wood,-.36,2.02,-3.51,1.51,.87,.09);
  layer(police,wood,0,.877,-.49,3.24,.13,1.35);
  layer(police,metal,-.99,.43,-.55,.61,.76,1.10);
  for(const y of [.24,.47,.68]){
    layer(police,green,-.99,y,-.001,.55,.188,.037);
    layer(police,copper,-.99,y,.032,.164,.038,.034);
  }
  const deskCam=-.93;
  layer(police,black,deskCam,1.117,-.83,.45,.39,.34,.19);
  layer(police,green,deskCam,1.112,-.643,.374,.301,.04,.19);
  layer(police,circuit,deskCam,1.117,-.606,.309,.237,.018,.19);
  layer(police,black,deskCam,.969,-.412,.38,.052,.139,.10);
  for(let i=0;i<4;i++)layer(police,paper,.28+i*.028,.951+i*.014,-.31+i*.011,.437,.012,.339,i*.107-.16);
  layer(police,green,.893,.957,-.72,.19,.079,.19);
  layer(police,black,.893,1.005,-.72,.085,.128,.085,0,cylinder);
  layer(police,metal,.951,1.137,-.70,.045,.274,.045,0,cylinder).rotation.z=-.24;
  layer(police,metal,1.012,1.279,-.700,.214,.098,.183,0,cylinder);
  layer(police,bulb,1.015,1.238,-.700,.161,.015,.159,0,cylinder);
  const deskLight=new T.PointLight(0xf2c58d,14,3.0,2);deskLight.position.set(1.01,1.23,-.66);police.add(deskLight);
  for(const z of [.94,-1.40]){
    layer(police,black,.09,.445,z,.53,.12,.51);
    layer(police,green,.09,.762,z+(z>0?.207:-.207),.52,.49,.069);
    for(let i=0;i<4;i++)layer(police,metal,.09+(i<2?-.17:.17),.237,z+(i%2?.17:-.17),.052,.448,.052);
  }
  // Side walls in the two reverse angles. Slats cast thin bands over blue window glass.
  const nocturne=new T.TextureLoader().load('./assets/campus/night.webp');nocturne.colorSpace=T.SRGBColorSpace;
  const dusk=new T.MeshBasicMaterial({map:nocturne,color:0xb5ccec,side:T.DoubleSide});
  for(const side of [-1,1]){
    layer(police,plaster,side*5.76,1.78,0,.083,3.53,7.62);
    layer(police,green,side*5.685,.546,0,.074,1.07,7.60);
    layer(police,wood,side*5.64,1.099,0,.077,.058,7.62);
    layer(police,black,side*5.64,1.94,1.66,.094,1.53,2.35);
    layer(police,dusk,side*5.56,1.94,1.66,2.19,1.37,1,-side*Math.PI/2,new T.PlaneGeometry(1,1));
    for(let k=0;k<14;k++){
      const blade=layer(police,metal,side*5.50,1.34+k*.093,1.66,.087,.024,2.21);
      blade.rotation.z=side*(.46+.19*Math.sin(1.35*k));
    }
    for(const z of [.67,1.66,2.65])layer(police,black,side*5.46,1.93,z,.02,1.37,.018);
    layer(police,wood,side*5.48,1.21,1.66,.41,.061,2.41);
    layer(police,wood,side*5.62,1.98,3.255,.084,1.18,.91);
    const report=new T.Group();report.position.set(side*5.561,1.98,3.255);report.rotation.y=-side*Math.PI/2;police.add(report);
    notice(report,'INQUÉRITO 019',0,0,0,{width:.78,height:1.05,header:'ITABUNA'});
  }
  // Bedroom, with individual layers for the window, wall trim, mattress and books.
  layer(bedroom,plaster,0,1.65,-3.65,11.81,3.31,.118);
  layer(bedroom,wood,0,.092,-3.56,11.76,.18,.085);
  layer(bedroom,black,-1.63,1.925,-3.528,2.22,1.50,.07);
  layer(bedroom,glass,-1.63,1.925,-3.475,2.08,1.353,.032);
  for(const x of [-2.71,-1.63,-.55])layer(bedroom,wood,x,1.925,-3.42,.087,1.53,.14);
  for(const y of [1.19,1.925,2.66])layer(bedroom,wood,-1.63,y,-3.415,2.22,.081,.14);
  for(const s of [-1,1]){
    const curtain=mat(s===1?0x77676a:0x666672);
    for(let i=0;i<11;i++)layer(bedroom,curtain,-1.63+s*(.73+i*.046),1.906,-3.32+Math.sin(i*1.8)*.055,.067,1.58,.066,0,cylinder);
  }
  layer(bedroom,wood,1.49,.52,-2.74,2.13,.89,.18);
  layer(bedroom,wood,1.49,.28,-1.27,2.05,.33,3.11);
  for(let i=0;i<5;i++)layer(bedroom,paper,1.49+i*.12,.709,-1.22-i*.12,.218,.016,.291,.23+i*.11);
  layer(bedroom,wood,-.72,.77,-.75,1.49,.068,.67);
  for(const dx of [-.67,.67])for(const dz of [-.29,.29])layer(bedroom,metal,-.72+dx,.386,-.75+dz,.041,.76,.045);
  const splash=new T.PointLight(0x94bad5,39,11,2);splash.position.set(-1.73,2.35,-2.98);bedroom.add(splash);
  for(const [i,name] of ['Matemática','Plano de estudos'].entries())notice(bedroom,name,1.4+i*1.03,2.16,-3.54,{header:'ANOTAÇÕES',width:.88,height:.69,tone:i?'#bb9a83':'#b8a88b'});
  for(const [x,z] of [[-4.31,2.78],[3.89,2.93]]){
    layer(police,wood,x,1.08,z,1.56,2.10,.48);
    for(let j=0;j<4;j++){
      const y=.32+j*.49;
      layer(police,metal,x,y,z-.25,1.43,.42,.061);
      layer(police,copper,x,y+.04,z-.31,.19,.042,.081);
    }
  }
  for(const [x,z] of [[-3.2,2.81],[4.1,2.92]]){
    layer(bedroom,wood,x,1.01,z,1.39,1.96,.47);
    for(let j=0;j<4;j++){
      layer(bedroom,plaster,x,.25+j*.41,z-.283,1.17,.060,.39);
      for(let i=0;i<6;i++)layer(bedroom,[paper,tan,green][i%3],x+(i-2.5)*.15,.41+j*.41,z-.277,.094,.25,.22,(i-2)*.045);
    }
  }
  // An old work lamp on the tent pole lights the suit above the student's head.
  layer(circus,metal,-2.55,1.48,1.45,.06,2.96,.06,0,cylinder);
  const workLight=new T.SpotLight(0xffd8a8,112,12,.87,.78,1.55);
  workLight.position.set(-2.42,2.82,1.45);workLight.target.position.set(1.20,2.08,-.35);
  circus.add(workLight,workLight.target);
  const housing=new T.Group();housing.position.copy(workLight.position);circus.add(housing);
  housing.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),workLight.target.position.clone().sub(workLight.position).normalize());
  layer(housing,metal,0,.06,0,.24,.20,.24,0,cylinder);
  layer(housing,new T.MeshBasicMaterial({color:0xffdda6}),0,-.05,0,.20,.016,.20,0,cylinder);
  for(const x of [-1.3,1.4]){
    layer(circus,wood,x,.37,-1.36,.69,.69,.89,-.07);
    for(const dx of [-.29,.29])layer(circus,metal,x+dx,.37,-.891,.074,.70,.038,-.07);
    for(const y of [.083,.65])layer(circus,metal,x,y,-.881,.71,.055,.045,-.07);
  }
  for(let i=0;i<9;i++)layer(circus,i%3===0?tan:wood,-2.5+rng()*4,.038,-.4+rng()*1.2,.16,.053,.35,rng()*2);
}

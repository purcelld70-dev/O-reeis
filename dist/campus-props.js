import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function artwork(width,height,paint){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

export function workstations(batch,p,palette){
  const keys=artwork(256,80,c=>{
    c.fillStyle='#292e2b';c.fillRect(0,0,256,80);
    for(let row=0;row<5;row++)for(let col=0;col<18;col++){
      if(row===4&&col>3&&col<10)continue;
      const x=4+col*14,y=4+row*15,w=row===4&&col===3?95:12;
      c.fillStyle='#161917';c.fillRect(x,y,w,12);c.fillStyle='#77796d';c.fillRect(x+1,y,w-2,9);
      c.fillStyle='#c9c4b0';c.font='7px monospace';c.fillText('1234567890QWERTYUI'[col],x+2,y+7);
    }
  });
  const keyboard=new T.MeshStandardMaterial({map:keys,bumpMap:keys,bumpScale:.0017,roughness:.82});
  for(const [i,[x,z]] of [[20,30.01],[25.77,30.91],[26.19,30.91]].entries()){
    const v=p(x,z),face=i===0?1:-1;
    const part=(m,px,y,pz,w,h,d)=>batch(m,[v.x+face*px,y,v.z+face*pz],[w,h,d],face===1?0:Math.PI);
    const frame=i===0?palette.white:palette.steel;
    part(palette.black,0,.955,.008,.39,.042,.27);part(frame,0,1.065,-.006,.105,.19,.086);
    part(frame,0,1.34,0,.69,.443,.096);part(palette.black,0,1.35,.055,.632,.365,.02);
    const map=artwork(256,144,c=>{
      c.fillStyle='#0e191b';c.fillRect(0,0,256,144);c.fillStyle='#6d9990';c.font='bold 11px monospace';
      c.fillText(['CADI / SECRETARIA','CCTV / PORTARIA','CCTV / ALA B'][i],10,20);
      c.strokeStyle='#496b65';c.strokeRect(9,31,238,97);c.font='9px monospace';
      for(let n=0;n<5;n++){c.fillText(['> SYS. ONLINE','  CH '+(i+1)+'  MONO','  03:12:08','  REGISTRO LOCAL','_'][n],18,49+15*n);}
      c.fillStyle='#0003';for(let y=0;y<144;y+=3)c.fillRect(0,y,256,1);
    });
    const screen=new T.MeshStandardMaterial({map,emissive:0xafcfbb,emissiveMap:map,emissiveIntensity:.54,roughness:.32});
    part(screen,0,1.35,.071,.608,.343,.006);part(palette.exit,.268,1.138,.053,.012,.005,.003);
    for(let n=0;n<6;n++)part(palette.black,-.20+n*.066,1.53,-.050,.045,.006,.005);
    if(i===2)continue;
    part(palette.black,0,.951,.271,.46,.027,.154);part(keyboard,0,.966,.271,.446,.004,.144);
    part(palette.edge,.35,.94,.27,.186,.007,.193);part(frame,.35,.965,.272,.055,.035,.092);
    part(palette.black,.35,.983,.252,.008,.005,.023);
    part(frame,-.46,1.112,-.01,.156,.345,.32);
    for(let n=0;n<7;n++)part(palette.black,-.46,1.015+n*.015,.151,.106,.006,.009);
    part(palette.black,-.46,1.235,.151,.117,.012,.009);part(palette.exit,-.416,1.184,.153,.009,.009,.007);
  }
}

// Each trail shares its geometry and atlas, including the dry outer edge and thin drag marks.
export function floorTraces(school,p){
  let seed=90831;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const map=artwork(256,256,c=>{
    for(let i=0;i<160;i++){
      const t=rnd(),x=34+182*t+(rnd()-.5)*35,y=91+Math.sin(t*3)*37+(rnd()-.5)*88;
      c.fillStyle=['#50291f','#412019','#68372b','#35221d'][i%4];
      c.globalAlpha=.42+rnd()*.45;c.beginPath();c.ellipse(x,y,1+rnd()**4*16,1+rnd()**3*5,-.26,0,Math.PI*2);c.fill();
    }
    for(let j=0;j<11;j++){c.globalAlpha=.16+rnd()*.24;c.fillRect(72+rnd()*87,110+rnd()*12,22+rnd()*58,1+rnd());}
  });
  const mat=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2});
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  for(const [x,z,w,a] of [[25,36.97,1.26,.7],[24.82,37.28,.58,.35],[26,30.44,.72,1.5],[20,29.7,.83,-.4],[10,21,.8,2.2],[25,34,1.08,.3],[25.2,34.22,.44,-.2]]){
    const mesh=new T.Mesh(geo,mat);mesh.name='Vestígio seco';mesh.position.copy(p(x,z,.022));
    mesh.rotation.y=a;mesh.scale.set(w,1,w*.85);mesh.receiveShadow=true;school.add(mesh);
  }
}

export function fieldTorch(camera,palette){
  const root=new T.Group();root.name='Lanterna de patrulha';camera.add(root);
  const rubber=palette.black.clone(),metal=palette.steel.clone();
  rubber.roughness=.86;metal.roughness=.42;
  const lens=new T.MeshStandardMaterial({color:0x8caca0,emissive:0xbed6b2,emissiveIntensity:.55,metalness:.65,roughness:.2});
  const groups=new Map();
  function piece(mat,geo,x,y,z){geo.translate(x,y,z);if(!groups.has(mat))groups.set(mat,[]);groups.get(mat).push(geo);}
  function ring(mat,r,thick,z){piece(mat,new T.TorusGeometry(r,thick,5,24),0,0,z);}
  function drum(mat,r1,r2,h,z){piece(mat,new T.CylinderGeometry(r1,r2,h,24).rotateX(Math.PI/2),0,0,z);}
  drum(rubber,.040,.039,.192,.027);drum(metal,.036,.057,.076,-.104);
  drum(metal,.057,.057,.041,-.151);ring(metal,.054,.0045,-.175);drum(lens,.05,.05,.005,-.171);
  for(let n=0;n<11;n++)ring(rubber,.040,.0018,-.04+n*.012);
  for(let n=0;n<4;n++)ring(metal,.050-n*.0024,.003,-.127+n*.009);
  drum(metal,.043,.042,.020,.132);ring(rubber,.040,.003,.143);
  piece(metal,new T.BoxGeometry(.012,.008,.116),.019,.037,.039);
  piece(rubber,new T.BoxGeometry(.020,.012,.029),-.009,.042,-.049);
  const copper=new T.MeshStandardMaterial({color:0xac854f,metalness:.54,roughness:.45,emissive:0x271a09,emissiveIntensity:.33});
  metal.emissive.setHex(0x26313a);metal.emissiveIntensity=.25;
  ring(copper,.057,.0018,-.139);ring(copper,.041,.001,-.024);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    piece(rubber,new T.BoxGeometry(.006,.01,.026).rotateZ(a),-.055*Math.sin(a),.055*Math.cos(a),-.155);
  }
  for(let i=0;i<4;i++)piece(copper,new T.BoxGeometry(.012,.001,.0014),-.009,.048,-.057+i*.005);
  for(const [mat,geos] of groups){const merged=mergeGeometries(geos);root.add(new T.Mesh(merged,mat));for(const geo of geos)geo.dispose();}
  const emitter=new T.Object3D();emitter.position.z=-.173;root.add(emitter);
  return {root,emitter,pose(reach){
    const depth=.51,half=Math.tan(T.MathUtils.degToRad(camera.fov*.5))*depth;
    const x=Math.min(1.1,half*camera.aspect*.75);
    root.position.set(x,-half*.78-.018*reach,-depth);
    root.rotation.set(.19-.08*reach,Math.atan2(x,2),-.11);
  }};
}

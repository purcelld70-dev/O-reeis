import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Attach actual raised seams and loose strands to the animated joints.
// Coordinates below are in metres in the rest pose of the costume.
export function repairCostume(model){
  const dark=new T.MeshStandardMaterial({color:0x1a1516,roughness:.76});
  const copper=new T.MeshStandardMaterial({color:0x986039,roughness:.58,metalness:.48});
  const flax=new T.MeshStandardMaterial({color:0xc4aa70,roughness:.92});
  const batches=new Map();
  function strand(joint,mat,points,width){
    const bone=model.getObjectByName(T.PropertyBinding.sanitizeNodeName(joint));
    if(!bone)return;
    if(!batches.has(bone))batches.set(bone,new Map());
    const group=batches.get(bone);
    if(!group.has(mat))group.set(mat,[]);
    const local=points.map(p=>bone.worldToLocal(new T.Vector3(...p)));
    const geo=new T.TubeGeometry(new T.CatmullRomCurve3(local),points.length*2,width,5,false);
    group.get(mat).push(geo);
  }
  model.updateMatrixWorld(true);
  const head=model.getObjectByName(T.PropertyBinding.sanitizeNodeName('Cabeça'));
  if(head){
    // Recessed metal catches a pinprick of light while most of the socket stays black.
    const catchlight=new T.MeshStandardMaterial({color:0xb0c5cc,metalness:.57,roughness:.26,emissive:0x81b5d6,emissiveIntensity:.64});
    for(const side of [-1,1]){
      const glint=new T.Mesh(new T.SphereGeometry(.0038,8,6),catchlight);
      glint.position.copy(head.worldToLocal(new T.Vector3(side*.098,2.119,.099)));head.add(glint);
    }
  }
  const dome=(x,y,offset=0)=>[x,y,-.004+.187*Math.pow(Math.max(.01,1-Math.abs(x/.223)**2.247-Math.abs((y-2.111)/.219)**2.247),.445)+offset];
  const crack=[];
  for(let i=0;i<18;i++){
    const x=-.148+i*.0104,y=2.205+.0051*i+.006*Math.sin(i*1.67);
    crack.push(dome(x,y,.001));
    if(i%2===1&&i<16)strand('Cabeça',flax,[dome(x+.004,y-.012,-.004),dome(x,y,.006),dome(x-.006,y+.011,-.004)],.0018);
  }
  strand('Cabeça',dark,crack,.0032);
  for(const side of [-1,1]){
    const socket=[];
    for(let j=0;j<=12;j++){
      const a=.18+j*.235;
      socket.push(dome(side*(.098+.092*Math.cos(a)),2.117+.078*Math.sin(a),.001));
    }
    strand('Cabeça',dark,socket,.0035);
  }
  for(let i=0;i<3;i++){
    const n=i*.012;
    strand('Braço.D',i===1?copper:dark,[[-.355,1.59,.068],[-.407-n,1.557,.087],[-.428-n,1.489,.088],[-.418,1.443+n,.094],[-.39+n,1.486,.063]],.0044);
    strand('Cabeça',i===1?dark:copper,[[.18,2.06,.08],[.226+n,2.003,.05],[.214+n,1.932-n,.061],[.142,1.893,.046]],.0034);
  }
  for(const [bone,group] of batches)for(const [mat,geos] of group){
    const detail=new T.Mesh(mergeGeometries(geos),mat);
    detail.name='Costuras e cabos';bone.add(detail);geos.forEach(g=>g.dispose());
  }
  model.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material.normalMap)return;
    const m=o.material=o.material.clone();
    m.normalScale.set(1.34,1.34);
    m.color.setHex(0xb1aa9e);
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fabric;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nfabric=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 fabric;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          float unlit=1.-smoothstep(.05,.29,fabric.y);
          float unravel=sin(fabric.y*386.+fabric.x*93.+sin(fabric.z*113.))*sin(fabric.x*298.);
          float stain=.5+.5*sin(fabric.y*24.+fabric.x*63.+sin(fabric.z*43.)*2.);
          diffuseColor.rgb*=1.-.39*unlit-.24*stain-.16*unravel;
        `).replace('#include <opaque_fragment>',`
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          float coat=smoothstep(.011,.095,dot(diffuseColor.rgb,vec3(.333)));
          outgoingLight+=coat*(vec3(.022,.046,.076)*rim+diffuseColor.rgb*.145);
          #include <opaque_fragment>`);
    };
  });
}

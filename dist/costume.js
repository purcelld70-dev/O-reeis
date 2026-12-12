import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Attach actual raised seams and loose strands to the animated joints.
// Coordinates below are in metres in the rest pose of the costume.
export function repairCostume(model){
  const dark=new T.MeshStandardMaterial({color:0x1a1516,roughness:.76});
  const copper=new T.MeshStandardMaterial({color:0x986039,roughness:.58,metalness:.48});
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
    const catchlight=new T.MeshStandardMaterial({color:0xb0c5cc,metalness:.57,roughness:.26,emissive:0x81b5d6,emissiveIntensity:.24});
    for(const side of [-1,1]){
      const glint=new T.Mesh(new T.SphereGeometry(.0025,8,6),catchlight);
      glint.position.copy(head.worldToLocal(new T.Vector3(side*.118,2.108,.121)));head.add(glint);
    }
  }
  // Keep the face as clean as the reference. Braid the exposed elbow cables
  // around the hinge, where the outer cloth is missing.
  for(let i=0;i<3;i++){
    const n=i*.011;
    strand('Braço.D',i===1?copper:dark,[[-.383,1.489,.071],[-.442-n,1.449,.081],[-.462-n,1.38,.081],[-.453,1.337+n,.087],[-.436+n,1.373,.059]],.004);
  }
  for(const [bone,group] of batches)for(const [mat,geos] of group){
    const detail=new T.Mesh(mergeGeometries(geos),mat);
    detail.name='Costuras e cabos';bone.add(detail);geos.forEach(g=>g.dispose());
  }
  model.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material.normalMap)return;
    const m=o.material=o.material.clone();
    m.normalScale.set(1.34,1.34);
    m.color.setHex(0xc9c3b6);
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fabric;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nfabric=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 fabric;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          float unlit=1.-smoothstep(.05,.29,fabric.y);
          float unravel=sin(fabric.y*386.+fabric.x*93.+sin(fabric.z*113.))*sin(fabric.x*298.);
          float stain=.5+.5*sin(fabric.y*24.+fabric.x*63.+sin(fabric.z*43.)*2.);
          float dye=smoothstep(.014,.106,diffuseColor.b-diffuseColor.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.235,.56)*diffuseColor.b,.53*dye);
          diffuseColor.rgb*=1.-.23*unlit-.16*stain-.084*unravel;
        `).replace('#include <opaque_fragment>',`
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          float coat=smoothstep(.002,.036,dot(diffuseColor.rgb,vec3(.333)));
          float amber=smoothstep(.18,.96,normal.x);
          vec3 reflected=mix(vec3(.024,.056,.097),vec3(.13,.053,.019),amber);
          outgoingLight+=coat*(reflected*rim+diffuseColor.rgb*vec3(.176,.221,.25));
          outgoingLight+=smoothstep(.001,.02,diffuseColor.b)*vec3(.0009,.0022,.0039);

          #include <opaque_fragment>`);
    };
  });
}

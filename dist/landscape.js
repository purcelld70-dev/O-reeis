import * as T from 'three';
import {CELL} from './layout.js';
import {surface} from './graphics.js';
import {tuft,tuftMat,rock,rockMat,lawnFinish,reliefAt} from './ground.js';

function noise(i){const n=Math.sin(i*7.323+12.178)*413.819;return n-Math.floor(n);}
function finish(color,key,bump=1,wet=false){
  const m=surface(new T.MeshStandardMaterial({color}),key,{bump,rough:.95,wet});
  m.emissive.setHex(0x94adcb);m.emissiveMap=m.map;m.emissiveIntensity=.145;
  return m;
}
export function trailNetwork(aim,piece){
  const earth=finish(0xb7ab91,'footpath',1.24);
  const paths=[[77.1,7.2,56,1.25],[61,17.44,1.32,20.3],[79.72,27.5,55.9,1.55],[94,17.35,1.55,20.2],
    [104.55,11.95,1.18,10.65],[91.7,16.95,26.8,1.15],[69,13.7,17.1,1.12],[77,10.45,1.05,6.85],
    [81.1,32.9,41.4,1.15],[61,30.15,1.1,5.6],[101.6,30.15,1.1,5.6]];
  for(const [x,z,w,d] of paths){
    const along=w>d,length=Math.max(w,d)*CELL,breadth=Math.min(w,d)*CELL;
    aim(x,z);
    const g=new T.PlaneGeometry(w*CELL,d*CELL,Math.ceil(w*6),Math.ceil(d*6)).rotateX(-Math.PI/2);
    const {position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++){
      let dx=p.getX(i),dz=p.getZ(i);
      const lateral=along?dz:dx,t=along?dx:dz;
      const f=Math.pow(Math.abs(lateral)*2/breadth,4);
      const edge=f*(.155*Math.sin(t*1.3)+.28*(noise(i)-.5));
      if(along)dz+=edge;else dx+=edge;
      const u=(x*CELL+dx)/2.85,v=-(z*CELL+dz)/2.85;
      uv.setXY(i,u,v);
      p.setXYZ(i,dx,.031-.032*f+.032*reliefAt('path',u,v)+(along?0:.007),dz);
    }
    g.computeVertexNormals();
    piece(earth,0,0,0,1,1,1,g);
    for(let k=0;k<length*2.8;k++){
      const seed=k+x,sign=k%2?1:-1,t=(noise(seed)-.5)*length;
      const side=sign*(breadth*.5+noise(seed+3)*.58-.18);
      const dx=along?t:side,dz=along?side:t;
      const wx=x+dx/CELL,wz=z+dz/CELL;
      if(paths.some(([a,b,c,d])=>a!==x&&Math.abs(wx-a)<c*.5&&Math.abs(wz-b)<d*.5))continue;
      const h=.065+.224*noise(seed+8);
      piece(tuftMat,dx,-.008,dz,h*1.34,h,h*1.38,tuft,0,0,t);
      if(k%3===0){
        const r=.058+.324*noise(seed+2)**3;
        piece(rockMat,dx-.1,.009,dz+.048,r*1.19,r*.81,r,rock,.16,t*.02,seed);
        piece(rockMat,dx+.15,.019,dz-.14,r*.48,r*.32,r*.60,rock,.21,.18,-seed);
      }
    }
  }
}

export function roads(parent){
  const lawn=lawnFinish(),pavers=finish(0x929b93,'pavers',1.12,true);
  const asphalt=finish(0x717985,'tarmac',1.34,true),concrete=finish(0xa29c89,'concrete');
  const drain=finish(0x282f31,'rust');
  const mx=25.5*CELL,mz=44.77*CELL;
  // Road markings are worn through on the same aggregate as the underlying asphalt.
  const wet=asphalt.onBeforeCompile;
  asphalt.onBeforeCompile=s=>{
    wet(s);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 r=vGround.xz-vec2(${mx.toFixed(4)},${mz.toFixed(4)});
      float grain=texture2D(map,vMapUv*1.7).r;
      float wear=smoothstep(.10,.34,grain+groundNoise(r*8.)*.19);
      float stripes=0.;
      if(abs(r.x)>9.4&&abs(r.x)<50.&&abs(r.y+5.92)<2.12)stripes=1.-smoothstep(.033,.063,abs(mod(r.x,2.64)-1.32));
      if(abs(r.x+5.8)<1.53&&abs(r.y)<8.)stripes=1.-smoothstep(.23,.26,abs(mod(r.y,.91)-.45));
      float dashed=step(abs(r.y-3.09),.072)*step(mod(r.x+1.,6.),3.)*step(8.,abs(r.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.53,.41),stripes*wear);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.38,.069),dashed*wear);
      float tracks=min(abs(abs(r.y-1.51)-.88),abs(abs(r.y-5.68)-.88));
      diffuseColor.rgb*=.78+.22*smoothstep(.04,.34,tracks);
    `).replace('#include <opaque_fragment>',`
      float pool=0.;
      for(int i=0;i<4;i++){
        float pole=i==0?9.:i==1?17.:i==2?33.:42.;
        vec2 d=vGround.xz-vec2(pole*3.05,132.24);
        pool+=exp(-dot(d,d)*.042);
      }
      outgoingLight+=diffuseColor.rgb*vec3(2.35,1.69,1.02)*pool;
      #include <opaque_fragment>`);
  };
  asphalt.customProgramCacheKey=()=> 'cma-road';
  function ground(mat,x,y,z,w,d,scale,field,n,depth){
    const g=new T.PlaneGeometry(w,d,Math.ceil(w/n),Math.ceil(d/n)).rotateX(-Math.PI/2);
    const {position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++){
      const u=(x+p.getX(i))/scale,v=-(z+p.getZ(i))/scale;
      uv.setXY(i,u,v);
      p.setY(i,depth*reliefAt(field,u,v));
    }
    g.computeVertexNormals();
    const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);
  }
  ground(asphalt,mx,-.002,mz,111,17.2,4.6,'road',.49,.017);
  ground(asphalt,mx,-.002,mz+14.8,14.6,12.4,4.6,'road',.49,.017);
  ground(pavers,mx,.031,40.91*CELL,108,4.1,3.05,'paving',.47,.012);
  const box=new T.BoxGeometry(1,1,1),tmp=new T.Object3D(),batches=new Map();
  function put(mat,g,x,y,z,w,h,d,ry=0){
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,ry,0);tmp.updateMatrix();
    if(!batches.has(mat))batches.set(mat,{g,list:[]});
    batches.get(mat).list.push(tmp.matrix.clone());
  }
  for(let i=-54;i<54;i++){
    const x=mx+i+.5;
    if(Math.abs(i+1)>3&&Math.abs(i+6)>2)put(concrete,box,x,.036,mz-8.68,.985,.155+noise(i)*.018,.18);
    if(i%10===0){
      put(drain,box,x,.007,mz-8.31,.76,.022,.39);
      for(let k=-5;k<=5;k++)put(concrete,box,x+k*.065,.022,mz-8.31,.021,.016,.365);
    }
    for(let j=0;j<11;j++){
      const id=i*31+j,r=.093+noise(id)*.34,xx=x+noise(id+1);
      const z=j<5?mz+8.71+noise(id+2)*1.66:mz-8.81-noise(id+3)*.74;
      if(Math.abs(i)<8||Math.abs(i+6)<3)continue;
      put(tuftMat,tuft,xx,-.078,z,r*1.6,r,r*1.6,id);
      if(j===1)put(rockMat,rock,xx,-.048,z+.18,r*1.36,r*.64,r,id);
    }
  }
  for(const [mat,{g,list}] of batches){
    const mesh=new T.InstancedMesh(g,mat,list.length);
    list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;parent.add(mesh);
  }
  return (a,b,c,d)=>{if(b>a&&d>c)ground(lawn,(a+b)*.5,-.06,(c+d)*.5,b-a,d-c,3.05,'lawn',3,.052);};
}

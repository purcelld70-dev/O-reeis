import * as T from 'three';
import {CELL,grid,W,H,edgeWall,openAir} from './layout.js';

// Keep static furnishings behind distant walls outside the mobile render and shadow passes.
// Visibility covers the whole camera cell, including a margin around doors and corners.
export function spatialDrawGroups(school){
  const groups=new Map(),bounds=new T.Box3(),dimension=new T.Vector3();
  school.updateMatrixWorld(true);
  for(const mesh of [...school.children]){
    if(!mesh.isMesh||mesh.isReflector||mesh.isSkinnedMesh||mesh.userData.evidence||mesh.userData.door)continue;
    bounds.setFromObject(mesh);bounds.getSize(dimension);
    if(!Number.isFinite(dimension.x)||dimension.x>34||dimension.z>34)continue;
    const x0=Math.max(0,Math.floor(bounds.min.x/CELL+.5)),z0=Math.max(0,Math.floor(bounds.min.z/CELL+.5));
    const x1=Math.min(W-1,Math.floor(bounds.max.x/CELL+.5)),z1=Math.min(H-1,Math.floor(bounds.max.z/CELL+.5));
    if(x1<x0||z1<z0)continue;
    const key=[x0>>1,z0>>1,x1>>1,z1>>1].join(',');
    let region=groups.get(key);
    if(!region){
      const group=new T.Group();group.matrixAutoUpdate=false;school.add(group);
      // Region and school have identity transforms. These meshes retained the world
      // matrices computed above and never move (doors and evidence are excluded).
      group.updateMatrixWorld=()=>{};
      region={group,x0:x0&~1,z0:z0&~1,x1:Math.min(W-1,x1|1),z1:Math.min(H-1,z1|1)};groups.set(key,region);
    }
    region.group.add(mesh);
  }
  const marked=new Uint8Array(W*H),stride=W+1,prefix=new Uint16Array(stride*(H+1));
  const rays=Array.from({length:192},(_,i)=>[Math.cos(i*Math.PI/96),Math.sin(i*Math.PI/96)]);
  let last=-2;
  function trace(x,z,dx,dz){
    let col=Math.floor(x+.5),row=Math.floor(z+.5);
    const sx=Math.sign(dx),sz=Math.sign(dz),stepX=1/Math.abs(dx),stepZ=1/Math.abs(dz);
    let nx=dx?(col+.5*sx-x)/dx:Infinity,nz=dz?(row+.5*sz-z)/dz:Infinity;
    for(let i=0;i<45&&grid[row]?.[col];i++){
      marked[row*W+col]=1;
      if(nx<nz){if(edgeWall(col,row,sx,0))break;col+=sx;nx+=stepX;}
      else{if(edgeWall(col,row,0,sz))break;row+=sz;nz+=stepZ;}
    }
  }
  return (view,enabled)=>{
    const x=Math.round(view.position.x/CELL),z=Math.round(view.position.z/CELL),zone=grid[z]?.[x];
    const key=enabled&&zone&&!openAir.has(zone)?z*W+x:-1;
    if(key===last)return;last=key;
    if(key===-1){for(const {group} of groups.values())group.visible=true;return;}
    marked.fill(0);
    for(const ox of [-.47,.47])for(const oz of [-.47,.47])
      for(const [dx,dz] of rays)trace(x+ox,z+oz,dx,dz);
    for(let r=0;r<H;r++){
      let sum=0;
      for(let c=0;c<W;c++){sum+=marked[r*W+c];prefix[(r+1)*stride+c+1]=prefix[r*stride+c+1]+sum;}
    }
    for(const q of groups.values()){
      const a=Math.max(0,q.x0-2),b=Math.max(0,q.z0-2),c=Math.min(W,q.x1+3),d=Math.min(H,q.z1+3);
      q.group.visible=prefix[d*stride+c]-prefix[d*stride+a]-prefix[b*stride+c]+prefix[b*stride+a]>0;
    }
  };
}

import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Two gently crowned plywood faces and an exposed edge. The same form is pressed
// into a shallow seat or a curved, backward-leaning chair back.
function plywood(width,depth,thickness,bend){
  const pos=[],uv=[],index=[],nx=6,nz=4,row=nx+1,layer=row*(nz+1);
  for(let side=0;side<2;side++)for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=2*i/nx-1,v=2*j/nz-1;
    const corner=Math.abs(v)===1&&Math.abs(u)===1?.90:1;
    pos.push(...bend(width*.5*u*corner,depth*.5*v*corner,thickness*(.5-side),u,v));
    uv.push(i/nx,j/nz);
  }
  function quad(a,b,c,d){index.push(a,b,d,b,c,d);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const a=j*row+i;quad(a,a+row,a+row+1,a+1);quad(a+layer,a+layer+1,a+layer+row+1,a+layer+row);
  }
  for(let i=0;i<nx;i++){quad(i,i+1,i+layer+1,i+layer);const a=nz*row+i;quad(a+1,a,a+layer,a+layer+1);}
  for(let j=0;j<nz;j++){const a=j*row;quad(a+row,a,a+layer,a+layer+row);quad(a+nx,a+row+nx,a+row+nx+layer,a+nx+layer);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
export function studentSet(m){
  const parts=new Map();
  function add(mat,g){
    if(!parts.has(mat))parts.set(mat,[]);
    parts.get(mat).push(g.index?g.toNonIndexed():g);
  }
  function bar(mat,a,b,r,segments=6){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
    const g=new T.CylinderGeometry(r,r,axis.length(),segments);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
    start.lerp(end,.5);add(mat,g.translate(start.x,start.y,start.z));
  }
  const box=(mat,x,y,z,w,h,d)=>add(mat,new T.BoxGeometry(w,h,d).translate(x,y,z));
  const seatZ=.69;
  add(m.desk,plywood(.92,.55,.047,(x,z,y)=>[x,.880+y,z]));
  add(m.desk,plywood(.458,.422,.016,(x,z,y,u,v)=>[x,.438+y+.017*u*u-.009*(1-v*v),seatZ+z]));
  add(m.desk,plywood(.461,.224,.015,(x,v,z,u)=>[x,.792-v,seatZ+.180-v*.14-.031*u*u+z]));
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const a=[side*.384,.01,end*.214],b=[side*.345,.87,end*.181];
      bar(m.steel,a,b,.018);bar(m.black,[a[0],0,a[2]],[a[0],.032,a[2]],.020);
      const z=seatZ+end*.171;
      bar(m.steel,[side*.186,.007,z],[side*.169,.431,seatZ+end*.149],.014);
      bar(m.black,[side*.186,0,z],[side*.186,.025,z],.016);
    }
    bar(m.steel,[side*.168,.405,seatZ+.143],[side*.164,.842,seatZ+.199],.014);
    bar(m.structure,[side*.166,.80,seatZ+.169],[side*.166,.80,seatZ+.19],.012,8);
    box(m.structure,side*.352,.842,0,.027,.062,.39);
  }
  // Rolled front edge, protective caps, and the recessed tray below the writing surface.
  bar(m.steel,[-.399,.86,.259],[.399,.86,.259],.009);
  for(const x of [-.406,.406]){
    for(const z of [-.209,.209])bar(m.steel,[x,.902,z],[x,.906,z],.009,8);
    box(m.black,x,.846,.184,.044,.023,.068);
  }
  box(m.desk,0,.733,-.056,.68,.013,.25);
  box(m.steel,0,.751,-.175,.675,.038,.012);
  for(const z of [-.18,.18])bar(m.steel,[-.35,.721,z],[.35,.721,z],.012);
  for(const x of [-.35,-.175,0,.175,.35])bar(m.steel,[x,.72,-.18],[x,.72,.18],.006);
  for(const x of [-.35,.35])bar(m.steel,[x,.72,-.18],[x,.846,-.18],.012);
  return [...parts].map(([material,geos])=>[material,mergeGeometries(geos)]);
}

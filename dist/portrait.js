import * as T from 'three';

function geometry(pos,uv,index,normals){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else g.computeVertexNormals();
  return g;
}
function part(parent,g,material){
  const mesh=new T.Mesh(g,material);parent.add(mesh);mesh.receiveShadow=true;return mesh;
}
function canvasTexture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
let hairMap;
function hairFibres(){
  return hairMap??=canvasTexture(256,128,g=>{
    g.fillStyle='#c9c4bc';g.fillRect(0,0,256,128);
    for(let i=-25;i<295;i++){
      g.strokeStyle=i%3?'rgba(66,55,51,.35)':'rgba(249,244,230,.64)';
      g.lineWidth=i%4?.72:1.35;g.beginPath();g.moveTo(i,0);
      g.bezierCurveTo(i-11,38,i+9,78,i+16,128);g.stroke();
    }
  });
}
// Clip the existing scalp triangles at a hairline defined around the actual skull.
// Position and normal are interpolated together so the temple follows the cheek in profile.
export function fitHair(skull,face,material,style,hat){
  material.map=hairFibres();material.bumpMap=material.map;material.bumpScale=.00040;
  const {position:p,normal:n}=face.attributes;
  const samples=Array.from({length:p.count},(_,i)=>{
    const a=new T.Vector3().fromBufferAttribute(p,i),normal=new T.Vector3().fromBufferAttribute(n,i);
    const angle=Math.atan2(a.x,a.z),front=Math.max(0,Math.cos(angle)),back=Math.max(0,-Math.cos(angle));
    const temple=Math.exp(-(((Math.abs(angle)-1.29)/.16)**2));
    const line=.152+front*(style==='receding'?.078:style==='fringe'?.032:.059)-back*(style==='long'||style==='tied'?.068:.025)-.022*temple
      +(style==='part'?.006*Math.sin(2*angle+.25)*front:0)+.002*Math.sin(angle*13);
    return {a,normal,d:a.y-line};
  });
  const pos=[],norm=[],uv=[],idx=[];
  for(let i=0;i<face.index.count;i+=3){
    const poly=[0,1,2].map(k=>samples[face.index.getX(i+k)]),clip=[];
    for(let j=0;j<3;j++){
      const a=poly[j],b=poly[(j+1)%3];
      if(a.d>=0)clip.push(a);
      if((a.d>=0)!==(b.d>=0)){
        const t=a.d/(a.d-b.d);
        clip.push({a:a.a.clone().lerp(b.a,t),normal:a.normal.clone().lerp(b.normal,t).normalize(),d:0});
      }
    }
    if(clip.length<3)continue;
    const start=pos.length/3,angles=clip.map(v=>.5+Math.atan2(v.a.x,v.a.z)/(Math.PI*2));
    for(const [j,v] of clip.entries()){
      const shell=hat?.0025:style==='curl'?.0065:.0048;
      const lock=1+.16*Math.sin(123*angles[j]+v.a.y*31)+.10*Math.cos(273*angles[j]-v.a.y*42);
      const offset=shell*(.30+.84*T.MathUtils.smoothstep(v.d,0,.012))*lock;
      const q=v.a.clone().addScaledVector(v.normal,offset);
      pos.push(q.x,q.y,q.z);norm.push(v.normal.x,v.normal.y,v.normal.z);
      let u=angles[j];if(Math.max(...angles)-Math.min(...angles)>.5&&u<.5)u+=1;
      uv.push(u,Math.min(1,(q.y-.070)/.204));
    }
    for(let k=1;k<clip.length-1;k++)idx.push(start,start+k,start+k+1);
  }
  material.map.wrapS=T.RepeatWrapping;
  const mesh=part(skull,geometry(pos,uv,idx,norm),material);mesh.name='Cabelo ajustado ao crânio';
  if(style==='long'||style==='tied'){
    const rows=style==='tied'?[[.166,.021,-.087],[.147,.029,-.109],[.091,.025,-.127],[.037,.016,-.131],[.008,.003,-.124]]:
      [[.178,.063,-.073],[.146,.071,-.075],[.080,.064,-.083],[.043,.046,-.082],[.033,.012,-.078]];
    const v=[],tex=[],tri=[];
    for(const [j,[y,r,z]] of rows.entries())for(let i=0;i<=20;i++){
      const a=i*Math.PI/10;v.push(r*Math.cos(a),y,z+Math.sin(a)*r*.54);tex.push(i/20,1-j/(rows.length-1));
      if(j&&i){const k=j*21+i;tri.push(k-22,k-21,k-1,k-21,k,k-1);}
    }
    part(skull,geometry(v,tex,tri),material);
  }
}
const eyes=new Map();
function eyeMap(tint){
  if(eyes.has(tint))return eyes.get(tint);
  const tex=canvasTexture(128,64,g=>{
    const wash=g.createLinearGradient(0,0,0,64);wash.addColorStop(0,'#95837a');wash.addColorStop(.56,'#ae9d8b');wash.addColorStop(1,'#826a60');
    g.fillStyle=wash;g.fillRect(0,0,128,64);
    const iris=g.createRadialGradient(64,31,3,64,31,23);
    iris.addColorStop(0,'#211917');iris.addColorStop(.45,tint);iris.addColorStop(.82,tint);iris.addColorStop(1,'#302722');
    g.save();g.translate(64,31);g.scale(1.24,1.64);g.translate(-64,-31);
    g.fillStyle=iris;g.beginPath();g.arc(64,31,21,0,Math.PI*2);g.fill();
    g.fillStyle='#211d19';g.beginPath();g.arc(64,31,9,0,Math.PI*2);g.fill();
    g.fillStyle='#d8d1c2';g.beginPath();g.arc(60,25,2.4,0,Math.PI*2);g.fill();g.restore();
  });
  eyes.set(tint,tex);return tex;
}
export function skinDepth(face){
  const p=face.attributes.position,bins=new Map(),size=.012;
  for(let k=0;k<face.index.count;k+=3){
    const ids=[0,1,2].map(i=>face.index.getX(k+i));
    const points=ids.map(i=>[p.getX(i),p.getY(i),p.getZ(i)]);
    if(points.every(v=>v[2]<.065))continue;
    const xs=points.map(v=>Math.floor(v[0]/size)),ys=points.map(v=>Math.floor(v[1]/size));
    for(let x=Math.min(...xs);x<=Math.max(...xs);x++)for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const key=x+','+y;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(points);
    }
  }
  return (x,y)=>{
    let best=-1;
    for(const [a,b,c] of bins.get(Math.floor(x/size)+','+Math.floor(y/size))||[]){
      const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<1e-11)continue;
      const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;
      const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det;
      if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)best=Math.max(best,a[2]*u+b[2]*v+c[2]*(1-u-v));
    }
    return best>0?best:.096-.11*Math.abs(x);
  };
}
export function fitEye(skull,s,depth,iris){
  const pos=[],uv=[],tri=[],close=[],normals=[],nx=22,ny=8;
  const axis=.1405;
  // Fit a continuous cornea between both canthi. Sampling the skin at every fragment
  // used to pull the pupils back inside the head on the steeper parts of the eyelid.
  const inner=depth(s*.021,axis),outer=depth(s*.052,axis);
  const lid=[];
  for(let i=0;i<=nx;i++){
    const u=i/nx,arch=Math.sin(u*Math.PI)**.74,x=s*(.021+.031*u);
    const z=Math.max(T.MathUtils.lerp(inner,outer,u)+arch*.0046,depth(x,axis),depth(x,axis+.004),depth(x,axis-.0035))+.0012;
    lid.push({x,z,u,arch});
  }
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const {x,z,u,arch}=lid[i],v=j/ny;
    const y=axis+.0009*(u-.5)+arch*(-.0036+.0089*v);
    pos.push(x,y,z+.0015*arch*Math.sin(v*Math.PI));
    normals.push(s*(u-.34)*.67,(v-.5)*.43,.947);
    uv.push(s>0?u:1-u,(y-axis)/.011+.49);
    close.push(0,(axis-.0015*arch-y)*.98,-.0012*arch);
    if(i&&j){
      const k=j*(nx+1)+i;
      const face=[k-nx-2,k-nx-1,k-1,k-nx-1,k,k-1];
      tri.push(...(s>0?face:face.reverse()));
    }
  }
  const g=geometry(pos,uv,tri,normals);g.morphTargetsRelative=true;
  g.morphAttributes.position=[new T.Float32BufferAttribute(close,3)];
  const m=new T.MeshStandardMaterial({map:eyeMap(iris),roughness:.61});
  const eye=part(skull,g,m);eye.receiveShadow=false;
  return eye;
}
const patches=new Map();
export function insignia(label){
  if(patches.has(label))return patches.get(label);
  const tex=canvasTexture(256,96,g=>{
    g.fillStyle='#202b32';g.fillRect(0,0,256,96);g.strokeStyle='#ac9770';g.lineWidth=4;g.strokeRect(5,5,246,86);
    g.setLineDash([4,4]);g.lineWidth=1.7;g.strokeRect(11,11,234,74);
    g.fillStyle='#e1cfa5';g.font='bold 31px sans-serif';g.textAlign='center';g.fillText(label,128,59,221);
  });const mat=new T.MeshStandardMaterial({map:tex,roughness:.9});patches.set(label,mat);return mat;
}
export function serviceCap(skull,cloth,leather,badge){
  const profile=[[.223,.087,.098],[.232,.088,.099],[.244,.096,.102],[.256,.098,.104],[.267,.087,.093],[.276,.064,.072],[.280,.002,.003]];
  const v=[],uv=[],idx=[];
  for(const [j,[y,w,d]] of profile.entries())for(let i=0;i<=36;i++){
    const a=i*Math.PI/18;v.push(Math.cos(a)*w,y+.003*Math.sin(a),Math.sin(a)*d);uv.push(i/36,j/6);
    if(i&&j){const k=j*37+i;idx.push(k-38,k-1,k-37,k-37,k-1,k);}
  }
  const crown=part(skull,geometry(v,uv,idx),cloth);
  const piping=new T.TorusGeometry(.09,.0018,5,36).rotateX(Math.PI/2);
  const band=part(skull,piping,leather);band.scale.z=1.13;band.position.y=.233;crown.castShadow=true;
  const bill=[],tx=[],faces=[];
  for(let j=0;j<2;j++)for(let i=0;i<=20;i++){
    const u=i/10-1,arch=Math.sqrt(Math.max(0,1-u*u)),x=u*.087,z=.021+arch*(.074+j*.042);
    bill.push(x,.228-.009*u*u-.009*j*arch,z);tx.push(i/20,j);
    if(j&&i){const k=21+i;faces.push(k-22,k-1,k-21,k-21,k-1,k);}
  }
  const peak=leather.clone();peak.side=T.DoubleSide;part(skull,geometry(bill,tx,faces),peak);
  const emblem=part(skull,new T.PlaneGeometry(.047,.019),badge);emblem.position.set(0,.250,.1045);
}

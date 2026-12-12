import * as T from 'three';
import {stucco,brick,bark} from './height-fields.js';
import {surface} from './graphics.js';

function sample(field,u,v){
  return field.charCodeAt(Math.round(u*32)+33*Math.round((1-v)*32))/255;
}

// The two broad faces share a sealed perimeter. Local depth is scaled by wall thickness.
export function reliefPanel(exposed,low){
  const segments=low?8:16;
  const geo=new T.BoxGeometry(1,1,1,segments,segments,1);
  const {position,normal,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const side=normal.getZ(i);
    if(!side)continue;
    const u=uv.getX(i),v=uv.getY(i);
    if(u===0||v===0||u===1||v===1)continue;
    const height=sample(exposed?brick:stucco,u,v);
    const depth=exposed?.22:.10;
    position.setZ(i,side*(.5+(height-.5)*depth));
  }
  geo.computeVertexNormals();
  return geo;
}

// One tapered mesh for the grove and the orchard. Rings flare into the roots,
// then contract near the forks. The outer ribs follow the scanned bark.
export function treeStem(){
  const sides=24,levels=16;
  const geo=new T.CylinderGeometry(.31,.50,1,sides,levels,true);
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i),a=u*Math.PI*2;
    const roots=Math.pow(1-v,9)*(.29+.42*Math.pow(Math.cos(3*a+.24),4));
    const rib=sample(bark,u===1?0:u,(v*2)%1);
    const scale=.95+roots+rib*.13+.058*Math.sin(a*9+v*1.4);
    position.setX(i,position.getX(i)*scale+.15*Math.sin(v*4)*v);
    position.setZ(i,position.getZ(i)*scale+.057*Math.sin(v*6));
    uv.setY(i,2*v);
  }
  geo.computeVertexNormals();
  for(let i=0;i<=levels;i++){
    const start=i*(sides+1),end=start+sides;
    const n=new T.Vector3().fromBufferAttribute(geo.attributes.normal,start);
    n.add(new T.Vector3().fromBufferAttribute(geo.attributes.normal,end)).normalize();
    for(const k of [start,end])geo.attributes.normal.setXYZ(k,n.x,n.y,n.z);
  }
  return geo;
}

export const barkFinish=surface(new T.MeshStandardMaterial({color:0xc1b49f}),'bark',{rough:1,bump:1.18});
const leaves=new T.TextureLoader().load('./assets/campus/folhagem.webp');
leaves.colorSpace=T.SRGBColorSpace;
export const leafFinish=new T.MeshStandardMaterial({
  map:leaves,alphaTest:.39,side:T.DoubleSide,roughness:.92,color:0xe2e9c2,
  emissive:0x8999ae,emissiveMap:leaves,emissiveIntensity:.19
});
export const spray=new T.PlaneGeometry(1,1,3,2);
const points=spray.attributes.position;
for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i);
  points.setZ(i,.23*Math.cos(x*4.8)+.08*Math.sin(i*3.1));
  points.setY(i,y-.27*x*x);
}
spray.computeVertexNormals();

const shoots=new T.TextureLoader().load('./assets/surfaces/sprig.webp');
shoots.colorSpace=T.SRGBColorSpace;
export const foliage=new T.MeshStandardMaterial({map:shoots,alphaTest:.42,side:T.DoubleSide,
  roughness:.88,color:0xccdba4,emissive:0x72829a,emissiveMap:shoots,emissiveIntensity:.22});
export const twig=spray.clone();
const st=twig.attributes.uv;
for(let i=0;i<st.count;i++)st.setX(i,st.getX(i)*.79);

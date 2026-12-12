import * as T from 'three';
import * as heights from './height-fields.js';
import {surface} from './graphics.js';
import {CELL,pitchDimensions} from './layout.js';

// Centimetres of relief, sampled in the same UV space as the colour and normal maps.
export function reliefAt(name,u,v){
  const x=(u-Math.floor(u))*32,y=(1-v+Math.floor(v))*32;
  const i=Math.floor(x),j=Math.min(31,Math.floor(y)),p=i+j*33,field=heights[name];
  const row=k=>T.MathUtils.lerp(field.charCodeAt(k),field.charCodeAt(k+1),x-i);
  return T.MathUtils.lerp(row(p),row(p+33),y-j)/255-.5;
}
export function slab(name,n,depth){
  const g=new T.PlaneGeometry(1,1,n,n).rotateX(-Math.PI/2);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    // Seal the outer edges and sink the mortar lines between individual tiles.
    const rim=Math.min(u,v,1-u,1-v);
    const joint=name==='floor'&&((u*4)%1===0||(v*4)%1===0);
    p.setY(i,(rim>0?depth*reliefAt(name,u,v):0)-(joint?.005:0));
  }
  // Compute normals in metres, then restore unit horizontal dimensions for instancing.
  g.scale(CELL,1,CELL);g.computeVertexNormals();g.scale(1/CELL,1,1/CELL);
  g.userData.pavement=true;return g;
}

export function courtFinish(){
  const mat=surface(new T.MeshStandardMaterial({color:0xdbdee0}),'gym',{wet:true,bump:.88,rough:.93});
  const [x,z]=pitchDimensions.center,a=pitchDimensions.length/2,b=pitchDimensions.width/2;
  const wet=mat.onBeforeCompile;
  mat.onBeforeCompile=shader=>{
    wet(shader);
    // The paint follows the concrete, including the arcs and scuffs. No floating strips.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 q=abs(vGround.xz-vec2(${(x*CELL).toFixed(3)},${(z*CELL).toFixed(3)}));
      vec2 edge=q-vec2(${a.toFixed(2)},${b.toFixed(2)});
      float sideline=abs(max(edge.x,edge.y));
      float boxDist=length(vec2(edge.x,q.y));
      float interior=max(edge.x,edge.y);
      float stripe=min(min(sideline,abs(length(q)-3.0)),max(q.x,edge.y));
      stripe=min(stripe,max(abs(boxDist-5.0),edge.x));
      float scuff=smoothstep(.058,.19,diffuseColor.r);
      float grit=dot(diffuseColor.rgb,vec3(.32,.58,.10));
      vec3 paint=mix(vec3(.38,.86,1.34),vec3(.90,.40,.23),step(0.,interior));
      if(boxDist<5.0&&edge.x<0.0||length(q)<3.0)paint=vec3(.26,.53,.84);
      float aa=max(.003,fwidth(stripe)*.56);
      float ink=1.-smoothstep(.038-aa,.038+aa,stripe);
      diffuseColor.rgb=mix(grit*paint,diffuseColor.rgb,scuff*.87);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.55,.43),ink*(.96-scuff*.75));
    `);
  };
  return mat;
}

export const tuftMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
export const tuft=new T.BufferGeometry();
{
  const coords=[],colors=[],idx=[];
  for(let i=0;i<17;i++){
    const a=i*2.39996,c=Math.cos(a),s=Math.sin(a),r=.035+.25*(i%5)/4;
    const h=.56+.44*(i*7%13)/12,bend=.13+r*.72,width=.017+.012*(i%3);
    const base=coords.length/3;
    for(const f of [0,.56,1]){
      const w=width*(1-f*.85),d=r+f*f*bend;
      for(const sign of [-1,1]){
        coords.push(c*d+sign*s*w,h*f,-s*d+sign*c*w);
        colors.push(.029+f*.176,.042+f*.218,.014+f*.053);
      }
    }
    for(let k=base;k<base+4;k+=2)idx.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  tuft.setAttribute('position',new T.Float32BufferAttribute(coords,3));tuft.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  tuft.setIndex(idx);tuft.computeVertexNormals();
}
export const rockMat=surface(new T.MeshStandardMaterial({color:0xb8b2a2}),'stone',{bump:1.29,rough:.98});
export const rock=new T.IcosahedronGeometry(.5,1);
const rp=rock.attributes.position;
for(let i=0;i<rp.count;i++){
  const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),r=.94+.18*Math.sin(15*x+11*y-6*z);
  rp.setXYZ(i,x*r+.13*y,Math.min(.35,y*r-.15*z),z*r);
}
rock.computeVertexNormals();

// A second sample at a larger scale breaks up repeating grass and dirt across the playing fields.
export function lawnFinish(){
  const mat=surface(new T.MeshStandardMaterial({color:0xb4b791}),'turf',{bump:1.16,rough:1});
  const clover=surface(new T.MeshStandardMaterial(),'leaf-lawn',{bump:1});
  mat.emissive.setHex(0x859fb4);mat.emissiveMap=mat.map;mat.emissiveIntensity=.128;
  mat.onBeforeCompile=s=>{
    s.uniforms.cloverMap={value:clover.map};s.uniforms.cloverN={value:clover.normalMap};
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D cloverMap;\nuniform sampler2D cloverN;')
    .replace('#include <map_fragment>',`#include <map_fragment>
      float cover=smoothstep(.069,.207,texture2D(map,vMapUv*.383).g);
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(cloverMap,vMapUv*1.76).rgb*vec3(.34,.49,.27),cover*.89);
    `)
    .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )','mix(texture2D(normalMap,vNormalMapUv),texture2D(cloverN,vMapUv*1.76),cover*.89)'));
  };
  return mat;
}

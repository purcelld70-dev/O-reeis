import * as T from 'three';

// The neutral swatches add fine surface variation while preserving the art-directed base colours.
const swatches=new Map();
function swatch(kind){
  if(swatches.has(kind))return swatches.get(kind);
  const c=document.createElement('canvas');c.width=c.height=128;
  const a=c.getContext('2d'),im=a.createImageData(128,128);
  let seed=38475;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const r=((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    let value=241+6*r;
    if(kind==='woven')value-=((x+(y>>1))%4===0?19:0)+(y%3===0?9:0);
    else if(kind==='brushed')value-=6*Math.sin(y*2.4)+r*8+(r>.994?32:0);
    else if(kind==='grained')value-=9*Math.sin(x*.33+3*Math.sin(y*Math.PI/64))+r*5;
    else if(kind==='skin')value=250-3*r;
    else value-=6*Math.cos((x+y)*Math.PI/16)+r*14;
    const i=(x+128*y)*4;im.data[i]=im.data[i+1]=im.data[i+2]=value;im.data[i+3]=255;
  }
  a.putImageData(im,0,0);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.name='Acabamento · '+kind;swatches.set(kind,tex);return tex;
}
function supplyUV(g){
  if(!g?.attributes.position||g.attributes.uv)return;
  const p=g.attributes.position,n=g.attributes.normal,uv=[];
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j),nx=Math.abs(n?.getX(j)||0),ny=Math.abs(n?.getY(j)||0),nz=Math.abs(n?.getZ(j)||0);
    uv.push(nx>nz&&nx>ny?z:x,ny>nx&&ny>nz?z:y);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
}
export function finishModels(root){
  root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m?.isMeshStandardMaterial||m.transparent||m.transmission>0)continue;
      supplyUV(o.geometry);
      if(m.map)continue;
      const c=m.color,kind=m.userData.finish||(m.vertexColors?'skin':m.sheen>0?'woven':m.metalness>.22?'brushed':c.r>c.b*1.9&&c.r>c.g*1.18?'grained':'grain');
      m.map=swatch(kind);
      if(!m.bumpMap&&!m.normalMap){m.bumpMap=m.map;m.bumpScale=kind==='skin'?.00008:kind==='brushed'?.00028:.00050;}
      m.needsUpdate=true;
    }
  });
}

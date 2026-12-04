import * as T from 'three';

export function cornerEyes(scene){
  const root=new T.Group();root.name='Reflexo dos olhos de Caio';root.visible=false;scene.add(root);
  const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d');
  const b=p.createRadialGradient(32,32,0,32,32,31);b.addColorStop(0,'#fffae1');b.addColorStop(.16,'#fff4cc');b.addColorStop(.27,'rgba(235,213,155,.75)');b.addColorStop(.45,'rgba(211,193,144,.19)');b.addColorStop(1,'rgba(170,156,125,0)');
  p.fillStyle=b;p.fillRect(0,0,64,64);
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  const lens=new T.PlaneGeometry(.18,.14);
  for(const side of [-1,1]){const m=new T.Mesh(lens,material);m.position.set(side*.115,side*.005,0);root.add(m);}
  return (x=0,z=0,yaw=0,opacity=0,height=2.89)=>{
    root.visible=opacity>.005;
    if(root.visible){root.position.set(x,height,z);root.rotation.y=yaw;material.opacity=opacity;}
  };
}

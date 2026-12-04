import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const material=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:metalness?.52:.88});
function piece(parent,g,m,x=0,y=0,z=0){
  const obj=new T.Mesh(g,m);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;parent.add(obj);return obj;
}
function printed(width,height,paint){
  const c=document.createElement('canvas');c.width=width;c.height=height;paint(c.getContext('2d'));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.91,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.095,side:T.DoubleSide});
}
function top(parent,mat,w,d,x,y,z){
  const face=piece(parent,new T.PlaneGeometry(w,d),mat,x,y,z);face.rotation.x=-Math.PI/2;return face;
}
export function schoolNotebook(kind,symbol){
  const book=new T.Group(),open=kind==='name'||kind==='symbols',pink=kind==='pink';
  const n=open?2:1,cover=material(pink?0x926076:0x35444a),paper=material(0xb4a681),wire=material(0x665a46,.55);
  const leafW=.185,depth=.267;
  piece(book,new RoundedBoxGeometry(n*leafW+.014,.006,depth+.012,1,.003),cover,0,.003,0);
  for(let i=0;i<n;i++){
    const x=open?(i-.5)*leafW:0;
    piece(book,new RoundedBoxGeometry(leafW,.016,depth,1,.004),paper,x,.014,0);
    // Darker edges of folded signatures remain visible along the fore-edge.
    for(let k=0;k<3;k++)piece(book,new T.BoxGeometry(leafW-.001,.0007,depth+.0004),wire,x,.009+k*.004,0);
    if(open){
      const print=printed(256,384,c=>{
        c.fillStyle='#d0c4a4';c.fillRect(0,0,256,384);c.strokeStyle='#9aa49d';c.lineWidth=1;
        for(let y=40;y<377;y+=17){c.beginPath();c.moveTo(8,y);c.lineTo(250,y);c.stroke();}
        c.fillStyle='#a78077';c.fillRect(25,8,1.4,365);
        c.fillStyle='#37352d';c.font='italic 19px serif';c.fillText('Colégio · CADI',39,31);
        if(i===1){c.font=kind==='name'?'italic bold 39px serif':'32px sans-serif';c.fillText(kind==='name'?'Caio Gael':symbol,34,113,212);}
        else{c.font='italic 15px serif';c.fillText('Caderno de aula',35,81);c.fillText('Itabuna',38,113);}
      });
      const g=new T.PlaneGeometry(leafW,depth,8,1);g.rotateX(-Math.PI/2);
      const pos=g.attributes.position;for(let k=0;k<pos.count;k++){
        const u=(pos.getX(k)/leafW+.5);
        pos.setY(k,.004*Math.sin(u*Math.PI)+.007*(i?1-u:u)**4);
      }
      g.computeVertexNormals();piece(book,g,print,x,.023,0);
    }
  }
  if(!open){
    const print=printed(256,384,c=>{
      c.fillStyle=pink?'#a66d84':'#3c4d51';c.fillRect(0,0,256,384);
      c.fillStyle=pink?'#955e74':'#324346';
      for(let y=14;y<378;y+=15){c.fillRect(0,y,256,1);}
      if(pink){
        c.strokeStyle='#ecc0ba';c.lineWidth=9;c.beginPath();c.moveTo(149,180);c.bezierCurveTo(199,143,128,112,173,96);c.stroke();
        c.fillStyle='#e4a9a9';c.beginPath();c.ellipse(134,182,35,13,-.22,0,Math.PI*2);c.fill();
        c.lineWidth=3;for(const xx of [132,145]){c.beginPath();c.moveTo(xx,190);c.lineTo(xx-5,226);c.lineTo(xx+3,250);c.stroke();}
      }
      c.fillStyle='#e1d2b4';c.fillRect(43,35,168,39);c.fillStyle='#444340';c.font='bold 21px monospace';c.fillText(pink?'FLAMINGOS':'C. GAEL',53,62);
    });
    piece(book,new RoundedBoxGeometry(leafW+.008,.006,depth+.008,1,.003),cover,0,.025,0);
    top(book,print,leafW,depth,0,.0282,0);
  }
  const ring=new T.TorusGeometry(.013,.0018,5,12);
  for(let i=0;i<10;i++)piece(book,ring,wire,open?0:-leafW/2+.005,.018,-depth*.42+i*depth*.093);
  return book;
}
export function schoolKey(mark){
  const group=new T.Group(),brass=material(0xb99d61,.68),ringMetal=material(0xb4b7ac,.63);
  const shape=new T.Shape();shape.absellipse(0,0,.029,.021,0,Math.PI*2,false,0);
  const hole=new T.Path();hole.absellipse(-.007,0,.012,.009,0,Math.PI*2,true,0);shape.holes.push(hole);
  const cut=(s,m)=>{const g=new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0007,bevelSegments:1,curveSegments:10});g.rotateX(-Math.PI/2);return piece(group,g,m,0,.003,0);};
  cut(shape,brass);
  const bit=new T.Shape();bit.moveTo(.020,.006);bit.lineTo(.102,.006);bit.lineTo(.110,.001);
  for(const [x,y] of [[.101,-.005],[.094,-.002],[.088,-.010],[.079,-.003],[.072,-.009],[.061,-.005],[.047,-.005],[.047,-.009],[.021,-.009]])bit.lineTo(x,y);
  bit.closePath();cut(bit,brass);
  piece(group,new T.TorusGeometry(.022,.0017,6,22),ringMetal,-.028,.007,.004).rotation.x=1.34;
  piece(group,new RoundedBoxGeometry(.060,.005,.031,1,.002),material(0x496253),-.074,.004,.010);
  top(group,printed(128,64,c=>{c.fillStyle='#b8ae8e';c.fillRect(0,0,128,64);c.fillStyle='#373d36';c.font='bold 34px monospace';c.fillText(mark,13,45);}),.050,.025,-.075,.007,.010);
  return group;
}

const binding=new RoundedBoxGeometry(.195,.027,.275,1,.005);
const pages=new T.BoxGeometry(.184,.018,.262);
const bindingMaterial=material(0x555653),pageMaterial=material(0xd1c6a8);
const journalLoader=new T.TextureLoader();
export function pupilNotebook(entry){
  const g=new T.Group();
  piece(g,binding,bindingMaterial,0,.0135,0);
  piece(g,pages,pageMaterial,.006,.014,0);
  const map=journalLoader.load('./assets/cadernos/'+entry.art+'.webp');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  top(g,new T.MeshStandardMaterial({map,roughness:.87,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.08}),.194,.274,0,.0272,0);
  return g;
}

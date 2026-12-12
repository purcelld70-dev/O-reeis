import {age} from './patina.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {CELL,CEILING,grid,W,H,edgeWall,openAir,roomLayouts,roomTypes} from './case.js';
import {wallMount,boardX,hasWindow} from './layout.js';
import {furnishCampus} from './furnishings.js';
import {surface} from './graphics.js';

const boxGeo=new T.BoxGeometry(1,1,1);
const bevelGeo=new RoundedBoxGeometry(1,1,1,1,.09);
const cylinder=new T.CylinderGeometry(.5,.5,1,10);
const pipeEnd=new T.CylinderGeometry(.5,.5,.24,12);
const stoneGeo=new T.IcosahedronGeometry(.5,0);
const rich=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.85,...options});
const randFn=initial=>{
  let value=initial;
  return ()=>((value=Math.imul(value,1664525)+1013904223|0)>>>0)/4294967296;
};
function atlas(draw,w=512,h=512,color=T.SRGBColorSpace){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=color;tex.anisotropy=6;return tex;
}
function stencils(){
  const crack=atlas((c,w,h)=>{
    const rng=randFn(2041);
    c.clearRect(0,0,w,h);
    const fracture=(x,y,a,n,len)=>{
      c.beginPath();c.moveTo(x,y);
      for(let i=0;i<n;i++){
        x+=Math.cos(a)*(len+rng()*19);y+=Math.sin(a)*(len+rng()*19);a+=(rng()-.5)*.8;
        c.lineTo(x,y);
        if(i===2&&n>4)fracture(x,y,a+(rng()>.5?1.1:-.9),3,len*.75);
      }
      c.strokeStyle='rgba(179,200,200,.78)';c.lineWidth=n>4?2.2:1.12;c.stroke();
    };
    for(let i=0;i<11;i++)fracture(178,278,i*.56,4+(i%3),23+(i%5)*8);
  });
  const damp=atlas((c,w,h)=>{
    const rng=randFn(10871);
    c.clearRect(0,0,w,h);
    for(let i=0;i<130;i++){
      const x=w*(.13+rng()*.74),y=h*(.20+rng()*.67),length=h*(.035+rng()*.32),radius=9+rng()*39;
      const r=c.createRadialGradient(x,y,0,x,y+length*.2,radius*1.22);
      r.addColorStop(0,'rgba(15,21,15,'+(.11+rng()*.22)+')');r.addColorStop(1,'rgba(15,21,15,0)');
      c.fillStyle=r;c.fillRect(x-radius*2,y-radius*2,radius*4,radius*4);
      if(i%3===0){
        const drip=c.createLinearGradient(x,y,x,y+length);
        drip.addColorStop(0,'rgba(21,26,17,.29)');drip.addColorStop(1,'rgba(18,25,16,0)');
        c.fillStyle=drip;c.fillRect(x,y,radius*.14,length);
      }
    }
  });
  return {
    cracked:new T.MeshStandardMaterial({roughness:.81,map:crack,transparent:true,depthWrite:false,opacity:.75,side:T.DoubleSide}),
    damp:new T.MeshStandardMaterial({roughness:.96,map:damp,transparent:true,depthWrite:false,opacity:.87,side:T.DoubleSide}),
  };
}

function chalkboard(heading,lesson,geometryLesson){
  const texture=atlas((ctx,w,h)=>{
    const random=randFn(72+heading.length);
    ctx.fillStyle='#30453d';ctx.fillRect(0,0,w,h);
    for(let i=0;i<390;i++){
      ctx.fillStyle=random()>.45?'rgba(194,191,158,.032)':'rgba(12,25,23,.043)';
      ctx.fillRect(random()*w,random()*h,12+random()*100,1+random()*5);
    }
    ctx.fillStyle='#b2b8a3';ctx.font='italic 28px serif';ctx.fillText(heading,28,43);
    ctx.strokeStyle='#98a18b';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(25,52);ctx.lineTo(228,53);ctx.stroke();
    ctx.font='italic 21px serif';ctx.fillStyle='#9ca694';ctx.fillText(lesson,35,96);
    if(geometryLesson){
      ctx.beginPath();ctx.moveTo(336,137);ctx.lineTo(446,136);ctx.lineTo(337,68);ctx.closePath();ctx.stroke();
      ctx.fillText('a',377,159);ctx.fillText('b',314,110);
    }else{
      for(let i=0;i<4;i++){
        const x=336+i*35,y=117+Math.sin(i*1.7)*25;
        ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.stroke();
        if(i<3){ctx.beginPath();ctx.moveTo(x+10,y);ctx.lineTo(x+26,117+Math.sin((i+1)*1.7)*25);ctx.stroke();}
      }
    }
    for(let i=0;i<420;i++){ctx.fillStyle='rgba(38,57,48,.41)';ctx.fillRect(random()*w,random()*h,random()*4,2);}
    age(ctx,heading.length*127,.79);
  },512,164);
  return rich(0xffffff,{map:texture,roughness:.97});
}
function shapes(seed){
  const rng=randFn(seed);
  const ring=[];
  for(let i=0;i<64;i++){
    const a=i*Math.PI*2/64,r=.83+.12*Math.sin(a*5+seed)+.09*Math.sin(a*9)+rng()*.15;
    ring.push([Math.cos(a)*r,Math.sin(a)*r]);
  }
  const surfaceGeo=new T.BufferGeometry(),verts=[0,0,0],uv=[.5,.5],index=[];
  for(const [x,y] of ring){verts.push(x,y,0);uv.push((x+1)*.5,(y+1)*.5);}
  for(let i=0;i<ring.length;i++)index.push(0,i+1,(i+1)%ring.length+1);
  surfaceGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  surfaceGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  surfaceGeo.setIndex(index);surfaceGeo.computeVertexNormals();
  const edgeStarts=ring.flatMap(([x,y])=>[x,y,-.29,x*1.13,y*1.10,.61]);
  const edgeIndices=[],edgeUV=[];
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    edgeIndices.push(i*2,i*2+1,j*2+1,i*2,j*2+1,j*2);
    edgeUV.push(i/ring.length,0,i/ring.length,1);
  }
  const rim=new T.BufferGeometry();
  rim.setAttribute('position',new T.Float32BufferAttribute(edgeStarts,3));
  rim.setAttribute('uv',new T.Float32BufferAttribute(edgeUV,2));rim.setIndex(edgeIndices);rim.computeVertexNormals();
  return [surfaceGeo,rim];
}

export function dressSchool(school,fixtures,obstacles){
  const rng=randFn(6123);
  const matte=rich(0x283d38),green=surface(rich(0x687971),'concrete',{rough:.78,bump:.38}),
    chipped=surface(rich(0xb39b83),'exposed-brick',{bump:1.36}),
    plaster=surface(rich(0x736c5b),'concrete',{bump:.93}),
    ceramic=surface(rich(0x97ae9c),'ceramic',{bump:.52,rough:.71}),
    stone=surface(rich(0x8c8878),'spall',{bump:.98}),
    steel=surface(rich(0x536769),'rust',{bump:.8,rough:.80,metal:.65}),
    oxidized=surface(rich(0x674a36),'rust',{bump:1.1,rough:1,metal:.25}),
    wood=surface(rich(0x63513b),'wood',{bump:.73,rough:.92}),
    dark=rich(0x121b1d,{roughness:.79,metalness:.12}),
    paper=rich(0xb4ad8d,{side:T.DoubleSide}),
    caution=rich(0x8d6134),
    brass=rich(0x856842,{roughness:.48,metalness:.6}),
    code=new T.MeshStandardMaterial({color:0x7e6861,emissive:0xf0ab66,emissiveIntensity:1.47}),
    blue=new T.MeshStandardMaterial({color:0xabbec7,emissive:0x9edbff,emissiveIntensity:2.05});
  const decals=stencils(), plane=new T.PlaneGeometry(1,1);
  const batches=new Map();
  const batch=(mat,xyz,s,rot=0,geometry=boxGeo,rx=0,rz=0,tint=1)=>{
    const key=mat.uuid+geometry.uuid+':'+Math.floor(xyz[0]/23)+':'+Math.floor(xyz[2]/23);
    if(!batches.has(key))batches.set(key,{mat,geometry,data:[]});
    batches.get(key).data.push([xyz,s,rot,rx,rz,tint]);
  };
  const wallDecal=(mat,xx,yy,zz,dx,dz,w,h,depth=0)=>{
    const angle=Math.atan2(-dx,-dz);
    batch(mat,[xx-dx*depth,yy,zz-dz*depth],[w,h,1],angle,plane);
  };
  const terracotta=surface(rich(0xa67660),'brick',{bump:.82,rough:.96});
  const peeled=Array.from({length:5},(_,i)=>shapes(333+i*714));
  for(let z=0;z<H;z++){
    for(let x=0;x<W;x++){
      const zone=grid[z][x];if(!zone)continue;
      const xx=x*CELL,zz=z*CELL,loc=(x*37+z*59)%53;
      const hall=/^(hall|entry)$/.test(zone);
      if(hall&&loc%9===0){
        const axis=grid[z-1]?.[x]&&grid[z+1]?.[x];
        const turn=axis?0:Math.PI/2;
        batch(steel,[xx+.58,CEILING-.18,zz],[.040,CELL+.09,.040],turn,cylinder,Math.PI/2);
        batch(oxidized,[xx+.66,CEILING-.167,zz],[.040,CELL+.10,.040],turn,cylinder,Math.PI/2);
        batch(steel,[xx+.58,CEILING-.18,zz],[.092,.13,.093],turn,pipeEnd,Math.PI/2);
      }
      if(hall&&loc%13===0){
        for(let j=0;j<4+(loc%3);j++){
          const sx=.03+rng()*.08,dp=.03+rng()*.10;
          batch(j%3===0?chipped:stone,[xx+.66+(rng()-.5)*.67,.022+rng()*.018,zz+(rng()-.5)*1.81],
            [sx,.037+rng()*.068,dp],rng()*6.28,stoneGeo,rng()*.45,rng()*.45,.74+rng()*.28);
        }
        batch(paper,[xx-.52+rng()*.17,.024,zz+(rng()-.5)*1.33],[.18+rng()*.13,.14+rng()*.1,1],rng()*1.1,plane,-Math.PI/2,.44,.63);
      }
      for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
        if(!edgeWall(x,z,dx,dz)||openAir.has(zone))continue;
        const cx=xx+dx*CELL/2,cz=zz+dz*CELL/2,angle=Math.atan2(-dx,-dz);
        const ax=Math.cos(angle),az=-Math.sin(angle);
        const at=(u,y,inset)=>[cx+ax*u-dx*inset,y,cz+az*u-dz*inset];
        const salt=(x*37+z*59+dx*151+dz*83+411)%79;
        for(let row=0;row<3;row++)for(let col=0;col<7;col++){
          if((salt+col*17+row*3)%23<2)continue;
          const fractured=(salt+col*17+row*13)%37===0;
          const inset=.093+(fractured?.014:0)+(rng()-.5)*.008;
          batch(ceramic,at((col-3)*CELL/7,.183+row*.315,inset),
            [CELL/7-(fractured?.062:.011),fractured?.274:.306,.026+Number(fractured)*.012],angle,bevelGeo,0,fractured?.064:0,
            .61+rng()*.41);
        }
        batch(steel,at(0,.063,.104),[CELL-.014,.084,.04],angle,bevelGeo);
        if(hasWindow(x,z,dx,dz,salt))continue;
        if(salt%5===0)wallDecal(decals.damp,cx,1.20,cz,dx,dz,1.98,2.43,.094);
        if(salt%8===0||salt%13===0){
          const [hole,rim]=peeled[salt%5],w=.24+rng()*.52,h=.22+rng()*.68,u=(rng()-.5)*.66,y=1.19+rng()*1.19;
          batch(chipped,at(u,y,.080),[w,h,1],angle,hole,0,0,.68+rng()*.32);
          batch(plaster,at(u,y,.094),[w,h,.051],angle,rim,0,0,.78+rng()*.22);
          for(let k=0;k<6;k++){
            const a=k*1.047+salt,offset=.91+.08*Math.sin(k*13);
            batch(plaster,at(u+Math.cos(a)*w*offset,y+Math.sin(a)*h*offset,.107),
              [.043+.046*(k%3),.032+.015*(k%2),.041],angle,stoneGeo,.29,a+.6,.92);
          }
          for(let j=0;j<5;j++)batch(stone,at(u+(rng()-.5)*w*1.7,.027+rng()*.028,.15+rng()*.35),[.045+rng()*.065,.043+rng()*.06,.041+rng()*.074],rng()*6.3,stoneGeo,0,0,.67+rng()*.30);
        }
        if(roomTypes[zone]==='class'&&dx===1&&salt%3===0){
          // Water ingress above the tile line has exposed courses of staggered brickwork.
          const mid=2.42+(salt%5)*.11;
          wallDecal(decals.damp,cx,mid+.22,cz,dx,dz,1.88,2.35,.105);
          batch(chipped,at(0,mid,.111),[.84,.51,1],angle,peeled[salt%5][0]);
          for(let r=0;r<4;r++)for(let k=0;k<4;k++){
            if((r===0||r===3)&&(k===0||k===3)||r===1&&k===3)continue;
            batch(terracotta,at((k-1.5)*.283+(r%2)*.119,mid+(r-1.5)*.141,.124),
              [.27,.130,.039],angle,bevelGeo,0,0,.73+((r+k+salt)%5)*.07);
          }
        }
        if(salt%17===0&&!(roomTypes[zone]==='class'&&dz===-1)){
          const u=-.39+rng()*.4,y=1.78;
          batch(wood,at(u,y,.122),[1.34,.80,.091],angle,bevelGeo);
          batch(matte,at(u,y,.176),[1.26,.72,.022],angle,bevelGeo);
          for(let j=0;j<4;j++){
            const uu=u-.44+j*.27,yy=y+(rng()-.5)*.28;
            batch(j===1?caution:paper,at(uu,yy,.194),[.185,.25,.009],angle,boxGeo,0,(rng()-.5)*.14);
            batch(brass,at(uu,yy+.085,.210),[.018,.018,.018],angle,stoneGeo);
          }
        }
        if(salt%23===0&&hall){
          batch(oxidized,at(-.64,1.09,.137),[.17,.79,.133],angle,cylinder);
          batch(steel,at(-.64,.78,.15),[.23,.08,.20],angle,bevelGeo);
          batch(steel,at(-.64,1.49,.13),[.25,.057,.15],angle,bevelGeo);
        }
      }
    }
  }
  // Shallow caged emergency fittings on solid wall sections. The glow is depth tested.
  const honey=rich(0xb65927,{emissive:0xfd6928,emissiveIntensity:1.55,roughness:.48});
  const halo=document.createElement('canvas');halo.width=halo.height=128;
  const gc=halo.getContext('2d'),grad=gc.createRadialGradient(64,64,0,64,64,64);
  for(const [f,v] of [[0,.72],[.2,.40],[.64,.074],[1,0]])grad.addColorStop(f,'rgba(255,104,29,'+v+')');
  gc.fillStyle=grad;gc.fillRect(0,0,128,128);
  const haloMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(halo),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  for(const [x,z] of [[42.12,34],[46.46,34],[11.39,13],[20.18,13]]){
    const cx=x*CELL,cz=(z+.5)*CELL;
    const mount=(mat,dx,y,depth,w,h,d)=>batch(mat,[cx+dx,y,cz-depth],[w,h,d],0,boxGeo);
    mount(oxidized,0,2.16,.145,.52,1.01,.12);
    mount(honey,0,2.16,.221,.367,.852,.051);
    for(const side of [-1,1])mount(steel,side*.134,2.16,.255,.021,.93,.024);
    for(let k=-4;k<=4;k++)mount(steel,0,2.16+k*.10,.262,.432,.018,.028);
    batch(haloMat,[cx,2.16,cz-.294],[2.45,3.22,1],Math.PI,plane);
    const spill=new T.Mesh(new T.PlaneGeometry(1.84,3.6).rotateX(-Math.PI/2),haloMat);
    spill.position.set(cx,.014,cz-1.88);school.add(spill);
  }
  const shard=new T.IcosahedronGeometry(.5,0);
  for(let i=0;i<232;i++){
    const x=38.2+Math.sin(1.17*i)*2.4,z=i%2?32.81:34.27;
    const r=.024+.15*Math.pow(Math.sin(i*43),6);
    batch(i%4===0?oxidized:terracotta,[x*CELL,.011,z*CELL+.39*Math.cos(i*4.69)],[r,.024+r*.203,.76*r],i,shard,.14,.06);
  }
  for(const lamp of fixtures){
    const {at:v,axis,active,warm,hang=0,span=1}=lamp,rot=axis?Math.PI/2:0,bulb=warm?code:blue;
    let tube=active?bulb:dark;
    if(lamp.circuit){
      tube=bulb.clone();tube.emissive.setHex(lamp.color);
      lamp.glow=lamp.power>=60?2.2:.49;tube.emissiveIntensity=lamp.glow;
      if(lamp.fault)lamp.diffuser=tube;
    }
    const shift=(x,y,z)=>[v.x+x*Math.cos(rot)+z*Math.sin(rot),v.y+y,v.z-x*Math.sin(rot)+z*Math.cos(rot)];
    batch(steel,shift(0,0,0),[.46,.14,1.43*span],rot,bevelGeo);
    batch(dark,shift(0,-.049,0),[.38,.049,1.25*span],rot,bevelGeo);
    for(const side of [-.098,.098]){
      batch(tube,shift(side,-.083,0),[.039,1.18*span,.041],rot,cylinder,Math.PI/2);
      for(const end of [-.62,.62])batch(oxidized,shift(side,-.071,end*span),[.067,.067,.098],rot,bevelGeo);
    }
    if(hang)for(const z of [-.43,.43])batch(steel,shift(0,hang*.5,z*span),[.028,hang,.028],rot,cylinder);
    for(const z of [-.65,.65])batch(oxidized,shift(0,-.029,z),[.425,.115,.092],rot,bevelGeo);
    if(lamp.fault){
      batch(steel,shift(.16,-.27,.34),[.039,.50,.042],rot,cylinder,0,-.27);
      batch(steel,shift(-.10,-.16,.54),[.029,.32,.029],rot,cylinder,.26,.12);
    }
  }
  const room=(mat,x,z,y,size,rot=0,geo=bevelGeo,rx=0,rz=0,tint=1)=>batch(mat,[x*CELL,y,z*CELL],size,rot,geo,rx,rz,tint);
  const collide=(x,z,w,d,height)=>obstacles.push({x:x*CELL,z:z*CELL,w:w*.5,d:d*.5,height});
  const boards=[chalkboard('Geometria','Relações no triângulo',true),chalkboard('Ciências','A cadeia alimentar',false)];
  const pictureLoader=new T.TextureLoader();
  const prints=['botanica','astronomia','arquivo'].map(name=>{
    const map=pictureLoader.load('./assets/campus/'+name+'.webp',tex=>{
      const c=document.createElement('canvas');c.width=384;c.height=496;
      const ctx=c.getContext('2d');ctx.drawImage(tex.image,0,0,c.width,c.height);
      age(ctx,name.length*77,1.13);tex.image=c;tex.needsUpdate=true;
    });
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return rich(0xffffff,{map,roughness:.86});
  });
  const veneer=surface(rich(0xd0bca1),'veneer',{bump:.45,rough:.86});
  const cabinet=surface(rich(0x9da49a),'cabinet-metal',{bump:.38,rough:.8,metal:.45});
  const enamel=surface(rich(0x7f9990),'locker-enamel',{bump:.53,rough:.67,metal:.42});
  const oak=surface(rich(0xd3bc97),'bench-oak',{bump:.60,rough:.88});
  const labelMap=atlas(ctx=>{
    ctx.fillStyle='#beb399';ctx.fillRect(0,0,256,72);ctx.fillStyle='#37453d';ctx.font='bold 34px monospace';
    ctx.fillText('ARQUIVO',10,37);ctx.fillRect(11,45,229,2);
  },256,72);
  const archiveLabel=rich(0xe8e5ca,{map:labelMap});
  const dial=atlas(ctx=>{
    ctx.fillStyle='#d6caa6';ctx.fillRect(0,0,512,512);
    ctx.translate(256,256);
    for(let i=0;i<60;i++){
      ctx.fillStyle='#27251d';ctx.fillRect(-2,-234,i%5?3:7,i%5?13:25);
      ctx.rotate(Math.PI/30);
    }
    ctx.font='bold 41px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let n=1;n<=12;n++){
      const angle=n*Math.PI/6;
      ctx.fillText(n,Math.sin(angle)*180,-Math.cos(angle)*180);
    }
    ctx.font='bold 20px serif';ctx.fillStyle='#514332';ctx.fillText('CADI',0,-82);
    const dust=randFn(381);
    for(let i=0;i<6500;i++){
      ctx.fillStyle='rgba(59,37,21,'+dust()*.23+')';ctx.fillRect(dust()*512-256,dust()*512-256,1+dust()*4,1+dust()*2);
    }
  });
  const clockFace=rich(0xfff8eb,{map:dial});
  const faceGeo=new T.CircleGeometry(.5,48);
  const library=atlas((ctx,w,h)=>{
    ctx.fillStyle='#bda67c';ctx.fillRect(0,0,w,h);
    ctx.textAlign='center';ctx.font='bold 30px serif';ctx.fillStyle='#302821';
    ctx.fillText('CADI',w/2,33);ctx.fillRect(10,39,w-20,2);ctx.font='25px monospace';ctx.fillText('813.5',w/2,69);age(ctx,19);
  },120,80);
  const tag=rich(0xffffff,{map:library});
  const clockRing=new T.TorusGeometry(.475,.025,6,48);
  const casing=new T.CylinderGeometry(.5,.5,1,48);
  function classroomClock(x,z0){
    const z=z0-.5,y=2.73;
    room(dark,x,z+.135/CELL,y,[.476,.092,.476],0,casing,Math.PI/2);
    room(clockFace,x,z+.184/CELL,y,[.436,.436,1],0,faceGeo);
    room(oxidized,x,z+.183/CELL,y,[.466,.466,.51],0,clockRing);
    for(const [angle,length,width,mat] of [[.31,.11,.014,dark],[2.01,.178,.008,dark],[-.96,.182,.004,oxidized]]){
      room(mat,x+Math.sin(angle)*length*.43/CELL,z+.192/CELL,y+Math.cos(angle)*length*.43,
        [width,length,.005],0,boxGeo,0,-angle);
    }
    room(brass,x,z+.199/CELL,y,[.026,.017,.026],0,cylinder,Math.PI/2);
  }
  function framedPrint(x,z,art){
    const y=2.08,w=.82,h=1.04;
    room(wood,x,z,y,[w+.083,h+.083,.055],0,boxGeo);
    room(brass,x,z+.033/CELL,y,[w+.012,h+.012,.014],0,boxGeo);
    for(const side of [-1,1]){
      room(oak,x+side*.432/CELL,z+.049/CELL,y,[.046,1.13,.054]);
      room(oak,x,z+.049/CELL,y+side*.543,[.83,.045,.055]);
      room(oxidized,x,z+.066/CELL,y+side*.519,[.81,.008,.007],0,boxGeo);
      for(const sx of [-1,1])room(brass,x+sx*.432/CELL,z+.078/CELL,y+side*.535,[.011,.006,.011],0,cylinder,Math.PI/2);
    }
    room(prints[art],x,z+.042/CELL,y,[w,h,1],0,plane);
  }
  // Service lockers sit against the east wall inside the entrance vestibule.
  for(let i=0;i<3;i++){
    const x=28.5-.39/CELL,z=36.8+i*.69/CELL;
    room(cabinet,x,z,1.23,[.63,2.36,.67],0,bevelGeo);
    room(enamel,x-.329/CELL,z,1.24,[.029,2.26,.598],0,boxGeo);
    for(let k=0;k<4;k++)room(dark,x-.346/CELL,z,2.10-k*.041,[.012,.014,.31],0,boxGeo);
    room(brass,x-.357/CELL,z+.194/CELL,1.0,[.047,.142,.026]);
    collide(x,z,.69,.67,2.41);
  }
  // Storage is set against the back or end wall of its room.
  for(const [zone,[x0,z0,x1,z1]] of Object.entries(roomLayouts)){
    if(roomTypes[zone]==='admin'){
      framedPrint(x0+.20,z0-.5+.15/CELL,2);
      // Archive binders stand on each cabinet, clear of the doorway.
      for(let j=0;j<7;j++){
        const bx=x1-.28+(j-3)*.040,bz=z0-.5+.37/CELL;
        room(j%3===0?green:wood,bx,bz,2.295,[.095,.30,.24],0,boxGeo);
        room(paper,bx,bz+.125/CELL,2.30,[.059,.099,.009],0,boxGeo);
      }
      for(let i=0;i<2;i++){
        const x=x1-.28-i*.74,z=z0-.5+.37/CELL;
        room(cabinet,x,z,1.09,[1.48,2.11,.52]);
        for(let row=0;row<4;row++){
          const y=.38+row*.46;
          room(enamel,x,z+.269/CELL,y,[1.40,.415,.070]);
          room(archiveLabel,x-.29/CELL,z+.308/CELL,y+.025,[.19,.054,1],0,plane);
          room(brass,x,z+.321/CELL,y+.087,[.18,.053,.042]);
        }
        collide(x,z,1.48,.60,2.16);
      }
    }
    if(roomTypes[zone]==='class'){
      const mid=boardX(zone);
      framedPrint(x1+.10,z0-.5+.15/CELL,(x0+z0)%2);
      // A shallow teacher's desk faces the aisle beside the board.
      const tx=x1+.5-.48/CELL,tz=z0+.04;
      room(veneer,tx,tz,.78,[.73,.055,1.40]);
      room(steel,tx+.22/CELL,tz,.48,[.045,.53,1.19],0,boxGeo);
      for(const dz of [-.56,.56]){
        for(const dx of [-.28,.28])room(steel,tx+dx/CELL,tz+dz/CELL,.38,[.035,.76,.035],0,boxGeo);
      }
      room(wood,tx,tz+.42/CELL,.631,[.60,.21,.40]);
      room(brass,tx-.309/CELL,tz+.42/CELL,.66,[.031,.024,.13],0,boxGeo);
      room(green,tx,tz-.34/CELL,.826,[.27,.035,.34],-.08,boxGeo);
      room(paper,tx,tz-.32/CELL,.847,[.232,.013,.288],-.08,boxGeo);
      collide(tx,tz,.73,1.40,.85);
      if(zone!=='layans'){
        classroomClock(mid,z0);
        for(const dy of [-.51,.51])room(oak,mid,z0-.428+.048/CELL,1.72+dy,[3.405,.061,.049]);
        for(const side of [-1,1])room(oak,mid+side*1.67/CELL,z0-.428+.048/CELL,1.72,[.061,.99,.049]);
        room(boards[(x0+z0)%2],mid,z0-.428+.046/CELL,1.72,[3.28,.96,1],0,plane);
        for(let i=0;i<3;i++)room(paper,mid+(i-.5)*.048,z0-.428+.15/CELL,1.239,[.087,.018,.020],.14*i,boxGeo);
        room(wood,mid+.30,z0-.428+.15/CELL,1.25,[.16,.038,.063]);
      }
      const x=x0+.03,z=z0-.375;
      room(wood,x,z,.87,[1.67,1.67,.072]);
      for(const side of [-1,1])room(veneer,x+side*.817/CELL,z+.077,.87,[.045,1.67,.49]);
      room(veneer,x,z+.077,1.714,[1.73,.062,.52]);
      room(dark,x,z+.017,.88,[1.58,1.53,.025]);
      for(const y of [.22,.63,1.03,1.43]){
        room(veneer,x,z+.11,y,[1.63,.062,.43]);
        // Books rest on the shelf; the foil bands and library tags sit on the outward spines.
        for(let j=0;j<12;j++){
          const bx=x+((j-5.5)*.101+(j<6?-.052:.052))/CELL;
          const h=.213+.069*Math.sin(8*j+y*34)**2,front=z+.16;
          room([wood,caution,green,oxidized,dark][(j+x0)%5],bx,front-.105/CELL,y+.031+h*.5,
            [.092,h,.209],0,boxGeo,0,0,.79+.18*Math.cos(j+y));
          room(tag,bx,front+.004/CELL,y+.087,[.053,.037,1],0,plane);
          room(brass,bx,front+.004/CELL,y+h-.021,[.079,.006,.005],0,boxGeo);
        }
      }
      collide(x,z+.077,1.73,.58,1.76);
    }
    if(roomTypes[zone]==='bath'){
      for(let i=0;i<2;i++){
        const x=x0+.7+i*1.11,z=z0-.14;
        room(ceramic,x,z,.40,[.47,.61,.73]);
        room(paper,x,z+.134,.71,[.44,.073,.49]);
        room(ceramic,x,z-.28,.82,[.44,.48,.23]);
        room(steel,x+.36,z+.31,1.27,[.052,1.97,.83]);
      }
    }
  }
  for(const [id,z] of [['canteen',21.78],['kitchen',21.82]]){
    const [x0,,x1]=roomLayouts[id];
    for(let x=x0+.45;x<x1-.15;x+=.87){
      room(steel,x,z,.59,[1.81,1.14,.72]);room(wood,x,z,1.18,[1.85,.070,.76]);
      room(dark,x,z+.179,.84,[1.60,.40,.035]);room(brass,x,z+.195,.94,[.222,.032,.044]);
      collide(x,z,1.81,.76,1.22);
      if(id==='kitchen')for(const k of [-.13,.07])room(oxidized,x+k,z,1.26,[.174,.098,.174],0,cylinder);
    }
  }
  for(const z of [5.19,6.38,7.57,8.76,9.84]){
    const x=12;
    room(wood,x,z,.488,[6.24,.094,.459]);
    room(wood,x,z-.123,.913,[6.24,.176,.082]);
    for(const leg of [-1.18,-.39,.39,1.18])room(steel,x+leg,z,.217,[.055,.43,.38]);
    collide(x,z,6.24,.52,.99);
  }
  const globeMap=atlas(ctx=>{
    ctx.fillStyle='#476975';ctx.fillRect(0,0,512,512);ctx.fillStyle='#89966c';
    for(const points of [[[39,110],[102,89],[168,115],[137,151],[117,178],[82,164]],[[126,185],[167,197],[181,229],[147,332],[130,269]],[[228,139],[277,128],[298,165],[274,245],[242,211]],[[247,115],[298,84],[405,98],[462,124],[389,165],[348,151],[322,191],[296,131]],[[384,245],[423,225],[449,257],[416,270]]]){
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
    }
  });
  furnishCampus(batch,obstacles,{wood,veneer,oak,enamel,steel,green,caution,paper,dark,brass,cabinet,ceramic,
    globe:rich(0xffffff,{map:globeMap}),mirror:rich(0x778c8d,{metalness:.58,roughness:.31}),
    sand:surface(rich(0xb4a174),'spall',{bump:.45,rough:1}),box:boxGeo,bevel:bevelGeo,cyl:cylinder});
  const obj=new T.Object3D();
  for(const {mat,geometry,data} of batches.values()){
    const group=new T.InstancedMesh(geometry,mat,data.length);
    group.receiveShadow=!mat.transparent;
    // Thin decals and trim receive shadows but do not add lists of small shadow casters.
    group.castShadow=geometry===bevelGeo&&mat!==ceramic&&data.length<215&&!mat.transparent;
    data.forEach(([xyz,size,rot,rx,rz,tint],i)=>{
      obj.position.fromArray(xyz);obj.scale.fromArray(size);obj.rotation.set(rx,rot,rz,'YXZ');obj.updateMatrix();
      group.setMatrixAt(i,obj.matrix);
      if(tint!==1)group.setColorAt(i,new T.Color(tint,tint,tint));
    });
    school.add(group);
  }
  const makeBox=(group,mat,x,y,z,w,h,d)=>{
    const o=new T.Mesh(bevelGeo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o);o.receiveShadow=true;o.castShadow=true;return o;
  };
  const lockerTrails=[];
  for(const [x,z,ry,count] of [[7.6,11.66,0,3],[18.3,11.66,0,3],[40.5,32.69,0,3],[3.9,34.31,Math.PI,3],[49.40,34.29,Math.PI,3]]){
    const wall=wallMount(x,z,ry,count*.56,.51,'hall');
    lockerTrails.push([...wall.at,wall.face,count]);
  }
  for(const [x,z,ry,count] of lockerTrails){
    const cluster=new T.Group();cluster.position.set(x*CELL,0,z*CELL);cluster.rotation.y=ry;school.add(cluster);
    collide(x,z,Math.abs(Math.cos(ry))*count*.56+Math.abs(Math.sin(ry))*.61,Math.abs(Math.sin(ry))*count*.56+Math.abs(Math.cos(ry))*.61,2.41);
    for(let i=0;i<count;i++){
      const xx=(i-(count-1)*.5)*.56, depth=.51, h=2.36;
      makeBox(cluster,i%2?steel:green,xx,1.23,0,.548,h,depth);
      makeBox(cluster,dark,xx,1.23,.249,.483,h-.13,.048);
      makeBox(cluster,oxidized,xx,.10,.009,.541,.13,.51);
      const hinge=new T.Group();hinge.position.set(xx-.24,1.23,.29);cluster.add(hinge);
      hinge.rotation.y=i===1?-.50:i===3?-.24:0;
      makeBox(hinge,i%2?green:steel,.245,0,0,.478,2.22,.047);
      for(let j=0;j<5;j++)makeBox(hinge,dark,.25,.85-j*.043,.028,.273,.013,.017);
      makeBox(hinge,brass,.42,-.045,.048,.037,.122,.034);
      makeBox(hinge,oxidized,.44,-.10,.036,.056,.07,.034);
    }
  }
}

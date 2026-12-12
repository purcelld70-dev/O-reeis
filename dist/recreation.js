import {trailNetwork} from './landscape.js';
import {age} from './patina.js';
import {treeStem,barkFinish,leafFinish,spray,twig,foliage} from './relief.js';
import * as T from 'three';
import {surface} from './graphics.js';
import {CELL} from './layout.js';

export function furnishRecreation({aim,piece,solid,bench,picnic,m,sphere,ring}){
  const crown=new T.IcosahedronGeometry(.5,1);

  const tube=new T.CylinderGeometry(.5,.5,1,24,1,true);
  const trunkMaterial=barkFinish,stem=treeStem();

  const red=m.caution.clone();red.color.setHex(0xa44736);
  const blue=m.green.clone();blue.color.setHex(0x356879);
  const rope=m.wood.clone();rope.color.setHex(0x886e48);
  const spinningDeck=surface(new T.MeshStandardMaterial({color:0x608595}),'locker-enamel',{bump:1.08,metal:.46,rough:.75});
  const tunnelPaint=blue.clone();tunnelPaint.side=T.DoubleSide;
  const limb=new T.CylinderGeometry(.21,.57,1,8,1,true);
  function bar(mat,a,b,d){
    const delta=b.map((v,i)=>v-a[i]),len=Math.hypot(...delta);
    const [x,y,z]=a.map((v,i)=>v+delta[i]/2);
    piece(mat,x,y,z,d,len,d,mat===trunkMaterial?limb:m.cyl,Math.acos(delta[1]/len),0,Math.atan2(delta[0],delta[2]));
  }
  function roundabout(){
    piece(m.steel,0,.20,0,.42,.40,.42,m.cyl);
    piece(spinningDeck,0,.425,0,3.20,.15,3.20,new T.CylinderGeometry(.5,.5,1,48));
    piece(m.steel,0,.356,0,3.04,.04,3.04,m.cyl);
    piece(m.steel,0,.514,0,.45,.02,.45,m.cyl);
    piece(m.caution,0,.532,0,.29,.032,.29,m.cyl);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9,c=Math.cos(a),s=Math.sin(a);
      piece(m.steel,c*1.437,.508,s*1.437,.039,.021,.039,m.cyl);
      if(i%3===0)bar(m.steel,[c*.21,.50,s*.21],[c*1.47,.50,s*1.47],.014);
    }
    piece(m.caution,0,.514,0,3.16,.025,3.16,ring,Math.PI/2);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
      for(const r of [.56,1.27]){
        piece(m.steel,c*r,.529,s*r,.127,.046,.127,m.cyl);
        piece(m.caution,c*r,.595,s*r,.063,.098,.063,m.cyl);
      }
      bar(m.steel,[c*.56,.49,s*.56],[c*.56,1.08,s*.56],.055);
      bar(m.steel,[c*1.27,.49,s*1.27],[c*1.27,1.08,s*1.27],.055);
      bar(i%2?red:m.caution,[c*.56,1.08,s*.56],[c*1.27,1.08,s*1.27],.075);
    }
    solid(3.14,3.14,1.13);
  }
  aim(45.9,6.75);roundabout();
  aim(37.9,3.78);
  piece(tunnelPaint,0,.88,0,1.43,3.48,1.43,tube,Math.PI/2);
  for(let j=-3;j<=3;j++)piece(j%3?blue:m.caution,0,.88,j*.55,1.59,1.59,.64,ring);
  for(const z of [-1.13,1.13])for(const x of [-.46,.46])piece(m.wood,x,.22,z,.19,.43,.26);
  solid(1.60,3.55,1.60);

  trailNetwork(aim,piece);
  function tree(x,z,h,seed,fruit=false){
    aim(x,z,seed*1.83);
    piece(trunkMaterial,0,h*.33,0,h*.081,h*.66,h*.079,stem);
    for(let k=0;k<3;k++){
      const a=seed+k*2.094,c=Math.cos(a),s=Math.sin(a),r=h*(.13+.028*(k%2));
      const fork=[r*c*.44,h*(.50+.028*k),r*s*.52];
      bar(trunkMaterial,[0,h*(.34+.047*k),0],fork,h*.051);
      bar(trunkMaterial,fork,[r*c,h*(.66+.025*k),r*s],h*.038);
      for(let j=0;j<4;j++){
        const az=a+j*1.62,ox=Math.cos(az)*h*.076,oz=Math.sin(az)*h*.076,cy=h*(.69+.042*j+.013*k);
        piece(leafFinish,c*r+ox,cy,s*r+oz,h*(.54+.035*(j%2)),h*.49,h*.26,spray,-.38+.23*j,.39*Math.sin(seed+j),az);
        const tip=[r*c+ox*2.8,cy-h*.102,r*s+oz*2.8];
        if(j%2===0)bar(trunkMaterial,fork,tip,h*.023);
        piece(foliage,tip[0],tip[1],tip[2],h*.283,h*.26,h*.173,twig,.67+.41*Math.sin(seed+j),.18*j,az);
        if(j===1)piece(leafFinish,tip[0],cy,tip[2],h*.45,h*.28,h*.29,spray,1.13,.45,az);
      }
      if(fruit&&k!==1){
        for(let j=0;j<3;j++)piece(m.caution,c*r+(j-1)*.32,h*.55+.14*(j%2),s*r+.22,.13,.14,.13,sphere);
      }
    }
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3+.6;
      const distance=h*(.065+.018*Math.sin(seed+k));
      piece(foliage,Math.cos(a)*distance,.135,Math.sin(a)*distance,.57,.39,.32,twig,.42,.21,a);
      bar(trunkMaterial,[0,.19,0],[Math.cos(a)*h*.105,.035,Math.sin(a)*h*.105],.11);
    }
    solid(h*.09,h*.09,h);
  }
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const seed=i*7+j,x=54.7+i*3.0+.55*Math.sin(seed*3),z=3.8+j*2.98+.44*Math.cos(seed*5);
    if(Math.abs(z-7.2)<1.04||Math.abs(x-61)<1.26||Math.abs(z-13.7)<.96||Math.abs(x-77)<1)continue;
    tree(x,z,5.1+(seed%5)*.68,seed);
  }
  for(let i=0;i<15;i++)for(let j=0;j<5;j++){
    const x=56.7+i*3.6,z=21.4+j*3.63,seed=i*11+j;
    if(Math.abs(z-27.5)<1.5||Math.abs(z-32.9)<1.1||Math.abs(x-61)<1.25||Math.abs(x-94)<1.25)continue;
    tree(x,z,3.4+(seed%5)*.22,seed,true);
  }
  for(const [x,z] of [[80,3.8],[81,15.1],[86,18.5],[91,4],[96,3.7],[98,15.5],[102,5],[108.8,4.4],[109.1,10.6],[109,18]])tree(x,z,5.4,Math.round(x+z));
  function tower(){
    for(const x of [-1.08,1.08])for(const z of [-1.08,1.08]){
      piece(m.wood,x,1.51,z,.16,3.03,.16,m.bevel);
      piece(m.steel,x,.18,z,.174,.31,.174);
    }
    for(let i=-4;i<=4;i++)piece(m.veneer,i*.255,1.31,0,.245,.13,2.33);
    for(const z of [-1.08,1.08]){
      piece(red,0,2.21,z,2.12,.10,.09,m.bevel);
      for(let j=-2;j<=2;j++)piece(m.green,j*.36,1.78,z,.10,.82,.095);
    }
    for(const s of [-1,1])piece(blue,s*.71,3.15,0,1.63,.12,2.92,m.box,0,s*.36);
  }
  aim(83.8,9.3);
  for(const t of [-1,1]){
    aim(83.8+t*3.0/CELL,9.3);tower();
  }
  aim(83.8,9.3);
  for(let i=-6;i<=6;i++){
    const x=i*.300,y=1.13+.18*(x/1.90)**2;
    piece(m.wood,x,y,0,.277,.084,1.12);
    for(const z of [-.58,.58]){
      piece(rope,x,y+.39,z,.032,.78,.032,m.cyl);
      if(i<6){const nx=x+.30,ny=1.13+.18*(nx/1.90)**2;bar(rope,[x,y+.78,z],[nx,ny+.78,z],.046);}
    }
  }
  for(const s of [-1,1])bar(m.steel,[-4.11,1.28,s*.48],[-5.03,.09,s*.48],.064);
  for(let i=0;i<6;i++){const x=-5.03+i*.163,y=.12+i*.21;bar(m.wood,[x,y,-.48],[x,y,.48],.097);}
  piece(m.caution,5.72,.72,0,3.5,.12,.88,m.box,0,-.38);
  for(const s of [-1,1])bar(red,[4.12,1.52,s*.45],[7.30,.23,s*.45],.105);
  solid(12.48,2.4,3.51,1.16);
  // Timber climbing wall with individual cast holds, bolt heads and braced feet.
  aim(88.9,10.0,-.28);
  for(let j=0;j<9;j++)piece(m.wood,(j-4)*.42,1.44,0,.406,2.79,.13,m.bevel);
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const x=(c-2)*.66+.12*Math.sin(9*c+r),y=.39+r*.47+.06*Math.cos(r+c);
    piece([blue,m.caution,red,m.green][(r+c)%4],x,y,.123,.22,.145,.159,crown,0,.31*(r-c));
    piece(m.steel,x,y,.197,.032,.032,.018,sphere);
  }
  for(const x of [-1.65,1.65])bar(m.steel,[x,2.65,-.09],[x,.06,-1.27],.114);
  solid(3.8,1.46,2.9,0,-.5);
  aim(93,12.5);
  piece(m.steel,0,1.70,0,.15,3.4,.15,m.cyl);
  for(let k=0;k<6;k++){
    const a=k*Math.PI/3,b=a+Math.PI/3;
    const point=(angle,t)=>[Math.cos(angle)*2.6*t,3.4*(1-t)+.06,Math.sin(angle)*2.6*t];
    bar(rope,point(a,.012),point(a,1),.065);
    for(let j=1;j<=5;j++)bar(j%2?rope:blue,point(a,j/5),point(b,j/5),.048);
    piece(m.steel,Math.cos(a)*2.6,.12,Math.sin(a)*2.6,.19,.22,.19,m.cyl);
  }
  solid(5.30,4.7,3.46);
  aim(99.2,10.8,.22);
  for(const x of [-2.58,2.58])for(const z of [-.76,.76]){
    piece(blue,x,1.18,z,.094,2.36,.094,m.cyl);
  }
  for(const z of [-.76,.76])bar(red,[-2.60,2.32,z],[2.60,2.32,z],.10);
  for(let i=-4;i<=4;i++)bar(m.caution,[i*.58,2.31,-.76],[i*.58,2.31,.76],.067);
  for(const x of [-2.58,2.58])for(let j=1;j<6;j++)bar(blue,[x,j*.34,-.76],[x,j*.34,.76],.060);
  solid(5.29,1.60,2.4);
  for(let i=0;i<10;i++){
    const x=83+i*.98,z=14.2+.54*Math.sin(i*.85),h=.27+(i%4)*.103;
    aim(x,z);piece(m.wood,0,h*.5,0,.74,h,.74,m.cyl);piece(m.veneer,0,h+.009,0,.65,.022,.65,m.cyl);solid(.7,.7,h);
  }
  for(const [x,z,yaw] of [[100,14.4,.35],[102.1,14.1,-.47],[104,14.0,.14]]){
    aim(x,z,yaw);piece(m.wood,0,.49,0,4.3,.18,.25,m.bevel);
    for(const dx of [-1.62,1.62])piece(blue,dx,.21,0,.37,.42,.48);
    solid(4.3,.48,.6);
  }
  function bed(x,z){
    aim(x,z);
    piece(trunkMaterial,0,.15,0,4.12,.25,1.23);
    for(const side of [-1,1]){
      piece(m.wood,0,.20,side*.68,4.39,.38,.11,m.bevel);
      piece(m.wood,side*2.13,.20,0,.11,.38,1.36,m.bevel);
    }
    for(let i=-4;i<=4;i++)for(const side of [-1,1]){
      const h=.27+.055*((5+i)%3);
      piece(foliage,i*.415,.33+h*.31,side*.28,.56,h*1.2,.45,twig,.3,side*.31,i*2.71);
    }
    solid(4.39,1.45,.65);
  }
  for(let i=0;i<8;i++){bed(65+i*4.36,30.7);bed(65+i*4.36,35.5);}
  for(const [x,z,angle] of [[56,8.25,.04],[63,8.3,0],[72,8.25,0],[66,12.7,Math.PI],[75,12.7,Math.PI],[82,6.1,Math.PI],[89,6.1,Math.PI],[96,6.1,Math.PI],[102,8.4,0],[85,18.05,0],[96,18.1,0],[66,26.4,Math.PI],[76,26.4,Math.PI],[87,28.7,0],[97,28.7,0],[104,31.3,-1.57]]){
    aim(x,z,angle);bench(2.63);
  }
  for(const [x,z] of [[58,11.6],[65.9,9.8],[74,10.2],[80.2,12.2],[106.5,10.7],[106.4,13.6],[63.6,24.3],[81.3,25.1],[104.1,29.9]])picnic(x,z);
  function board(x,z,label){
    aim(x,z);
    for(const dx of [-.76,.76])piece(trunkMaterial,dx,.93,0,.12,1.86,.12);
    piece(m.wood,0,1.57,0,1.87,.66,.10,m.bevel);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=152;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#294c43';ctx.fillRect(0,0,512,152);ctx.strokeStyle='#b4ab81';ctx.lineWidth=4;ctx.strokeRect(7,7,498,138);
    ctx.fillStyle='#dac79c';ctx.font='bold 23px Georgia,serif';ctx.textAlign='center';ctx.fillText('C A D I    /    R E C R E I O',256,49);
    ctx.fillStyle='#f0e8cf';ctx.font='bold 39px Georgia,serif';ctx.fillText(label,256,109,461);
    age(ctx,Math.round(x*311),1.78);
    for(const side of [-1,1])for(const dx of [-.83,.83])for(const y of [1.35,1.79])
      piece(m.brass,dx,y,side*.062,.032,.032,.017,sphere);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const signMat=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.0011,roughness:.89});
    piece(signMat,0,1.57,.058,1.78,.578,1,new T.PlaneGeometry(1,1));
    piece(signMat,0,1.57,-.058,1.78,.578,1,new T.PlaneGeometry(1,1),0,0,Math.PI);
    solid(1.87,.14,1.88);
  }
  board(54.5,8.45,'BOSQUE DO RECREIO');board(80.3,8.45,'PARQUE DE AVENTURA');board(57.9,26.5,'POMAR PEDAGÓGICO');
  for(const [x,z,a] of [[82.05,9.6,0],[45.18,7.25,Math.PI/2]]){
    aim(x,z,a);
    piece(m.steel,0,1.81,-.55,.12,3.62,.12,m.cyl);
    piece(m.steel,0,3.62,-.25,.12,.08,.66);
    piece(m.steel,0,.16,-.55,.25,.32,.25,m.cyl);
    solid(.26,.26,3.68,0,-.55);
  }
}

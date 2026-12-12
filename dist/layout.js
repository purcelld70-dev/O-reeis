export const CELL=3.05, CEILING=4.50, W=113, H=43;
export const grid=Array.from({length:H},()=>Array(W).fill(''));
export const zones={hall:'Corredores',entry:'Entrada principal'};
export const roomLayouts={};
export const zoneLabels={};
export const roomTypes={hall:'hall',entry:'hall'};
export const roomEntrances={};
export const thresholds={};
export const eastGrounds=new Set(['bosque','aventura','pomar']);
export const openAir=new Set(['patio','park',...eastGrounds]);
const paint=(zone,x0,z0,x1,z1)=>{
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)grid[z][x]=zone;
};
function room(id,name,mini,type,bounds,gates){
  zones[id]=name;roomTypes[id]=type;roomLayouts[id]=bounds;roomEntrances[id]=gates;
  const [a,b,c,d]=bounds;
  zoneLabels[id]=[(a+c)*.5,(b+d)*.5,mini];
  paint(id,...bounds);
  if(type==='class'||type==='admin'){
    thresholds[id]=gates.map(([x,z])=>{
      const ix=Math.max(a,Math.min(c,x)),iz=Math.max(b,Math.min(d,z)),dx=x-ix,dz=z-iz;
      grid[z][x]='hall';
      return {inside:[ix,iz],outside:[x,z],dx,dz,at:[ix+dx*.5,iz+dz*.5]};
    });
    roomEntrances[id]=thresholds[id].map(t=>t.inside);
  }else for(const [x,z] of gates)grid[z][x]=id;
}

// North is the court side. The entrance and parking face south.
paint('hall',2,12,50,13);
paint('hall',2,18,13,18);paint('hall',36,18,50,18);
paint('hall',2,24,50,24);
paint('hall',2,28,50,28);
paint('hall',2,33,50,34);
paint('hall',13,13,15,28);paint('hall',34,13,36,28);
paint('hall',2,13,2,33);paint('hall',51,13,51,34);
paint('hall',23,25,25,28);paint('hall',26,25,26,27);
paint('entry',23,35,28,39);

room('chapel','Capela','CAPELA','special',[9,3,15,10],[[12,11]]);
room('court','Quadra poliesportiva','QUADRA','special',[17,2,31,10],[[24,11],[28,11]]);
room('park','Parque infantil','PARQUE','common',[34,3,48,10],[[39,11],[46,11]]);
room('patio','Pátio do intervalo','PÁTIO','common',[16,14,33,21],[[20,14],[29,14],[16,17],[33,17]]);
room('canteen','Cantina','CANTINA','common',[16,22,22,26],[[15,24],[23,25]]);
room('kitchen','Cozinha','COZINHA','special',[28,22,32,26],[[30,21],[33,24]]);
room('w1a','Sala 1A · ala oeste','1A','class',[3,14,7,17],[[5,13]]);
room('w1b','Sala 1B · ala oeste','1B','class',[8,14,12,17],[[9,13]]);
room('w2a','Sala 2A','2A','class',[3,19,7,22],[[2,21],[5,23]]);
room('classroom','Sala 2B · nº 19','2B / 19','class',[8,19,12,22],[[9,23]]);
room('e9a','Sala 9A','9A','class',[37,14,44,17],[[42,13]]);
room('e9b','Sala 9B','9B','class',[45,14,50,17],[[48,13]]);
room('e1a','Sala 1A · ala leste','1A','class',[37,19,44,22],[[42,23]]);
room('e1b','Sala 1B · ala leste','1B','class',[45,19,50,22],[[48,23]]);
room('bathKid','Banheiro infantil','INF.','bath',[3,25,6,26],[[5,27]]);
room('bathElem','Banheiro fundamental','FUND.','bath',[8,25,11,26],[[9,27]]);
room('bathHigh','Banheiro do médio','MÉDIO','bath',[45,25,50,26],[[48,27]]);
room('w3a','Sala 3A','3A','class',[3,29,7,32],[[5,33]]);
room('w3b','Sala 3B','3B','class',[8,29,12,32],[[9,33]]);
room('w4a','Sala 4A','4A','class',[2,36,7,40],[[5,35]]);
room('w4b','Sala 4B','4B','class',[8,36,12,40],[[9,35]]);
room('treasury','Tesouraria','TES.','admin',[13,29,16,31],[[15,32]]);
room('secretary','Secretaria','SECRET.','admin',[18,29,22,31],[[20,32]]);
room('office','Sala da direção','DIREÇÃO','admin',[24,29,28,31],[[26,32]]);
room('coord','Coordenação','COORD.','admin',[30,29,34,31],[[32,32]]);
room('guidance','Orientação','ORIENT.','admin',[36,29,40,31],[[38,32]]);
room('e7a','Sala 7A','7A','class',[41,29,46,32],[[43,33]]);
room('layans','Sala 7B · sala do Layan','7B','class',[47,29,51,32],[[48,33]]);
room('e8a','Sala 8A','8A','class',[41,36,46,40],[[43,35]]);
room('e8b','Sala 8B','8B','class',[47,36,51,40],[[48,35]]);

// The recreation wing has two entrances to the original school plus a loop around the grove.
room('bosque','Bosque do recreio','BOSQUE','common',[54,3,77,17],[[49,7],[61,17]]);
room('aventura','Parque de aventura','AVENTURA','common',[78,3,110,19],[[78,8],[94,19]]);
room('pomar','Pomar pedagógico','POMAR','common',[55,20,110,37],[[52,27],[52,28]]);
paint('bosque',49,6,53,8);
paint('pomar',60,18,62,19);
paint('pomar',52,27,54,28);

// Restore the one-cell partitions wherever a classroom borders a corridor.
export function edgeWall(x,z,dx,dz){
  const a=grid[z]?.[x],b=grid[z+dz]?.[x+dx];
  if(!a||!b)return !!a;
  if(a===b||a==='entry'||b==='entry')return false;
  if((eastGrounds.has(a)||eastGrounds.has(b))&&openAir.has(a)&&openAir.has(b))return false;
  if(a!=='hall'&&b!=='hall')return true;
  const room=a==='hall'?b:a;
  const rx=a==='hall'?x+dx:x,rz=a==='hall'?z+dz:z;
  if(thresholds[room]){
    const sign=a===room?1:-1;
    return !thresholds[room].some(t=>t.inside[0]===rx&&t.inside[1]===rz&&t.dx===sign*dx&&t.dz===sign*dz);
  }
  return !roomEntrances[room]?.some(([gx,gz])=>gx===rx&&gz===rz);
}
export const pitchDimensions={length:28,width:15,center:[24,6],height:8.45};
export const exitCell=[25,39.42];
export const officeApproach=[26,thresholds.office[0].at[1]+1.06/CELL];
export const officeRetreat=[[34,33],[22,34],[14,34],[35,28],[44,34],[26,38]];
export const patrolPoints=[[13,33],[13,24],[13,12],[23,12],[34,12],[35,24],[43,28],[49,33],[34,33],[26,37],[20,33],[7,33]];

export const CHAIR_HEIGHT=.904;
export function classroomDesks(id){
  const [x0,z0,x1,z1]=roomLayouts[id];
  const result=[];
  for(let row=0;row<4;row++){
    for(let col=0;col<6;col++){
      const x=x0+.37+(x1-x0-.71)*col/5+(col>=3?.044:-.032);
      const z=z0+.12+(z1-z0-.36)*row/3;
      result.push([x,z]);
    }
  }
  return result;
}

// Floor damage is concentrated along the open yard, exposed circulation and entrance.
export const erodedFloor=new Set(['14,15','14,20','35,16','35,21','20,14','31,20','39,10','25,38','12,19','8,15','3,30','49,31','46,37','38,15','42,19','11,39','17,12','30,12']);

// Place the back of a cabinet at the finished face of a continuous wall.
export function wallMount(x,z,face,width,depth,zone=grid[Math.round(z)]?.[Math.round(x)]){
  let best=null,score=Infinity;
  for(let iz=Math.round(z)-3;iz<=Math.round(z)+3;iz++)for(let ix=Math.round(x)-3;ix<=Math.round(x)+3;ix++){
    if(grid[iz]?.[ix]!==zone)continue;
    for(const [dx,dz] of [[0,-1],[0,1],[-1,0],[1,0]]){
      if(!edgeWall(ix,iz,dx,dz))continue;
      if(Object.values(thresholds).flat().some(t=>Math.hypot(t.at[0]-ix-dx*.5,t.at[1]-iz-dz*.5)*CELL<width*.5+1.2))continue;
      const tx=dz, tz=-dx, side=(x-ix)*tx+(z-iz)*tz;
      const offset=Math.max(-.49,Math.min(.49,side)),inset=.5-(depth*.5+.108)/CELL;
      const cx=ix+dx*inset+tx*offset,cz=iz+dz*inset+tz*offset;
      const valid=[-1,0,1].every(s=>{
        const u=Math.round(cx+s*tx*(width/2+.04)/CELL),v=Math.round(cz+s*tz*(width/2+.04)/CELL);
        return grid[v]?.[u]===zone&&edgeWall(u,v,dx,dz);
      });
      const angle=Math.atan2(-dx,-dz),cost=Math.hypot(x-cx,z-cz)+.68*(1-Math.cos(angle-face));
      if(valid&&cost<score){score=cost;best={at:[cx,cz],face:angle};}
    }
  }
  if(!best)throw Error('Sem parede para o móvel em '+x+', '+z);
  return best;
}

export function boardX(zone){
  const [x0,,x1]=roomLayouts[zone],mid=(x0+x1)/2;
  const gate=thresholds[zone]?.find(g=>g.dz===-1&&Math.abs(mid-g.at[0])*CELL<CELL/2+1.76);
  if(!gate)return mid;
  const shift=.5+1.76/CELL;
  return gate.at[0]-x0>=x1-gate.at[0]?gate.at[0]-shift:gate.at[0]+shift;
}

// Shared by structural shells and wall furniture, so decals never cover open glazing.
export function hasWindow(x,z,dx,dz,seed){
  const zone=grid[z][x];
  if(grid[z+dz]?.[x+dx]||zone==='court'||openAir.has(zone))return false;
  const outside=(x<=6&&dx<0)||(x>=46&&dx>0)||(z<=4&&dz<0)||(z===39&&dz===1);
  return outside&&((seed%4!==1&&roomTypes[zone]==='class')||zone==='entry'||seed%7===0);
}

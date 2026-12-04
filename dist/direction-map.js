import {tr} from './locale.js';
import {CELL,W,H,grid,zones,zoneLabels,doors,tile,walkable,route,edgeWall,roomEntrances,roomTypes,exitCell} from './case.js';

const colors={hall:'#3e5058',class:'#263c65',admin:'#604833',common:'#344e3d',bath:'#493757',special:'#61353a'};
const priority=new Set(['court','park','patio','canteen','classroom','office','secretary','layans','bosque','aventura','pomar']);
const labels={secretary:'SECRETARIA',office:'DIREÇÃO',patio:'PÁTIO',court:'QUADRA',park:'PARQUE'};

function marker(goal,here,closed){
  if(!goal)return null;
  const [key,,room]=goal;
  if(key==='exit')return [exitCell[0],Math.floor(exitCell[1])];
  if(doors[key])return doors[key].at;
  const [cx,cz]=here;
  if(grid[cz]?.[cx]===room)return zoneLabels[room]?.slice(0,2)??null;
  const entries=roomEntrances[room]??[];
  if(entries.length<2)return entries[0]??null;
  const paths=entries.map(entry=>[entry,route(here,entry,closed).length]).filter(([,steps])=>steps);
  paths.sort((a,b)=>a[1]-b[1]);
  return paths[0]?.[0]??entries[0];
}
function pathTo(from,goal,closed){
  if(!goal)return [];
  const [x,z]=goal.map(Math.round);
  if(walkable(x,z,closed))return route(from,[x,z],closed);
  return [[x,z-1],[x,z+1],[x-1,z],[x+1,z]].map(target=>route(from,target,closed))
    .filter(path=>path.length).sort((a,b)=>a.length-b.length)[0]??[];
}
const layers=new WeakMap(),routes=new WeakMap();
function mapRoute(canvas,here,goal,closed){
  const signature=[...here,goal?.[0],goal?.[2],...Object.keys(doors).map(key=>!!closed[key])].join('|');
  const saved=routes.get(canvas);
  if(saved?.signature===signature)return saved;
  const target=marker(goal,here,closed);
  const result={signature,target,path:pathTo(here,target,closed)};
  routes.set(canvas,result);return result;
}
function mapLayer(canvas,size,large,goalRoom){
  const current=layers.get(canvas);
  if(current&&current.size===size&&current.large===large&&current.goalRoom===goalRoom)return current.layer;
  const layer=document.createElement('canvas');
  layer.width=Math.ceil(W*size)+2;layer.height=Math.ceil(H*size)+2;
  const ctx=layer.getContext('2d'),ox=0,oz=0;
  const X=x=>(x+.5)*size,Z=z=>(z+.5)*size;
  ctx.lineWidth=large?1:.55;ctx.strokeStyle='#18232a';
  for(let x=0;x<=W;x++){
    ctx.beginPath();ctx.moveTo(ox+x*size,oz);ctx.lineTo(ox+x*size,oz+H*size);ctx.stroke();
  }
  for(let z=0;z<=H;z++){
    ctx.beginPath();ctx.moveTo(ox,oz+z*size);ctx.lineTo(ox+W*size,oz+z*size);ctx.stroke();
  }
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    const zone=grid[z][x];if(!zone)continue;
    ctx.fillStyle=zone===goalRoom&&zone!=='hall'?'#806340':colors[roomTypes[zone]]||colors.hall;
    ctx.fillRect(X(x)-size/2,Z(z)-size/2,size+.4,size+.4);
    ctx.strokeStyle=zone===goalRoom&&zone!=='hall'?'#c19753':'#7a9499';
    ctx.lineWidth=large?1.4:.85;
    for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
      if(!edgeWall(x,z,dx,dz))continue;
      const cx=X(x+dx*.5),cz=Z(z+dz*.5);
      ctx.beginPath();ctx.moveTo(cx-dz*size*.5,cz-dx*size*.5);ctx.lineTo(cx+dz*size*.5,cz+dx*size*.5);ctx.stroke();
    }
  }
  layers.set(canvas,{size,large,goalRoom,layer});
  return layer;
}
export function drawSchoolMap(ctx,{pos,heading,goal,closed,large=false}){
  const {width,height}=ctx.canvas, margin=large?19:10;
  const cols=large?W:Math.min(54,W),here=tile(pos.x,pos.z);
  const size=Math.min((width-2*margin)/cols,(height-2*margin)/H);
  const start=large?0:Math.max(0,Math.min(W-cols,pos.x/CELL-cols/2));
  const ox=(width-cols*size)/2-start*size,oz=(height-H*size)/2;
  const X=x=>ox+(x+.5)*size,Z=z=>oz+(z+.5)*size;
  const {target,path}=mapRoute(ctx.canvas,here,goal,closed);

  ctx.clearRect(0,0,width,height);ctx.fillStyle='#0b1317';ctx.fillRect(0,0,width,height);
  ctx.drawImage(mapLayer(ctx.canvas,size,large,goal?.[2]),ox,oz);
  if(path.length){
    const pathEnd=path.at(-1);
    ctx.strokeStyle='#f2c978';ctx.globalAlpha=large?.82:.72;
    ctx.lineWidth=large?2.3:1.4;ctx.lineJoin='round';
    ctx.setLineDash(large?[4,5]:[2,2]);
    ctx.beginPath();ctx.moveTo(X(pos.x/CELL),Z(pos.z/CELL));
    path.forEach(([a,b])=>ctx.lineTo(X(a),Z(b)));
    if(target&&Math.hypot(pathEnd[0]-target[0],pathEnd[1]-target[1])<=1)ctx.lineTo(X(target[0]),Z(target[1]));
    ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  for(const [name,info] of Object.entries(doors)){
    const [x,z]=info.at;
    ctx.fillStyle=closed[name]?'#d76d55':'#81a1a0';
    ctx.fillRect(X(x)-size*.31,Z(z)-size*.12,size*.62,size*.24);
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+(large?Math.max(8.8,size*.89):Math.max(6.6,size*.89))+'px monospace';
  for(const [key,[x,z,short]] of Object.entries(zoneLabels)){
    if(!large&&!priority.has(key)&&key!==grid[here[1]]?.[here[0]]&&key!==goal?.[2])continue;
    ctx.fillStyle=key===goal?.[2]?'#fff0bf':'#e4e8df';
    ctx.fillText(tr(large?(labels[key]||short):short),X(x),Z(z));
  }
  ctx.font='700 '+(large?12:7.2)+'px monospace';ctx.fillStyle='#acbabc';
  ctx.fillText(tr(large?'ENTRADA PRINCIPAL':'ENTRADA'),X(25.5),Z(37.2));
  if(target){
    const gx=X(target[0]),gz=Z(target[1]),r=large?5.4:3.6;
    ctx.save();ctx.translate(gx,gz);ctx.rotate(Math.PI/4);
    ctx.fillStyle='#f5cb79';ctx.fillRect(-r*.55,-r*.55,r*1.1,r*1.1);
    ctx.restore();
    ctx.beginPath();ctx.arc(gx,gz,r*1.24,0,Math.PI*2);ctx.strokeStyle='#ffe5a288';ctx.lineWidth=1.1;ctx.stroke();
  }
  ctx.save();ctx.translate(X(pos.x/CELL),Z(pos.z/CELL));ctx.rotate(-heading);
  const r=large?7:5.25;
  ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.68,r*.69);ctx.lineTo(0,r*.40);ctx.lineTo(-r*.68,r*.69);ctx.closePath();
  ctx.fillStyle='#d9faf9';ctx.fill();ctx.strokeStyle='#0c1c22';ctx.lineWidth=1.3;ctx.stroke();ctx.restore();
  ctx.fillStyle='#b6c7c6';ctx.textAlign='right';ctx.font='700 '+(large?11:8)+'px monospace';
  ctx.fillText('N ↑',width-9,large?12:7);
  return zones[grid[here[1]]?.[here[0]]]||'CADI';
}

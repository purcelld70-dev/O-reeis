// Exploration encounters are local. The model stays off stage between sightings.
const between=(a,b)=>a+(b-a)*Math.random();
export function newEncounter(night,first=false){
  return {phase:'waiting',remaining:first?between(12,23)-night:between(36,60)-night*3,
    kind:null,age:0,blackout:0,light:1};
}
export function encounterKind(night){
  const roll=Math.random();
  if(roll<.09+.045*night)return 'rush';
  if(roll<.45)return 'startle';
  if(roll<.66||roll>.97)return 'eyes';
  if(roll<.78)return 'crossing';
  if(roll<.88)return 'wave';
  return 'watch';
}
// Try visible, unoccupied floor in a narrow fan in front of the player's eye.
export function apparitionSpot(pos,yaw,pitch,kind,free,visible){
  if(Math.abs(pitch)>.67)return null;
  const min=kind==='rush'?6.3:kind==='startle'?3.25:4.8;
  const max=kind==='rush'?10:kind==='startle'?5.1:9.8;
  const center=between(-.18,.18),far=between(min,max);
  for(const offset of [0,-.20,.20,-.34,.34]){
    const angle=yaw+center+offset;
    for(let distance=far;distance>=min-.01;distance-=.55){
      const x=pos.x-Math.sin(angle)*distance,z=pos.z-Math.cos(angle)*distance;
      if(free(x,z)&&visible(x,z))return [x,z];
    }
  }
  return null;
}
export function powerFailure(event,reduced){
  const t=event.age;
  if(t<.20)return 1-t/.20;
  if(!reduced&&t<.50)return .48*Math.sin((t-.20)/.30*Math.PI);
  return Math.max(0,Math.min(1,(t-event.blackout)/.72));
}

// A candidate must be visible from here and able to move sideways to a real blind spot.
export function cornerSighting(pos,yaw,pitch,cell,hall,visible,clear,behindWall){
  if(Math.abs(pitch)>.49)return null;
  const cx=Math.round(pos.x/cell),cz=Math.round(pos.z/cell),fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  const candidates=[];
  for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
    const x=(cx+i)*cell,z=(cz+j)*cell,dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
    if(d<5.5||d>19||!hall(x,z))continue;
    const dot=(dx*fx+dz*fz)/d;
    if(dot<.82||!visible(x,z))continue;
    candidates.push({x,z,rank:d*.045-dot+Math.random()*.26});
  }
  for(const a of candidates.sort((l,r)=>l.rank-r.rank)){
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(Math.abs(dx*fx+dz*fz)>.78)continue;
      let lastVisible=0;
      for(let step=1;step<=12;step++){
        const s=step*.40,x=a.x+dx*s,z=a.z+dz*s;
        if(!hall(x,z)||!clear(a.x,a.z,x,z))break;
        if(visible(x,z)){lastVisible=s;continue;}
        const end=s+.44,ex=a.x+dx*end,ez=a.z+dz*end;
        if(!hall(ex,ez)||!clear(x,z,ex,ez)||visible(ex,ez)||!behindWall(ex,ez))continue;
        const start=Math.max(0,lastVisible-.46);
        return {x:a.x+dx*start,z:a.z+dz*start,ex,ez};
      }
    }
  }
  return null;
}

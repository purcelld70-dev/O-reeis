import {CELL,tile,route,safePoint,lineClear} from './case.js';

const step=CELL/7;
const directions=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]];
export function makeNavigation(obstacles,radius=.22){
  const buckets=new Map(),key=(x,z)=>x+','+z;
  for(const o of obstacles){
    for(let x=Math.floor((o.x-o.w)/CELL);x<=Math.floor((o.x+o.w)/CELL);x++){
      for(let z=Math.floor((o.z-o.d)/CELL);z<=Math.floor((o.z+o.d)/CELL);z++){
        const id=key(x,z);if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(o);
      }
    }
  }
  function occupied(x,z,r,height){
    for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)
      for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)
        for(const o of buckets.get(key(i,j))||[]){
          if(o.height>height&&Math.abs(o.x-x)<o.w+r&&Math.abs(o.z-z)<o.d+r)return true;
        }
    return false;
  }
  function clear(x,z,tx,tz,closed,vision=false,eye=1.5){
    if(!lineClear(x,z,tx,tz,closed))return false;
    const n=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.22));
    for(let i=1;i<=n;i++){
      const f=i/n,px=x+(tx-x)*f,pz=z+(tz-z)*f;
      if(vision?occupied(px,pz,.02,1.78+(eye-1.78)*f):
        !safePoint(px,pz,radius,closed)||occupied(px,pz,radius,.16))return false;
    }
    return true;
  }
  // Search a small patch only when a table, bench or doorway blocks a coarse waypoint.
  function detour(x,z,tx,tz,closed){
    const span=14,width=span*2+1,start=span*width+span;
    const point=id=>[x+(id%width-span)*step,z+(Math.floor(id/width)-span)*step];
    const queue=[start],parent=new Int16Array(width*width).fill(-1);parent[start]=start;
    let end=start,best=Math.hypot(x-tx,z-tz);
    for(let head=0;head<queue.length;head++){
      const id=queue[head],[px,pz]=point(id),d=Math.hypot(px-tx,pz-tz);
      if(d<best){best=d;end=id;}
      if(id!==start&&clear(px,pz,tx,tz,closed)){end=id;break;}
      for(const [dx,dz] of directions){
        const i=id%width+dx,j=Math.floor(id/width)+dz,idx=j*width+i;
        if(i<0||j<0||i>=width||j>=width||parent[idx]!==-1)continue;
        const [nx,nz]=point(idx);
        if(clear(px,pz,nx,nz,closed)){parent[idx]=id;queue.push(idx);}
      }
    }
    const path=[];for(let i=end;i!==start;i=parent[i])path.push(point(i));
    return path.reverse();
  }
  return {clear,detour,occupied};
}

export function audible(a,noise,closed){
  const d=Math.hypot(noise.x-a.x,noise.z-a.z);
  if(d>noise.radius)return false;
  if(lineClear(a.x,a.z,noise.x,noise.z,closed))return true;
  const path=route(tile(a.x,a.z),tile(noise.x,noise.z),closed);
  return path.length>0&&(path.length+1)*CELL<noise.radius*.83;
}

export function searchPoint(a,closed,nav){
  const [x,z]=tile(...a.last);
  for(let i=0;i<8;i++){
    const [dx,dz]=directions[(a.chooser+i)%8],r=i%2?1:2,tx=(x+dx*r)*CELL,tz=(z+dz*r)*CELL;
    if(route(tile(a.x,a.z),tile(tx,tz),closed).length&&nav.clear(tx,tz,tx,tz,closed)){
      a.chooser+=i+1;return [tx,tz];
    }
  }
  return null;
}

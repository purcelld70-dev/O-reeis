import {CELL,lineClear} from './case.js';
import {groundY} from './terrain.js';

// Estimate the first solid surface in the beam using the existing furniture bounds.
export function nearbySurface(obstacles){
  const bins=new Map(),key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
  for(const o of obstacles){
    for(let x=Math.floor((o.x-o.w)/CELL);x<=Math.floor((o.x+o.w)/CELL);x++)
      for(let z=Math.floor((o.z-o.d)/CELL);z<=Math.floor((o.z+o.d)/CELL);z++){
        const id=x+','+z;if(!bins.has(id))bins.set(id,[]);bins.get(id).push(o);
      }
  }
  return (p,dir,closed)=>{
    for(let d=.12;d<2;d+=.16){
      const x=p.x+dir.x*d,y=p.y+dir.y*d,z=p.z+dir.z*d;
      if(y<=groundY(x,z)+.034||!lineClear(p.x,p.z,x,z,closed))return d;
      if(bins.get(key(x,z))?.some(o=>y<o.height+.028&&Math.abs(x-o.x)<o.w&&Math.abs(z-o.z)<o.d))return d;
    }
    return 2;
  };
}

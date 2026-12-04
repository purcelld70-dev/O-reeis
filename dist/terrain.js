// Metres for radii and elevations, plan cells for centres. Play equipment stands on level pads.
import {standHeight} from './court-stands.js';
import {CELL} from './layout.js';

export const relief=[
  [35.23,7.02,2.46,2.64,.61],[43.76,3.89,2.34,2.25,.79],[44.88,9.57,2.06,1.56,.42],
  [47.31,7.71,1.87,1.61,.38],[38.01,8.48,1.78,1.36,-.18],[43.10,9.35,1.92,1.41,-.24],[47.65,5.68,1.64,1.47,-.19],
  [86.45,12.52,3.72,2.69,.92],[90.64,8.68,3.80,2.58,.75],[96.38,14.34,4.46,3.06,1.06],
  [101.19,8.98,2.95,2.29,-.29],[88.5,15.91,2.65,1.86,-.23],
].map(([x,z,rx,rz,h],i)=>({x:x*CELL,z:z*CELL,rx,rz,h,seed:i*1.73,water:h*.45}));

export function radiusAt(angle,f){
  return 1+.105*Math.sin(angle*3+f.seed)+.058*Math.cos(angle*5-f.seed);
}
export function terrainSample(x,z){
  for(const f of relief){
    const u=(x-f.x)/f.rx,v=(z-f.z)/f.rz;
    if(Math.abs(u)>1.17||Math.abs(v)>1.17)continue;
    const q=Math.hypot(u,v)/radiusAt(Math.atan2(v,u),f);
    if(q>=1)continue;
    const blend=(1-q*q)**2;
    return {height:f.h*blend,blend,feature:f};
  }
  return null;
}
export const groundY=(x,z)=>terrainSample(x,z)?.height||standHeight(x,z);
export function reliefCell(x,z){
  return relief.some(f=>Math.abs(x*CELL-f.x)<f.rx*1.17+CELL/2&&Math.abs(z*CELL-f.z)<f.rz*1.17+CELL/2);
}

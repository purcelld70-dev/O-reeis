import * as T from 'three';

const smooth=(value,start,end)=>T.MathUtils.smoothstep(value,start,end);
const shortest=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

export function enterLocker(locker,position,height,yaw,pitch){
  return {locker,phase:'enter',time:0,origin:position.clone().add(new T.Vector3(0,height,0)),
    yaw,pitch,peek:0,tilt:0,slide:0,witnessed:false};
}
export function tickLocker(h,dt){
  h.time+=dt;
  const lock=h.locker;
  if(h.phase==='enter'){
    lock.open=h.time<.86;
    if(h.time>=1.26){h.phase='inside';h.time=0;}
  }else if(h.phase==='exit'){
    lock.open=h.time<.77;
    if(h.time>=1.14){lock.occupied=false;return true;}
  }
  return false;
}
export function lockerView(h,eye,look){
  const g=h.locker.group;
  const entry=g.localToWorld(new T.Vector3(.07,1.51,.83));
  const inside=g.localToWorld(new T.Vector3(h.slide,1.475+h.tilt*.039,-.115));
  const outYaw=g.rotation.y+Math.PI;
  let facing=outYaw+h.peek,tilt=.005+h.tilt;
  const t=h.time;
  if(h.phase==='enter'){
    eye.copy(h.origin).lerp(entry,smooth(t,0,.39)).lerp(inside,smooth(t,.37,.91));
    const turn=smooth(t,.29,.96);
    facing=h.yaw+shortest(facing-h.yaw)*turn;
    tilt=T.MathUtils.lerp(h.pitch,tilt,turn)-.085*Math.sin(Math.PI*smooth(t,.12,.84));
  }else if(h.phase==='exit'){
    eye.copy(inside).lerp(entry,smooth(t,.20,.68)).lerp(h.origin,smooth(t,.63,1.02));
    const turn=smooth(t,.57,1.05);
    facing+=shortest(h.yaw-facing)*turn;tilt=T.MathUtils.lerp(tilt,h.pitch,turn);
  }else eye.copy(inside);
  look.set(-Math.sin(facing)*Math.cos(tilt),Math.sin(tilt),-Math.cos(facing)*Math.cos(tilt));
}
export function peekLocker(h,dx,dy){
  if(h.phase!=='inside')return;
  h.peek=T.MathUtils.clamp(h.peek-dx,-Math.PI/2,Math.PI/2);
  h.tilt=T.MathUtils.clamp(h.tilt-dy,-.18,.18);
  h.slide=-Math.sin(h.peek)*.115;
}

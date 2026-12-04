import {CELL,pitchDimensions} from './layout.js';

const center=pitchDimensions.center[0]*CELL;
const front=pitchDimensions.center[1]*CELL-pitchDimensions.width/2-1.70;
const rowDepth=.83,rise=.34,rows=5,width=27.0,aisle=1.32;
const bank=(width-2*aisle)/3;
const aisles=[-width/2+bank+aisle/2,width/2-bank-aisle/2];
export function standHeight(x,z){
  const d=front-z,local=x-center;
  if(d<0||d>=rows*rowDepth||Math.abs(local)>width/2)return 0;
  const halfStep=aisles.some(a=>Math.abs(local-a)<=aisle/2);
  return halfStep?(Math.floor(2*d/rowDepth)+1)*rise/2:(Math.floor(d/rowDepth)+1)*rise;
}
export function buildCourtStands(batch,m,obstacles){
  for(let row=0;row<rows;row++){
    const h=(row+1)*rise,z=front-(row+.5)*rowDepth;
    for(let i=0;i<3;i++){
      const x=center-width/2+bank/2+i*(bank+aisle);
      batch(m.wallWarm,[x,h/2,z],[bank,h,rowDepth]);
      for(let j=0;j<8;j++){
        const bx=x+(j-3.5)*bank/8;
        batch(m.desk,[bx,h+.046,z-.085],[bank/8-.038,.092,.355]);
      }
      batch(m.yellow,[x,h+.003,z+rowDepth*.5-.037],[bank,.008,.068]);
    }
    for(const a of aisles)for(let half=0;half<2;half++){
      const sy=h-(1-half)*rise/2,sz=z+(.25-.5*half)*rowDepth;
      batch(m.wall,[center+a,sy/2,sz],[aisle,sy,rowDepth/2]);
      batch(m.white,[center+a,sy+.004,sz+rowDepth*.25-.031],[aisle,.008,.055]);
    }
  }
  const back=front-rows*rowDepth;
  for(const y of [.47,.96])batch(m.steel,[center,rows*rise+y,back+.07],[width,.047,.047]);
  for(let i=0;i<=18;i++)batch(m.steel,[center-width/2+i*width/18,rows*rise+.49,back+.07],[.045,1,.045]);
  obstacles.push({x:center,z:back+.07,w:width/2,d:.047,height:rows*rise+.99});
  for(const s of [-1,1]){
    const x=center+s*(width/2+.012);
    for(let r=0;r<rows;r++){
      const z=front-(r+.5)*rowDepth,h=(r+1)*rise;
      batch(m.steel,[x,h+.47,z],[.045,.94,.045]);
      batch(m.steel,[x,h+.935,z],[.046,.048,rowDepth+.023]);
    }
    obstacles.push({x,z:front-rows*rowDepth/2,w:.036,d:rows*rowDepth/2,height:rows*rise+.96});
  }
}

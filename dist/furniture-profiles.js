import * as T from 'three';

const tube=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),22,r,7,false);
export const benchFrame=tube([[0,.046,.211],[0,.084,.196],[0,.396,.162],[0,.426,.13],[0,.427,-.142],[0,.401,-.183],[0,.050,-.212]],.024);
export const benchBack=tube([[0,.090,-.194],[0,.375,-.181],[0,.522,-.203],[0,.708,-.241],[0,.953,-.274]],.022);
export const fountainSpout=tube([[0,0,0],[0,.115,0],[.021,.181,.018],[.087,.183,.054],[.115,.143,.077]],.016);
const section=[[.051,-.064],[.12,-.062],[.26,-.051],[.39,-.026],[.46,.016],[.478,.038],[.503,.041],[.519,.028]];
export const basin=new T.LatheGeometry(section.slice().reverse().map(([r,y])=>new T.Vector2(r,y)),32);
export const bolt=new T.CylinderGeometry(.5,.5,1,6);
// A real opening through the stainless top leaves the bowl visible below the work surface.
const rim=new T.Shape();
rim.moveTo(-.39,-.295);rim.lineTo(.39,-.295);rim.lineTo(.39,.295);rim.lineTo(-.39,.295);rim.closePath();
const hole=new T.Path();hole.absellipse(0,-.034,.287,.196,0,2*Math.PI,true);rim.holes.push(hole);
export const fountainTop=new T.ExtrudeGeometry(rim,{depth:.028,bevelEnabled:true,bevelThickness:.003,bevelSize:.004,bevelSegments:1,curveSegments:20}).rotateX(-Math.PI/2);

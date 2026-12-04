import * as T from 'three';
import {surface} from './graphics.js';
import {CELL,roomLayouts} from './layout.js';

const TAU=2*Math.PI;
const shape=[
  // Longitudinal position, half-width and total height. A flat sealed heel and a gathered neck.
  [0,.015,.018],[.027,.145,.038],[.065,.195,.084],[.14,.214,.166],[.24,.244,.235],
  [.36,.259,.274],[.48,.283,.329],[.60,.291,.344],[.71,.268,.297],[.79,.221,.247],
  [.85,.143,.163],[.89,.065,.089],[.918,.041,.061],[.938,.054,.069],[.968,.112,.091],[1,.089,.046]
];
function dimensions(u){
  const i=shape.findIndex(row=>row[0]>=u);
  if(i<=0)return shape[0].slice(1);
  const a=shape[i-1],b=shape[i],t=(u-a[0])/(b[0]-a[0]);
  return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a));
function foldedShell(variant){
  const longitude=96,around=48,length=1.78+variant*.062,seed=variant*.91;
  const vertices=[],uv=[],color=[],faces=[];
  const creases=Array.from({length:14},(_,k)=>({
    u:.06+k*.061,angle:.35+((k*1.83+seed)%4.86),slope:((k%2)*2-1)*(4.8+(k%4)*1.28),
    width:.10+(k%3)*.037,span:.087+(k%4)*.018,depth:.070+(k%3)*.023
  }));
  function position(u,a){
    const [w,h]=dimensions(u),s=Math.sin(a),c=Math.cos(a),taper=Math.sin(Math.PI*u);
    const bend=.029*Math.sin(u*7+seed)*taper+.025*Math.sin(11*u+seed)*u;
    const twist=.14*Math.sin(7*u+seed)+Math.max(0,u-.83)*4.0;
    let fold=.033*Math.sin(3*a+7*u+seed)+.020*Math.sin(5*a-15*u+seed);
    for(const f of creases){
      const du=u-f.u;if(Math.abs(du)>f.span*2.5)continue;
      const d=wrapped(a-f.angle-f.slope*du-1.8*du*du),fade=Math.exp(-((du/f.span)**2));
      fold+=f.depth*fade*(.65*Math.exp(-(((d-.19)/(f.width*1.25))**2))-Math.exp(-((d/f.width)**2)));
    }
    // Oblique creases from the underside travel across the crown in opposing directions.
    for(let k=0;k<5;k++){
      const ridge=.16+k*.142+.041*Math.cos(a+seed+k*.83)+.027*Math.sin(2*a-k*.64);
      const d=(u-ridge)/(.012+.002*(k%2));
      fold+=(.075*Math.exp(-((d-1.1)**2)*.66)-.132*Math.exp(-(d*d)))*(.55+.45*Math.sin(a)**2);
    }
    const gather=Math.exp(-(((u-.88)/.124)**2))+.56*Math.exp(-(((u-.052)/.054)**2));
    fold+=gather*(.16*Math.cos(9*a+twist+8*u)+.042*Math.sin(15*a-11*u));
    const padded=.11*Math.sin(10.1*u+1.2*c+seed)+.054*Math.cos(18*u-2.0*c+seed);
    const fullness=1+fold+padded*taper;
    const tailLift=.047*Math.exp(-(((u-.948)/.083)**2));
    const height=.009+h*(s>=0?.31+.69*s*fullness:.31*Math.max(0,1+s)**1.78)+tailLift;
    return new T.Vector3(
      (u-.5)*length+.023*Math.sin(4*a+seed)*gather,height,bend+w*c*fullness*(1+.072*Math.cos(a+9*u)));
  }
  for(let i=0;i<=longitude;i++)for(let j=0;j<=around;j++){
    const u=i/longitude,a=TAU*j/around,v=position(u,a);
    vertices.push(v.x,v.y,v.z);uv.push(u,j/around);
    const tone=.70+.28*Math.max(0,Math.sin(a))+.048*Math.cos(8*u+seed);
    color.push(tone,tone,tone);
    if(i<longitude&&j<around){
      const k=i*(around+1)+j,n=k+around+1;faces.push(k,n,k+1,k+1,n,n+1);
    }
  }
  for(const i of [0,longitude]){
    const start=i*(around+1);const center=vertices.length/3;
    const avg=new T.Vector3();
    for(let j=0;j<around;j++)avg.add(new T.Vector3().fromArray(vertices,(start+j)*3));
    avg.multiplyScalar(1/around);vertices.push(avg.x,avg.y,avg.z);uv.push(i/longitude,.5);color.push(.74,.74,.74);
    for(let j=0;j<around;j++)if(i===0)faces.push(center,start+j,start+j+1);else faces.push(center,start+j+1,start+j);
  }
  // A layer of slack film folds back on itself. Its raised lip casts a thin shadow on the sheet below.
  const offset=vertices.length/3,foldSteps=50,cross=5;
  for(let i=0;i<=foldSteps;i++)for(let j=0;j<=cross;j++){
    const t=i/foldSteps,v=j/cross,u=.115+.715*t,weight=Math.sin(Math.PI*t)**.78;
    const a=1.13+.24*Math.sin(t*8.7+seed)+.16*Math.sin(t*15.4+seed*.6)+v*weight*.63;
    const point=position(u,a),rise=weight*(.001+(v<=.8?v/.8:(1-v)*2.5)*(.012+.014*(.5+.5*Math.cos(t*15+seed))));
    point.y+=rise;point.z+=rise*.36*Math.cos(a);
    vertices.push(point.x,point.y,point.z);uv.push(u,(a+.38)/TAU);
    const shade=.87+.09*v;color.push(shade,shade,shade);
    if(i<foldSteps&&j<cross){const k=offset+i*(cross+1)+j,n=k+cross+1;faces.push(k,n,k+1,k+1,n,n+1);}
  }
  const shell=new T.BufferGeometry();
  for(const [key,array,size] of [['position',vertices,3],['uv',uv,2],['color',color,3]])shell.setAttribute(key,new T.Float32BufferAttribute(array,size));
  shell.setIndex(faces);shell.computeVertexNormals();
  const normal=shell.getAttribute('normal');
  for(let i=0;i<=longitude;i++){
    const k=i*(around+1),v=new T.Vector3().fromBufferAttribute(normal,k).add(new T.Vector3().fromBufferAttribute(normal,k+around)).normalize();
    normal.setXYZ(k,v.x,v.y,v.z);normal.setXYZ(k+around,v.x,v.y,v.z);
  }
  // A pressed side seam protrudes from the film and takes a narrow grazing highlight.
  const edge=Array.from({length:40},(_,i)=>position(.025+.866*i/39,2.91+.09*Math.sin(i*.28+seed)));
  const seam=new T.TubeGeometry(new T.CatmullRomCurve3(edge),40,.004,4,false);
  const loop=Array.from({length:31},(_,i)=>{
    const a=TAU*i/31,v=position(.919+.002*Math.sin(a),a);v.y+=.002;v.z+=.002*Math.cos(a);return v;
  });
  const tie=new T.TubeGeometry(new T.CatmullRomCurve3(loop,true),34,.005,6,true);
  return {shell,seam,tie,length};
}

export function placeStoredBags(school,obstacles,lockers){
  const film=surface(new T.MeshPhysicalMaterial({color:0xd4d6d0,vertexColors:true,clearcoat:.24,
    clearcoatRoughness:.27,specularIntensity:.92}),'saco',{rough:1,bump:.79});
  const env=new T.TextureLoader().load('./assets/campus/night.webp');
  env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping;
  film.envMap=env;film.envMapIntensity=.56;
  const weld=new T.MeshStandardMaterial({color:0x282d2d,roughness:.39});
  const binder=new T.MeshStandardMaterial({color:0x666556,roughness:.53});
  const variants=Array.from({length:4},(_,i)=>({...foldedShell(i),poses:[]}));
  const [x0,z0,x1,z1]=roomLayouts.secretary;
  const sites=[[18.39,29.51,-.22],[19.0,29.33,.14],[20.23,29.27,-.30],[20.94,29.29,.21],[21.58,29.43,-.30],
    [21.93,30.0,1.25],[21.91,30.73,1.67],[21.56,31.19,.25],[18.61,31.05,-.42],[18.59,30.36,1.05]];
  const detour=[0,-.21,.21,-.44,.44];
  const pose=new T.Object3D();
  for(const [i,[cx,cz,angle]] of sites.entries()){
    const v=variants[i%variants.length],scale=.96+(i%4)*.022,h=.91+(i*3%7)*.039;
    const w=(Math.abs(Math.cos(angle))*v.length/2+Math.abs(Math.sin(angle))*.324)*scale;
    const d=(Math.abs(Math.sin(angle))*v.length/2+Math.abs(Math.cos(angle))*.324)*scale;
    let placed=false;
    for(const dz of detour){
      for(const dx of detour){
        const x=(cx+dx)*CELL,z=(cz+dz)*CELL;
        if(x-w<(x0-.47)*CELL||x+w>(x1+.47)*CELL||z-d<(z0-.47)*CELL||z+d>(z1+.47)*CELL)continue;
        if(obstacles.some(o=>Math.abs(x-o.x)<w+o.w+.06&&Math.abs(z-o.z)<d+o.d+.06))continue;
        if(lockers.some(l=>Math.hypot(x-l.front.x,z-l.front.z)<1.5))continue;
        pose.position.set(x,0,z);pose.rotation.y=angle;pose.scale.set(scale,h,scale);pose.updateMatrix();
        v.poses.push(pose.matrix.clone());obstacles.push({x,z,w,d,height:.31*h});placed=true;break;
      }
      if(placed)break;
    }
  }
  for(const v of variants){
    if(!v.poses.length)continue;
    for(const [geometry,material,name] of [[v.shell,film,'Sacos fechados da secretaria'],[v.seam,weld,'Soldas do plástico'],[v.tie,binder,'Amarras']]){
      const mesh=new T.InstancedMesh(geometry,material,v.poses.length);
      v.poses.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.name=name;
      mesh.castShadow=geometry===v.shell;mesh.receiveShadow=true;school.add(mesh);
    }
  }
}

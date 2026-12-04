import * as T from 'three';
import {CELL} from './layout.js';
import {groundY,terrainSample,radiusAt,relief} from './terrain.js';
import {surface} from './graphics.js';

export function buildParkGround(school,cells,baseMaterial){
  const dirt=surface(new T.MeshStandardMaterial({vertexColors:true,color:0xd4c4ae,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),'spall',{bump:.65,rough:.94});
  const grass=new T.Color(0x82916b),clay=new T.Color(0x7e6450),rim=new T.Color(0x91806b),temp=new T.Color();
  const chunkSize=9,chunks=new Map(),segments=14;
  for(const [x,z] of cells){
    const key=Math.floor(x/chunkSize)+','+Math.floor(z/chunkSize);
    if(!chunks.has(key))chunks.set(key,{vertices:[],normals:[],uv:[],colors:[],indices:[]});
    const {vertices,normals,uv,colors,indices}=chunks.get(key),base=vertices.length/3;
    for(let j=0;j<=segments;j++)for(let i=0;i<=segments;i++){
      const wx=(x-.5+i/segments)*CELL,wz=(z-.5+j/segments)*CELL,s=terrainSample(wx,wz),height=s?.height??0;
      vertices.push(wx,height,wz);uv.push(wx/1.66,-wz/1.66);
      const gx=(groundY(wx+.037,wz)-groundY(wx-.037,wz))/.074,gz=(groundY(wx,wz+.037)-groundY(wx,wz-.037))/.074;
      const len=Math.hypot(gx,1,gz);normals.push(-gx/len,1/len,-gz/len);
      temp.copy(rim);if(s)temp.lerp(s.feature.h>0?grass:clay,Math.min(1,s.blend*2.7));
      colors.push(temp.r,temp.g,temp.b,Math.min(1,(s?.blend||0)*14));
      if(i<segments&&j<segments){const a=base+j*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,a+1,b,b+1);}
    }
  }
  for(const c of chunks.values()){
    const g=new T.BufferGeometry();
    for(const [name,array,n] of [['position',c.vertices,3],['normal',c.normals,3],['color',c.colors,4],['uv',c.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,n));
    g.setIndex(c.indices);
    const base=g.clone();base.deleteAttribute('color');
    const uv=base.getAttribute('uv'),pos=base.getAttribute('position');
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+pos.getX(i)/CELL,.5-pos.getZ(i)/CELL);
    const foundation=new T.Mesh(base,baseMaterial);foundation.receiveShadow=true;school.add(foundation);
    const mesh=new T.Mesh(g,dirt);mesh.receiveShadow=true;mesh.name='Terra modelada';school.add(mesh);
  }
  const water=new T.MeshPhysicalMaterial({color:0x534336,roughness:.23,metalness:.10,clearcoat:.84,clearcoatRoughness:.17});
  const reflection=new T.TextureLoader().load('./assets/campus/night.webp');
  reflection.mapping=T.EquirectangularReflectionMapping;reflection.colorSpace=T.SRGBColorSpace;water.envMap=reflection;water.envMapIntensity=.47;
  // Low-amplitude ripples break up the moon and flashlight reflections in the standing water.
  const size=96,pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=x*Math.PI*2/size,b=y*Math.PI*2/size,i=(y*size+x)*4;
    pixels[i]=128+Math.round(12*Math.cos(3*a+2*b)+5*Math.cos(a-8*b));
    pixels[i+1]=128+Math.round(11*Math.cos(2*b+3*a)-9*Math.cos(a-8*b));
    pixels[i+2]=253;pixels[i+3]=255;
  }
  const ripples=new T.DataTexture(pixels,size,size);ripples.wrapS=ripples.wrapT=T.RepeatWrapping;
  ripples.magFilter=T.LinearFilter;ripples.needsUpdate=true;water.normalMap=ripples;
  water.normalScale.set(.46,.46);water.emissive.setHex(0x201a14);water.emissiveIntensity=.29;
  const stones=[],blades=[];
  for(const f of relief){
    if(f.h<0){
      const verts=[f.x,f.water,f.z],faces=[],r=Math.sqrt(1-Math.sqrt(f.water/f.h));
      for(let i=0;i<64;i++){
        const angle=i*Math.PI/32,q=r*radiusAt(angle,f);
        verts.push(f.x+f.rx*q*Math.cos(angle),f.water,f.z+f.rz*q*Math.sin(angle));faces.push(0,1+(i+1)%64,i+1);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);
      const uv=[];for(let i=0;i<verts.length;i+=3)uv.push(verts[i]/2.6,-verts[i+2]/2.6);
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
      const pool=new T.Mesh(g,water);pool.name='Água rasa na depressão';pool.receiveShadow=true;school.add(pool);
    }
    for(let i=0;i<54;i++){
      const a=i*2.39996+f.seed,r=.6+((i*37)%53)/124;
      const x=f.x+f.rx*r*Math.cos(a),z=f.z+f.rz*r*Math.sin(a),y=groundY(x,z);
      if(i%5===0){stones.push([x,y,z,.055+.024*(i%4),a]);continue;}
      for(let k=0;k<4;k++){
        const dx=Math.cos(a+k)*.045,dz=Math.sin(a+k)*.045;
        blades.push(x+dx*.35,y,z+dz*.35,x-dz*.31,y,z+dx*.31,x+dx*1.43,y+.065+.021*((i+k)%4),z+dz*1.43);
      }
    }
  }
  const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x6c6555,roughness:.97}),stones.length);
  const obj=new T.Object3D();
  stones.forEach(([x,y,z,r,a],i)=>{obj.position.set(x,y+r*.10,z);obj.rotation.set(.16,a,.22);obj.scale.set(r,r*.37,r*.69);obj.updateMatrix();pebbles.setMatrixAt(i,obj.matrix);});
  pebbles.receiveShadow=true;school.add(pebbles);
  const bladesGeo=new T.BufferGeometry();bladesGeo.setAttribute('position',new T.Float32BufferAttribute(blades,3));bladesGeo.computeVertexNormals();
  school.add(new T.Mesh(bladesGeo,new T.MeshStandardMaterial({color:0x65754c,roughness:1,side:T.DoubleSide})));
}

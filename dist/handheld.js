import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function handheldCamcorder(camera){
  const rig=new T.Group();rig.name='Filmadora Hi8 na mão';rig.visible=false;camera.add(rig);
  function surface(color,metalness=0,roughness=.76){
    const mat=new T.MeshStandardMaterial({color,metalness,roughness});
    // A soft bounce in view space lets the player read the case held against the chest.
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*(.12+.32*max(0.,dot(normal,normalize(vec3(-.5,.65,.75)))));');
    };
    return mat;
  }
  const body=surface(0x46505a,.32),trim=surface(0x191e24,.15),silver=surface(0xa1aaa4,.58,.42);
  const rubber=surface(0x232427),fabric=surface(0x35434a),leather=surface(0x665744),seam=surface(0x97856b);
  const lens=surface(0x385d62,.58,.17),red=surface(0x8e3028),parts=new Map();
  function part(material,geo,x,y,z,rx=0,ry=0,rz=0){
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    if(!parts.has(material))parts.set(material,[]);
    parts.get(material).push(geo.index?geo.toNonIndexed():geo);
  }
  function box(m,x,y,z,w,h,d,r=.003,rx=0){
    part(m,new RoundedBoxGeometry(w,h,d,1,r),x,y,z,rx);
  }
  function barrel(m,x,y,z,r1,r2,length){
    part(m,new T.CylinderGeometry(r1,r2,length,20),x,y,z,Math.PI/2);
  }
  function cord(m,points,r){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    part(m,new T.TubeGeometry(curve,points.length*2,r,7,false),0,0,0);
  }
  // Cast-metal chassis, cassette loading door, battery rails and eyecup.
  box(body,0,0,0,.147,.112,.235,.013);
  box(trim,-.073,.002,0,.010,.088,.177);
  box(body,-.079,.004,0,.006,.081,.168);
  box(trim,.026,-.003,.128,.082,.094,.044,.007);
  for(let i=0;i<5;i++)box(rubber,.024,-.033+i*.014,.151,.066,.004,.003,.001);
  barrel(trim,-.033,.017,-.128,.050,.052,.059);
  barrel(lens,-.033,.017,-.164,.042,.039,.018);
  for(let i=0;i<4;i++)barrel(i===1?silver:rubber,-.033,.017,-.154+i*.009,.053,.053,.005);
  barrel(body,-.035,.047,.096,.030,.027,.091);
  barrel(rubber,-.035,.047,.150,.042,.029,.026);
  barrel(trim,-.035,.047,.164,.032,.032,.003);
  barrel(lens,-.035,.047,.166,.018,.018,.002);
  // Raised carry handle, knurled zoom rocker and the record transport.
  cord(trim,[[-.040,.051,-.078],[-.039,.082,-.069],[-.036,.086,.041],[-.027,.059,.064]],.009);
  box(silver,.030,.055,-.016,.026,.006,.043);
  box(rubber,.030,.061,-.018,.025,.010,.039,.003,-.09);
  box(red,.050,.038,.119,.020,.016,.008);
  for(let i=0;i<9;i++)box(trim,-.082,.023,-.066+i*.007,.003,.019,.002,.0007);
  for(const z of [-.073,.073])for(const y of [-.031,.034]){
    const screw=new T.CylinderGeometry(.0027,.0027,.0016,8);screw.rotateZ(Math.PI/2);
    part(silver,screw,-.083,y,z);
  }
  // Printed tape format plate on the opening side of the cassette door.
  const label=document.createElement('canvas');label.width=256;label.height=80;
  const ctx=label.getContext('2d');ctx.fillStyle='#243038';ctx.fillRect(0,0,256,80);
  ctx.fillStyle='#e8e5d5';ctx.font='bold 39px sans-serif';ctx.fillText('Hi8',10,37);
  ctx.fillStyle='#c18d67';ctx.fillRect(87,22,156,4);
  ctx.font='19px monospace';ctx.fillStyle='#e1ceae';ctx.fillText('VIDEO  /  CCD',10,64);
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
  const plate=new T.MeshBasicMaterial({map,color:0xa7b0a4});
  part(plate,new T.PlaneGeometry(.098,.031),-.083,-.011,.014,0,-Math.PI/2);
  // The glove wraps around the right-hand grip. The cuff continues out toward the forearm.
  const palm=new T.SphereGeometry(1,14,10).scale(.035,.035,.060);
  part(leather,palm,.091,-.025,.003,0,-.08,-.14);
  cord(fabric,[[.111,-.042,.043],[.133,-.070,.080],[.164,-.116,.123],[.202,-.184,.184],[.26,-.26,.23]],.042);
  cord(trim,[[.114,-.046,.050],[.126,-.059,.067]],.043);
  for(let i=0;i<4;i++){
    const z=-.062+i*.024,tip=.049+i*.002;
    cord(leather,[[.093,-.040,z+.012],[.104,-.004,z],[.092,.019-i*.004,z-.006],[.074,.030-i*.004,z-.009],[tip,.028-i*.004,z-.009]],.0095-i*.0004);
  }
  cord(leather,[[.110,-.025,.052],[.099,.002,.082],[.079,.023,.103],[.052,.031,.108]],.013);
  const strap=[[.071,-.038,-.086],[.111,-.030,-.051],[.128,-.016,.017],[.112,-.008,.073],[.073,.003,.091]];
  for(let i=0;i<3;i++)cord(rubber,strap.map(([x,y,z])=>[x,y+i*.005,z]),.005);
  cord(seam,strap.map(([x,y,z])=>[x+.003,y+.011,z]),.0012);
  function finish(group){
    for(const [mat,geos] of parts){
      group.add(new T.Mesh(mergeGeometries(geos),mat));
      for(const g of geos)g.dispose();
    }
    parts.clear();
  }
  finish(rig);
  // The left palm rises under the barrel slightly after the gripping hand.
  const support=new T.Group();rig.add(support);
  part(leather,new T.SphereGeometry(1,14,10).scale(.053,.021,.047),-.037,-.073,-.051,0,0,-.10);
  cord(fabric,[[-.059,-.093,-.032],[-.091,-.117,-.008],[-.143,-.164,.039],[-.198,-.210,.103]],.039);
  cord(trim,[[-.067,-.098,-.031],[-.082,-.110,-.019]],.038);
  cord(leather,[[-.062,-.078,-.058],[-.082,-.059,-.076],[-.087,-.030,-.089],[-.081,-.009,-.096]],.011);
  for(let i=0;i<4;i++){
    const z=-.090+i*.022;
    cord(leather,[[-.043,-.076,z],[.003,-.071,z-.004],[.030,-.060,z-.002],[.041,-.046+i*.002,z+.002]],.0085-i*.0005);
  }
  finish(support);
  const points=[[.29,-.52,-.36],[.255,-.22,-.41],[.16,-.075,-.35],[.055,-.041,-.263],[.035,-.047,-.214]];
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return function pose(lift){
    rig.visible=lift>0&&lift<.97;
    if(!rig.visible)return;
    const t=lift*lift*(3-2*lift);
    path.getPoint(t,rig.position);
    const meet=T.MathUtils.smoothstep(lift,.18,.68);
    support.position.set(-.088*(1-meet),-.19*(1-meet),.063*(1-meet));
    support.rotation.z=-.31*(1-meet);
    const grip=Math.sin(t*Math.PI);
    rig.rotation.set(-.48*(1-t)-.12*grip,.87*(1-t)+.38*grip,-.25*(1-t)-.12*grip,'YXZ');
  };
}

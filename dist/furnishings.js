import * as T from 'three';
import {benchFrame,benchBack,fountainTop,fountainSpout,basin,bolt} from './furniture-profiles.js';
import {furnishRecreation} from './recreation.js';
import {wallMount,CELL,grid,edgeWall,roomLayouts,roomTypes,classroomDesks} from './layout.js';
import {clues,lockers} from './case.js';

// Local dimensions are in metres; the placement points use the same cells as the floor plan.
export function furnishCampus(batch,obstacles,m){
  const sphere=new T.SphereGeometry(.5,12,8),ring=new T.TorusGeometry(.45,.05,6,16);
  let px=0,pz=0,yaw=0,cs=1,sn=0;
  const aim=(x,z,rotation=0)=>{px=x*CELL;pz=z*CELL;yaw=rotation;cs=Math.cos(yaw);sn=Math.sin(yaw);};
  function against(x,z,rotation,w,d){const wall=wallMount(x,z,rotation,w,d);aim(...wall.at,wall.face);}
  function piece(material,x,y,z,w,h,d,geo=m.box,rx=0,rz=0,ry=0){
    batch(material,[px+x*cs+z*sn,y,pz-x*sn+z*cs],[w,h,d],yaw+ry,geo,rx,rz);
  }
  function solid(w,d,h,x=0,z=0){
    obstacles.push({x:px+x*cs+z*sn,z:pz-x*sn+z*cs,w:(Math.abs(cs)*w+Math.abs(sn)*d)/2,d:(Math.abs(sn)*w+Math.abs(cs)*d)/2,height:h});
  }
  function legs(w,h,d,material=m.steel){
    for(const x of [-1,1])for(const z of [-1,1])piece(material,x*(w/2-.08),h/2,z*(d/2-.08),.052,h,.052);
  }
  function table(w,d,h,top=m.veneer){
    legs(w,h-.05,d);piece(top,0,h-.026,0,w,.052,d,m.bevel);
    piece(m.steel,0,h-.097,-d*.36,w-.16,.10,.034);solid(w,d,h);
  }
  function bench(w=2.12){
    for(const z of [-.17,0,.17])piece(m.oak,0,.47,z,w,.059,.149,m.bevel);
    for(const y of [.706,.887])piece(m.oak,0,y,-.239-(y-.706)*.19,w,.14,.044,m.bevel,-.14);
    for(const x of [-w*.38,w*.38]){
      piece(m.enamel,x,0,0,1,1,1,benchFrame);piece(m.enamel,x,0,0,1,1,1,benchBack);
      for(const z of [-.212,.211])piece(m.dark,x,.025,z,.068,.042,.083,m.bevel);
      for(const z of [-.17,0,.17])piece(m.steel,x,.501,z,.016,.004,.016,bolt);
      for(const y of [.706,.887])piece(m.steel,x,y,-.211-(y-.706)*.19,.019,.009,.019,bolt,Math.PI/2);
    }
    piece(m.steel,0,.354,-.186,w*.76,.028,.029);
    solid(w,.52,1);
  }
  function binders(x,y,z,n){
    for(let i=0;i<n;i++){
      const dx=x+i*.118;
      piece([m.green,m.caution,m.dark][i%3],dx,y+.138,z,.095,.276,.202,m.box,0,i===n-1?-.09:0);
      piece(m.paper,dx,y+.19,z+.105,.056,.053,.008);
    }
  }
  function shelving(w,h,contents){
    piece(m.wood,0,h*.50,-.204,w,h,.045);
    for(const x of [-1,1])piece(m.veneer,x*(w/2-.027),h*.5,0,.054,h,.47);
    const step=(h-.10)/3;
    for(let j=0;j<4;j++)piece(m.veneer,0,.08+j*step,0,w,.044,.50);
    for(let j=0;j<4;j++)piece(m.oak,0,.08+j*step,.239,w-.017,.048,.026,m.bevel);
    for(const side of [-1,1])for(const y of [.13,h-.06])
      piece(m.steel,side*(w*.5-.026),y,.238,.013,.006,.013,bolt,Math.PI/2);
    if(contents==='cubbies'){
      for(const x of [-w/4,0,w/4])piece(m.wood,x,h*.50,0,.040,h-.12,.43);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*w/4,y=.13+(i%3)*step;
        piece(i%2?m.caution:m.green,x,y+.07,.055,w*.16,.14,.29,m.bevel);
        piece(m.paper,x,y+.09,.205,.14,.047,.012);
      }
    }else{
      for(let j=0;j<3;j++)binders(-w*.40,.11+j*step,.018,3+j);
    }
    solid(w,.50,h);
  }
  function fountain(){
    piece(m.enamel,0,.429,0,.74,.807,.50,m.bevel);
    piece(m.steel,0,.932,0,1,1,1,fountainTop);
    piece(m.steel,0,.94,.034,.589,1,.405,basin);
    piece(m.dark,0,.876,.034,.071,.006,.053,m.cyl);
    for(let j=-2;j<=2;j++)piece(m.steel,j*.010,.880,.034,.003,.002,.031-Math.abs(j)*.004);
    piece(m.enamel,0,1.035,-.269,.76,.166,.036,m.bevel);
    piece(m.steel,-.237,.965,-.125,1,1,1,fountainSpout);
    piece(m.steel,-.237,.965,-.125,.068,.013,.068,m.cyl);
    piece(m.dark,0,.400,.249,.54,.292,.016,m.bevel);
    for(let i=0;i<7;i++)piece(m.enamel,0,.285+i*.037,.268,.49,.019,.038,m.box,-.3);
    piece(m.steel,.24,.777,.259,.089,.083,.015,m.bevel);
    piece(m.brass,.24,.78,.279,.046,.024,.046,m.cyl,Math.PI/2);solid(.78,.59,1.17);
  }
  function studyCounter(){
    table(2.48,.60,.94);piece(m.wood,0,.67,-.23,2.28,.43,.035);
    binders(-.99,.942,-.06,4);
    for(let j=0;j<3;j++)piece(j===2?m.green:m.paper,.66, .96+j*.023,.04,.35,.022,.25,m.box,0,0,.06*j);
  }
  function bin(){
    piece(m.green,0,.34,0,.39,.66,.39,m.cyl);
    piece(m.dark,0,.675,0,.34,.018,.34,m.cyl);
    piece(m.steel,0,.69,0,.38,.38,.38,ring,Math.PI/2);solid(.40,.40,.70);
  }
  function sink(w,number,mirror=false){
    piece(m.ceramic,0,.86,0,w,.12,.61,m.bevel);
    for(const s of [-1,1])piece(m.steel,s*w*.37,.41,-.16,.08,.8,.09);
    for(let i=0;i<number;i++){
      const x=(i-(number-1)/2)*w/number;
      piece(m.steel,x,.923,.035,.48,.012,.35,m.cyl);
      piece(m.dark,x,.933,.035,.35,.009,.24,m.cyl);
      piece(m.steel,x,.992,-.191,.040,.181,.040,m.cyl);
      piece(m.steel,x,1.077,-.115,.039,.034,.19);
      piece(m.steel,x,1.048,-.032,.039,.07,.04);
    }
    if(mirror){
      piece(m.steel,0,1.61,-.286,w-.08,.81,.04);
      piece(m.mirror,0,1.61,-.259,w-.14,.75,.018);
    }
    solid(w,.62,.94);
  }
  function deskObjects(kind){
    if(kind===0){
      piece(m.steel,-.60,1.01,0,.27,.055,.24,m.bevel);piece(m.brass,-.60,1.10,0,.031,.18,.031);
      piece(m.globe,-.60,1.31,0,.40,.40,.40,sphere,0,.30);
      piece(m.brass,-.60,1.31,0,.47,.47,.48,ring,0,.32);
      for(let i=0;i<3;i++)piece(i===1?m.caution:m.wood,.53,1+i*.04,0,.45,.037,.31,m.box,0,0,i*.04);
    }else if(kind===1){
      for(let i=0;i<3;i++){
        piece(m.green,-.66+i*.33,1.096,0,.15,.24,.15,m.cyl);
        for(let j=0;j<4;j++)piece(j%2?m.wood:m.brass,-.69+i*.33+j*.02,1.27,.009,.012,.19,.012,m.cyl,0,(j-1)*.09);
      }
      piece(m.paper,.57,.991,0,.55,.025,.38);
    }else{
      for(let j=0;j<3;j++)piece(m.caution,-.64+j*.29,1.073,0,.145,.21,.14,m.cyl);
      piece(m.steel,.55,1.00,0,.52,.046,.32,m.bevel);
      piece(m.dark,.55,1.125,0,.19,.21,.16,m.bevel,-.16);
      piece(m.paper,.55,1.285,.018,.103,.23,.083,m.cyl,-.42);
    }
  }
  function picnic(x,z){
    aim(x,z);table(2.4,.92,.79);
    for(const side of [-1,1]){
      piece(m.wood,0,.465,side*.81,2.37,.085,.35,m.bevel);
      for(const xx of [-.84,.84])piece(m.steel,xx,.244,side*.81,.062,.45,.18);
      solid(2.37,.35,.51,0,side*.81);
    }
  }
  function displayCase(){
    piece(m.wood,0,.18,0,2.15,.35,.52);piece(m.dark,0,1.12,-.207,2.1,1.54,.05);
    for(const y of [.37,.93,1.46,1.91])piece(m.veneer,0,y,0,2.23,.065,.53);
    for(const x of [-1.065,1.065])piece(m.steel,x,1.12,0,.065,1.60,.52);
    for(let i=0;i<3;i++){
      const x=(i-1)*.56,y=i===1?.97:.41;
      piece(m.wood,x,y+.035,0,.23,.06,.19);
      piece(m.brass,x,y+.14,0,.045,.17,.045,m.cyl);
      piece(m.brass,x,y+.26,0,.18,.15,.18,sphere);
      for(const side of [-1,1])piece(m.brass,x+side*.10,y+.27,0,.093,.118,.10,ring,0,-side*.25);
      piece(m.dark,x,y+.338,0,.15,.006,.15,m.cyl);
      piece(m.brass,x,y+.036,.099,.145,.027,.004);
      piece(m.brass,x,y+.32,0,.196,.034,.19,m.cyl);
    }
    solid(2.23,.53,1.95);
  }
  function workstation(kind){
    table(2.15,.83,.77);
    piece(m.dark,-.29,.805,-.12,.38,.05,.22);
    piece(m.steel,-.29,.94,-.14,.044,.26,.04);
    piece(m.dark,-.29,1.15,-.13,.61,.39,.047,m.bevel);
    piece(m.mirror,-.29,1.15,-.101,.55,.32,.008);
    piece(m.dark,-.29,.792,.16,.52,.021,.17);
    if(kind==='treasury'){
      piece(m.paper,.65,.804,.07,.32,.052,.24);piece(m.dark,.64,.851,.09,.14,.044,.15);
    }else binders(.51,.77,-.08,3);
  }
  const clueSpots=Object.values(clues).map(c=>c.at);
  let classroomIndex=0;
  for(const [id,[x0,z0,x1,z1]] of Object.entries(roomLayouts)){
    if(roomTypes[id]==='class'){
      against(x1-.35,z1+.39,Math.PI,2.15,.5);shelving(2.15,1.21,'cubbies');
      const counterZ=id==='layans'?z0+.32:id==='w2a'?z0+.47:(z0+z1)/2;
      aim(x0-.365,counterZ,Math.PI/2);table(2.26,.63,.975);deskObjects(classroomIndex%3);
      aim(x0+.12,z1+.5-.10/CELL,Math.PI);
      piece(m.wood,0,1.37,0,1.38,.13,.057);
      for(const x of [-.54,-.29,0,.28,.54])piece(m.steel,x,1.34,.048,.027,.126,.076);
      for(const x of [-.42,.27]){
        piece(m.wood,x,1.20,.074,.23,.19,.058,ring);
        piece(x<0?m.green:m.caution,x,.98,.083,.31,.39,.135,m.bevel);
        piece(m.dark,x,.945,.16,.236,.15,.029,m.bevel);
      }
      const desks=classroomDesks(id);
      desks.forEach(([x,z],i)=>{
        if((i+classroomIndex)%4||clueSpots.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<.45))return;
        aim(x,z,(i%3-1)*.09);
        piece(m.green,.09,.911,.025,.27,.014,.21);
        piece(m.paper,.09,.924,.025,.25,.012,.194);
        for(const x of [-.028,.208])piece(m.wood,x,.93,.025,.006,.006,.20);
        piece(m.caution,-.12,.911,.031,.012,.157,.012,m.cyl,Math.PI/2);
        piece(m.steel,-.12,.911,.115,.012,.017,.012,m.cyl,Math.PI/2);
      });
      classroomIndex++;
    }
    if(roomTypes[id]==='bath'){
      aim(x1+.35,(z0+z1)/2,-Math.PI/2);sink(2.65,3,true);
      piece(m.paper,1.17,1.22,-.18,.23,.32,.14,m.bevel);
      piece(m.dark,1.17,1.105,-.1,.16,.021,.012);
      aim(x1+.24,z1+.18);bin();
    }
    if(roomTypes[id]==='admin'){
      against(x0-.34,z1-.10,Math.PI/2,1.67,.5);shelving(1.67,1.84,'archive');
      if(id==='office'||id==='secretary'){
        aim(x1+.13,z1-.35,-Math.PI/2);bench(2.08);
      }else{
        aim(x1+.28,(z0+z1)/2,-Math.PI/2);workstation(id);
        aim(x0+.97,z1+.35,Math.PI);bench(1.76);
      }
    }
  }
  for(const [x,z] of [[17.7,23.3],[21,23.3],[18.5,25.72]])picnic(x,z);
  against(21.9,25.68,-Math.PI/2,1.82,.5);shelving(1.82,1.49,'cubbies');
  aim(31.9,24.95,-Math.PI/2);sink(2.32,2);
  against(28.24,24.31,Math.PI/2,2.12,.5);shelving(2.12,1.9,'cubbies');
  aim(30.12,24.42);table(2.25,.91,.88,m.steel);
  for(const x of [-.53,.35]){
    piece(m.steel,x,1.00,0,.37,.239,.37,m.cyl);piece(m.dark,x,1.126,0,.34,.012,.34,m.cyl);
    for(const s of [-1,1])piece(m.steel,x+s*.213,1.065,0,.08,.03,.06);
  }
  against(31.74,25.97,Math.PI,.94,.77);
  piece(m.cabinet,0,1.00,0,.94,1.96,.77,m.bevel);
  for(const [y,h] of [[.72,1.34],[1.70,.56]]){
    piece(m.paper,0,y,.40,.89,h,.052,m.bevel);piece(m.steel,.34,y,.448,.038,.24,.035);
  }
  solid(.94,.86,1.98);
  aim(12,3.43);table(2.76,.90,.92);
  piece(m.paper,0,.947,0,.74,.049,.42);
  for(const x of [-.85,.85]){piece(m.brass,x,1.04,0,.10,.22,.10,m.cyl);piece(m.paper,x,1.23,0,.054,.19,.054,m.cyl);}
  aim(14.1,4.36,-.28);
  piece(m.wood,0,.10,0,.69,.16,.47);piece(m.veneer,0,.64,0,.39,.97,.32);
  piece(m.veneer,0,1.22,0,.82,.087,.57,m.bevel,-.18);solid(.82,.57,1.34);
  against(9.17,8.9,Math.PI/2,1.8,.5);shelving(1.8,1.40,'archive');
  aim(18.12,8.92);
  for(const h of [.20,.68])piece(m.steel,0,h,0,1.71,.065,.63);
  for(const x of [-.80,.80])for(const z of [-.26,.26])piece(m.steel,x,.48,z,.052,.86,.049);
  for(let i=0;i<4;i++)piece(i%2?m.caution:m.paper,(i-1.5)*.36,.44,0,.34,.34,.34,sphere);
  solid(1.74,.66,.91);
  for(const [x,z] of [[17.4,18.62],[31.54,18.25],[35.45,9.0],[47.05,9.02]])picnic(x,z);
  // Playhouse, sandbox and two seesaws occupy different corners of the playground.
  aim(46.32,4.40);
  for(const x of [-1.1,1.1])for(const z of [-.92,.92])piece(m.wood,x,1.03,z,.13,2.07,.13);
  for(const x of [-1.10,1.10])for(let j=0;j<6;j++)piece(m.green,x,.32+j*.144,0,.075,.12,1.76);
  piece(m.wood,0,.12,0,2.36,.15,2.06);
  for(const side of [-1,1])piece(m.caution,side*.62,2.22,0,1.44,.12,2.37,m.box,0,-side*.36);
  solid(2.40,2.14,2.52);
  aim(35.44,3.88);
  piece(m.sand,0,.075,0,3.12,.13,2.19);
  for(const side of [-1,1]){
    piece(m.wood,side*1.61,.125,0,.112,.22,2.42);
    piece(m.wood,0,.125,side*1.16,3.32,.22,.11);
  }
  piece(m.caution,.48,.23,-.27,.25,.20,.25,m.cyl);solid(3.32,2.43,.23);
  for(const x of [40.0,42.0]){
    aim(x,3.74,Math.PI/2);
    piece(m.steel,0,.36,0,.49,.67,.45);
    piece(m.wood,0,.67,0,3.12,.115,.20,m.bevel,0,.095);
    for(const side of [-1,1]){
      const y=.68+side*.11;
      piece(m.green,side*1.23,y+.04,0,.43,.095,.34,m.bevel,0,.095);
      piece(m.steel,side*.94,y+.18,0,.044,.35,.044);
      piece(m.caution,side*.94,y+.34,0,.052,.05,.31);
    }
    solid(3.12,.48,1.1);
  }
  furnishRecreation({aim,piece,solid,bench,picnic,m,sphere,ring});
  const hallCase=wallMount(27.72,38.35,-Math.PI/2,1.85,.50,'entry');
  aim(...hallCase.at,hallCase.face);displayCase();
  const hallBench=wallMount(23.0,37.35,Math.PI/2,2.12,.52,'entry');
  aim(...hallBench.at,hallBench.face);bench();
  // Attach each piece to an actual corridor wall. Skip intersections, entrances and lockers.
  const sites=[
    [4,12],[10,12],[16,12],[23,12],[31,12],[36,12],[44,12],[49,12],
    [4,18],[9,18],[41,18],[48,18],[13,16],[13,22],[36,15],[36,22],
    [6,24],[11,24],[18,28],[24,28],[30,28],[40,28],[45,28],[49,28],
    [6,33],[11,33],[16,33],[22,33],[30,33],[35,33],[42,33],[47,33],
  ];
  function lostProperty(){
    shelving(1.68,1.16,'cubbies');
    for(let i=0;i<2;i++)piece(i?m.caution:m.dark,-.35,1.20+i*.045,.03,.46-i*.07,.046,.29,m.bevel);
    piece(m.green,.49,1.27,.02,.18,.22,.18,m.cyl);
  }
  const hallFurniture=[bench,studyCounter,fountain,displayCase,bench,bin,
    bench,studyCounter,lostProperty,fountain,bench,()=>shelving(1.7,1.38,'archive')];
  let installed=0;
  for(const [x,z] of sites){
    if(grid[z]?.[x]!=='hall')continue;
    for(const [dx,dz] of [[0,-1],[0,1],[-1,0],[1,0]]){
      if(!edgeWall(x,z,dx,dz))continue;
      const xx=x+dx*(.5-.37/CELL),zz=z+dz*(.5-.37/CELL);
      if(lockers.some(l=>Math.hypot(l.at[0]-xx,l.at[1]-zz)<1.2))continue;
      if(obstacles.some(o=>Math.abs(o.x-xx*CELL)<o.w+(dx?.39:1.39)&&Math.abs(o.z-zz*CELL)<o.d+(dz?.39:1.39)))continue;
      aim(xx,zz,Math.atan2(-dx,-dz));
      hallFurniture[installed%hallFurniture.length]();installed++;break;
    }
  }
}

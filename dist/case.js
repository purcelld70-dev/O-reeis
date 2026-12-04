import {CELL,W,H,grid,edgeWall,thresholds,wallMount,exitCell,classroomDesks} from './layout.js';
export {CELL,CEILING,W,H,grid,zones,zoneLabels,roomLayouts,roomTypes,roomEntrances,openAir,
  edgeWall,pitchDimensions,exitCell,officeApproach,officeRetreat,patrolPoints,CHAIR_HEIGHT,classroomDesks} from './layout.js';
// The standing suit spans 2.66 metres in the source mesh. Its shoulders span about 1.02 m.
export const caioScale=1.33,caioRadius=.72;
const doorways=Object.values(thresholds).flat();
export function clearForSuit(x,z){
  return !doorways.some(({at,dx})=>Math.abs(x-at[0]*CELL)<(dx?.48:1.0)+caioRadius
    &&Math.abs(z-at[1]*CELL)<(dx?1.0:.48)+caioRadius);
}
export const doors={
  classGate:{...thresholds.classroom[0],cell:thresholds.classroom[0].outside,openAt:(night,step)=>night>1||step>=3},
  layanGate:{...thresholds.layans[0],cell:thresholds.layans[0].outside,openAt:(night,step)=>night>2||night===2&&step>=5},
  officeGate:{...thresholds.office[0],cell:thresholds.office[0].outside,openAt:(_night,_step,closed)=>!closed},
};
export const spawn=[null,[25,38],[10.02,21.4],[10.02,20.4],[26,30],[49.03,30.6]];
// Speeds are metres per second; the fourth night uses the door defence instead of a foot chase.
export const pursuit=[null,
  {speed:3.85,patrol:1.95,search:2.40,memory:1.9,reach:1.13},
  {speed:4.50,patrol:2.20,search:2.68,memory:2.4,reach:1.17},
  {speed:5.20,patrol:2.48,search:2.95,memory:2.9,reach:1.21},
  {speed:6.22,patrol:2.75,search:3.15,memory:3.3,reach:1.24},
  {speed:6.48,patrol:3.12,search:3.45,memory:3.8,reach:1.28},
];
export const startAI=[null,[13,24],[35,24],[13,12],[35,33],[50,29]];
export const security=[
  ['CORREDOR NORTE',[24,13],[14,13]],
  ['PÁTIO DO INTERVALO',[31,15.5],[18,19]],
  ['CANTINA',[22,24],[17,24]],
  ['DIRETORIA',[27.4,33.75],[26,32]],
];
const classFurniture=classroomDesks('classroom'),studying=classFurniture[1],pinkDesk=classFurniture[3],chairDesk=classFurniture[13];
const sheetAt=([x,z])=>[x,z+.094/CELL];
export const clues={
  note1:{at:[20,30.31],y:1.03,kind:'paper',label:'Bilhete da secretaria'},
  classKey:{at:[19.60,24.64],y:.925,kind:'key',label:'Chave da sala 19'},
  classGate:{at:doors.classGate.at,y:1.3,kind:'door',label:'Porta da sala 19'},
  notebook:{at:[chairDesk[0],chairDesk[1]+.69/CELL],y:.04,kind:'book',label:'Caderno de Caio'},
  namePhoto:{at:sheetAt(studying),y:.935,kind:'name',label:'Nome no caderno'},
  symbolsPhoto:{at:sheetAt(studying),y:.935,kind:'symbols',label:'Símbolos no caderno'},
  courtArea:{at:[24,10],y:1,kind:'trigger',label:'Quadra'},
  layanKey:{at:[30.55,9.65],y:.725,kind:'key',label:'Chave da sala do Layan'},
  layanGate:{at:doors.layanGate.at,y:1.27,kind:'door',label:'Porta da sala do Layan'},
  wallPhoto:{at:[49,28.56],y:1.56,kind:'wall',label:'Símbolo na parede'},
  notes3:{at:sheetAt(studying),y:1.03,kind:'paper',label:'Dois bilhetes'},
  anaBook:{at:sheetAt(pinkDesk),y:.95,kind:'pink',label:'Caderno de flamingos'},
  terminal:{at:[20,30.11],y:1.22,kind:'terminal',label:'Computador da secretaria'},
  exit:{at:exitCell,y:1.3,kind:'exit',label:'Saída principal'},
};
export const lockers=[
  {at:[7.12,11.68],face:0},{at:[38.15,11.68],face:0},
  {at:[12.69,22.10],face:Math.PI/2},{at:[16.0,34.30],face:Math.PI},
  {at:[39.1,34.30],face:Math.PI},{at:[46.76,30.45],face:Math.PI/2},
  {at:[17.76,30.10],face:Math.PI/2},{at:[36.28,25.73],face:-Math.PI/2},
].map(({at:[x,z],face})=>wallMount(x,z,face,.73,.64));
export const nights=[
  null,
  {title:'O caderno de Caio',duration:0,stages:[
    ['note1','Investigue a secretaria e leia o bilhete.','secretary'],
    ['classKey','Encontre a chave em uma mesa da cantina.','canteen'],
    ['classGate','Use a chave na porta da sala 19.','classroom'],
    ['notebook','Procure o caderno debaixo de uma cadeira.','classroom'],
  ]},
  {title:'As provas',duration:0,stages:[
    ['namePhoto','Fotografe o nome escrito no caderno.','classroom'],
    ['symbolsPhoto','Fotografe os símbolos desenhados no caderno.','classroom'],
    ['courtArea','Vá até a quadra procurar a chave.','court'],
    ['layanKey','Encontre a chave na quadra.','court'],
    ['layanGate','Abra a sala onde Layan morreu.','layans'],
    ['wallPhoto','Fotografe o símbolo na parede.','layans'],
  ]},
  {title:'Quem está falando?',duration:0,stages:[
    ['notes3','Leia os dois bilhetes.','classroom'],
    ['anaBook','Encontre o caderno rosa de flamingos.','classroom'],
    ['terminal','Descubra o nome e digite a senha no computador.','secretary'],
  ]},
  {title:'A diretoria',duration:300,stages:[[null,'Vigie as câmeras e sobreviva por cinco minutos.','office']]},
  {title:'A última tentativa',duration:0,stages:[['exit','Evite Caio e encontre a saída.','hall']]},
];
export const symbol='☪  △  ↓  ☹';
export const notes={
  note1:'Se alguém está lendo isso, me ajude, quero descansar, procure a chave da sala 19 e pegue o caderno.',
  note2:'Não conseguimos segurar ele aqui por muito tempo, e você não sai daqui até ter todas as respostas. O tempo que você esteve desacordado, seguramos eles na secretaria, fazendo ele sofrer, guarde esse caderno com você e procure provas de que Caio é o nosso assassino.',
  notes3:'Ele não deixa eu dizer meu nome, apenas deixa eu escrever pra você, mas se eu escrevo meu nome, eu irei perder meu poder, e eu não quero partir sem minha vingança, por favor, descubra meu nome.',
  riddle:'Eu sou mais inteligente, por isso eu morri.\n\nSeu nome parece o nome do meu time de coração.\nA última cor do arco-íris, um pouco mais Clara.\nA última palavra da frase anterior.',
};

// Each line supplies its set, spoken subtitle, and optional display duration.
export const scenes={
  opening:{title:'ITABUNA, BA  /  ANTES DA PRIMEIRA NOITE', lines:[
    ['police','PL1','Essa escola parece ser amaldiçoada, o nome nem parece fazer sentido.'],
    ['police','PL2','Mas é um caso interessante, eu quero muito investigar.'],
    ['colonel','Coronel','Mas filho, você é novato.'],
    ['police','PL2','Um novato sempre quer mostrar serviço.'],
    ['exterior','Coronel','Silêncio!! Olha, filho, se você quer mesmo investigar esse caso, vá, mas nos atualize de tudo...'],
    ['mark','Coronel','Algumas pessoas dizem sentir uma energia ruim ao passar perto desse colégio. E uma das meninas que estudava lá está desaparecida. E aqueles símbolos na parede... ninguém sabe o que significam.'],
    ['police','PL2','Mesmo assim eu quero investigar!'],
    ['colonel','Coronel','Ok, filho. Se você insiste, pegue o carro 4. Aqui está a chave.'],
    ['police','PL1','Até nunca mais, “filho”!'],
    ['arrival','','O carro 4 chega ao CADI.',9],
  ]},
  wake2:{title:'NOITE 02  /  SALA 19',lines:[
    ['class','Policial','Por que eu continuo aqui?'],['class','Bilhete',notes.note2],
  ]},
  court:{title:'VISÃO  /  QUADRA',lines:[
    ['futsal','','Layan, Caio, Kauã, Enzo e Davi jogam futsal.',4],
    ['layanghost','Layan','Eu não aguento segurar ele.'],
    ['layanghost','Layan','Eu quero descansar.'],
    ['layanghost','Layan','Acabe com ele por mim.'],
    ['layanghost','Layan','Eu que estou falando com você.'],
    ['layanghost','Layan','Me ajude.'],
  ]},
  ana:{title:'VISÃO  /  ANA CLARA',lines:[
    ['grades','Professor','Parabéns, Ana Clara, outro 10!'],
    ['grades','Ana Clara','Obrigado, professor, me esforcei muito.'],
    ['caioClass','Caio','Por que ela é melhor que eu? Eu estudei tanto e ainda tirei 6,7. Isso não pode ficar assim. Eu tenho que fazer algo.'],
    ['phone','Mensagem de Caio','Encontro de alunos para um grande evento de jogos! Venha para a escola e ativar o espírito de competição! Hoje às 19 horas.'],
    ['phone','Ana Clara','Obrigado, Caio, por me mostrar isso!'],
    ['anaOutside','','Do lado de fora do colégio, Ana Clara espera. Uma silhueta azul surge atrás dela.',5],
  ]},
  office:{title:'NOITE 04  /  DIRETORIA',lines:[
    ['class','Policial','Eu desisto, eu desisto desse caso, eu quero ir embora! Me tirem daqui!'],
    ['rescue','','Caio avança, mas Layan o intercepta.',4],
    ['anaghost','Ana Clara','Você disse que queria tomar conta do caso, então você vai cuidar do caso. Tentamos te ajudar e está nervoso demais, então vai aprender a enfrentar esse medo.'],
  ]},
  layan:{title:'VISÃO  /  LAYAN GUSMÃO',lines:[
    ['running','','Layan e Kauã correm com o celular. Caio vai atrás, enquanto Davi grava.',5],
    ['classTalk','Caio','Layan, você vai para esse evento da escola amanhã?'],
    ['classTalk','Layan','Que evento?'],
    ['classTalk','Caio','É um encontro de alunos, parece. Eu vou, e você?'],
    ['classTalk','Layan','Não vou fazer nada amanhã, então eu vou.'],
    ['circus','','Em uma tenda do circo, Caio encontra a fantasia e foge com ela.',5],
    ['trap','Layan','Esse é o grande encontro de alunos?'],
    ['trap','Caio','Não, esse é o seu encontro com o inferno.'],
    ['drag','','Caio leva Layan para a sala.',3],
    ['mark','','Caio desenha as quatro partes do símbolo na parede.',4],
  ]},
};

export const tile = (x,z)=>[Math.round(x/CELL),Math.round(z/CELL)];
export const id = (x,z)=>z*W+x;
export const zoneAt = (x,z)=>{const [a,b]=tile(x,z);return grid[b]?.[a]??'';};
export function walkable(x,z,closed){
  if(!grid[z]?.[x])return false;
  return true;
}
export function closedEdge(x,z,dx,dz,closed){
  if(edgeWall(x,z,dx,dz))return true;
  for(const [key,door] of Object.entries(doors)){
    if(closed[key]&&x+dx*.5===door.at[0]&&z+dz*.5===door.at[1])return true;
  }
  return false;
}
export function safePoint(x,z,radius,closed){
  const [cx,cz]=tile(x,z);
  for(const dx of [-radius,radius])for(const dz of [-radius,radius]){
    const [a,b]=tile(x+dx,z+dz);
    if(!walkable(a,b,closed))return false;
    if(a!==cx&&closedEdge(cx,cz,a-cx,0,closed))return false;
    if(b!==cz&&closedEdge(a,cz,0,b-cz,closed))return false;
  }
  return true;
}
export function lineClear(ax,az,bx,bz,closed){
  const dx=bx-ax,dz=bz-az,count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.27));
  for(let i=1;i<=count;i++){
    const [x,z]=tile(ax+dx*i/count,az+dz*i/count);
    if(!walkable(x,z,closed))return false;
    const [u,v]=tile(ax+dx*(i-1)/count,az+dz*(i-1)/count);
    if(u!==x&&closedEdge(u,v,x-u,0,closed))return false;
    if(v!==z&&closedEdge(x,v,0,z-v,closed))return false;
  }
  return true;
}
export function route(start,finish,closed){
  const [sx,sz]=start,[fx,fz]=finish;
  if(!walkable(fx,fz,closed))return [];
  const last=new Int16Array(W*H).fill(-1), from=id(sx,sz), to=id(fx,fz), queue=[from];
  last[from]=from;
  for(let i=0;i<queue.length&&last[to]<0;i++){
    const key=queue[i],x=key%W,z=Math.floor(key/W);
    for(const [nx,nz] of [[x,z-1],[x+1,z],[x,z+1],[x-1,z]]){
      const next=id(nx,nz);
      if(walkable(nx,nz,closed)&&!closedEdge(x,z,nx-x,nz-z,closed)&&last[next]<0){last[next]=key;queue.push(next);}
    }
  }
  if(last[to]<0)return [];
  const path=[];
  for(let p=to;p!==from;p=last[p])path.push([p%W,Math.floor(p/W)]);
  return path.reverse();
}

import {CELL,classroomDesks} from './layout.js';

const pupils=[
  ['urso','Lívia Reis','Ciências','O urso-de-óculos vive nos Andes. Desenhei as manchas que contornam os olhos.','Science','The spectacled bear lives in the Andes. I drew the markings around its eyes.'],
  ['surf','Ícaro Luz','Física','Contei sete ondas em um minuto. Amanhã vou repetir a medida na maré baixa.','Physics','I counted seven waves in one minute. Tomorrow I’ll repeat the measurement at low tide.'],
  ['futebol','Bento Sá','Matemática','Treino de quinta: 12 chutes, 9 no gol. Aproveitamento: 9 ÷ 12 = 75%.','Math','Thursday practice: 12 shots, 9 on target. Accuracy: 9 ÷ 12 = 75%.'],
  ['aves','Maya Dias','Artes','Andorinhas no beiral da cantina. A asa da esquerda ficou curta no primeiro esboço.','Art','Swallows on the cafeteria roof. The left wing came out short in my first sketch.'],
  ['cosmos','Tomás Brito','Astronomia','Desenhei Saturno inclinado. Os anéis aparecem quase de lado pelo telescópio.','Astronomy','I sketched Saturn at a tilt. The rings look nearly edge-on through the telescope.'],
  ['folhas','Iara Costa','Botânica','A folha do pé de goiaba tem nervuras em pares. A do capim tem linhas paralelas.','Botany','Guava leaves have paired veins. Grass blades have parallel lines.'],
  ['fita','Noel Rocha','Música','Lado B: gravar a chuva no telhado para abrir a apresentação de sexta.','Music','Side B: record the rain on the roof for the opening of Friday’s performance.'],
  ['rosa','Rita Melo','Geografia','Marquei no mapa o caminho que a água faz do jardim até o rio.','Geography','I marked the route water takes from the garden to the river on the map.'],
];
const desks=classroomDesks('classroom');
export const journals=pupils.map(([art,owner,subject,note,enSubject,enNote],i)=>{
  const [x,z]=desks[[0,4,6,8,12,15,19,22][i]],floor=i===2||i===7;
  return {art,owner,subject,note,enSubject,enNote,at:[x+(floor?.06:-.015),z+(floor?.68:.06)/CELL],y:floor?.009:.905};
});

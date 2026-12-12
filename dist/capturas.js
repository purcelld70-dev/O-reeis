import {setLanguage} from './locale.js';
try{setLanguage(JSON.parse(localStorage.getItem('fnac1-settings-v1'))?.language);}catch{setLanguage('pt-BR');}
const en=document.documentElement.lang.startsWith('en');
const groups={
  all:'Todas',previas:en?'New photos':'Prévias',recreacao:'Recreação',class:'Salas de aula',common:'Áreas comuns',admin:'Administração',bath:'Banheiros',
  special:'Áreas especiais',hall:'Entrada e corredores',outside:'Fachada',cutscene:'Cutscenes',details:'Detalhes',
};
const filters=document.querySelector('#archive-filters');
const grid=document.querySelector('#archive-grid');
const count=document.querySelector('#archive-count');
const dialog=document.querySelector('#archive-full');
const fullImage=document.querySelector('#full-image');
const fullDownload=document.querySelector('#full-download');
document.querySelector('#close-full').onclick=()=>dialog.close();
function showFull(item){
  document.querySelector('#full-label').textContent=item.title+' · '+(item.source||'Blender');
  fullImage.src=fullDownload.href='./capturas/'+item.file;
  fullImage.alt=item.title;
  fullDownload.download=item.file;
  dialog.showModal();
}
try{
  const response=await fetch('./capturas/lista.json');
  if(!response.ok)throw Error('Falha ao carregar as imagens.');
  const images=await response.json();
  const cards=images.map(item=>{
    const card=document.createElement('button');card.className='archive-tile';
    if(en&&item.en)item.title=item.en;
    card.dataset.group=item.group;card.dataset.preview=String(!!item.preview);
    card.dataset.recreacao=String(!!item.park||/^\d+-(park|aventura|bosque|pomar|lama|montes|detalhe-tunel)\.jpg$/.test(item.file));
    const img=document.createElement('img');
    img.src='./capturas/'+item.file;img.alt='';img.loading='lazy';
    img.width=832;img.height=468;
    const label=document.createElement('span');label.textContent=item.title;
    card.append(img,label);
    card.onclick=()=>showFull(item);
    grid.append(card);
    return card;
  });
  function filter(key){
    let visible=0;
    for(const card of cards){
      const matches=key==='all'||(key==='previas'&&card.dataset.preview==='true')||card.dataset.group===key||(key==='recreacao'&&card.dataset.recreacao==='true');
      card.hidden=!matches;if(matches)visible++;
    }
    for(const button of filters.children)button.setAttribute('aria-pressed',String(button.dataset.group===key));
    count.textContent=visible+' '+(visible===1?'imagem':'imagens');
  }
  for(const [key,label] of Object.entries(groups)){
    const button=document.createElement('button');button.textContent=label;
    button.dataset.group=key;button.onclick=()=>{history.replaceState(null,'','#'+key);filter(key);};
    filters.append(button);
  }
  const fromHash=()=>filter(Object.hasOwn(groups,location.hash.slice(1))?location.hash.slice(1):'all');
  fromHash();window.addEventListener('hashchange',fromHash);
}catch{
  count.textContent='Não foi possível carregar a galeria.';
}

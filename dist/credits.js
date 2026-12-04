const groups=[
  ['Ideia de jogo',['Enzo Manoel','Davi Chaves','Kauã']],
  ['Ajudantes',['Davi Menezes','Claude IA','CHAT GPT']],
  ['História',['Enzo Manoel','Kauã']],
  ['Jogo',['Temporariamente feito pelo Claude IA, mas com planejamento de ser lançado no Roblox futuramente.']],
];
export function creditList(){
  const wrap=document.createElement('div');wrap.className='credit-list';
  for(const [role,names] of groups){
    const group=document.createElement('section'),title=document.createElement('h3');
    title.textContent=role;group.append(title);
    for(const name of names){const p=document.createElement('p');p.textContent=name;group.append(p);}
    wrap.append(group);
  }
  return wrap;
}
export function endingSequence(roll,card,audio,onEnd){
  roll.replaceChildren();card.hidden=true;roll.hidden=false;
  const film=document.createElement('div');film.className='credit-film';
  for(const file of ['59-caio-escala.jpg','50-bote.jpg']){
    const img=new Image();img.src='./capturas/'+file;img.alt='Caio';film.append(img);
  }
  roll.append(film,creditList());
  let time=0,next=0;
  const melody=[62,69,72,71,67,64,65,69,67,62,57,60,62,65,64,57,62,69,72,74,71,67,65,62];
  return delta=>{
    time+=delta;
    while(next<melody.length&&time>=next*1.25){
      const hz=440*2**((melody[next]-69)/12);audio.tone(hz,hz*.999,1.65,.105,'sine');
      if(next%4===0){audio.tone(hz*.5,hz*.5,3.8,.080,'triangle');audio.tone(hz*.75,hz*.75,3.4,.042,'sine');}
      next++;
    }
    const t=Math.min(time/32,1),list=roll.lastChild;
    list.style.transform='translateY('+(roll.clientHeight-t*(roll.clientHeight+list.offsetHeight))+'px)';
    film.style.transform='translateY('+(77-148*t)+'%)';
    if(time>=32){roll.hidden=true;card.hidden=false;onEnd();}
  };
}

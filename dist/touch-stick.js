export function attachStick(base,enabled){
  const knob=base.firstElementChild;
  let pointer=null,cx=0,cy=0,radius=1;
  const stick={x:0,y:0,reset};
  function reset(){
    const id=pointer;pointer=null;stick.x=stick.y=0;knob.style.transform='';base.classList.remove('engaged');
    if(id!==null&&base.hasPointerCapture?.(id))base.releasePointerCapture(id);
  }
  function move(event){
    if(event.pointerId!==pointer)return;
    const x=(event.clientX-cx)/radius,y=(cy-event.clientY)/radius,length=Math.hypot(x,y);
    const travel=Math.min(length,1),scale=travel/(length||1);
    knob.style.transform='translate('+x*scale*radius+'px,'+(-y*scale*radius)+'px)';
    const force=Math.max(0,travel-.08)/(.92*(length||1));stick.x=x*force;stick.y=y*force;
  }
  base.addEventListener('pointerdown',event=>{
    if(pointer!==null||!enabled())return;
    event.preventDefault();cx=event.clientX;cy=event.clientY;radius=Math.max(1,base.clientWidth*.30);
    pointer=event.pointerId;base.classList.add('engaged');try{base.setPointerCapture(pointer);}catch{}
  });
  window.addEventListener('pointermove',move);
  const release=event=>{if(event.pointerId===pointer)reset();};
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release);
  base.addEventListener('lostpointercapture',release);
  for(const type of ['blur','orientationchange','resize'])window.addEventListener(type,reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  return stick;
}

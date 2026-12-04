// Keep the movement finger independent of the finger looking around on the canvas.
export function attachStick(base,enabled){
  const knob=base.firstElementChild;
  let pointer=null,cx=0,cy=0,radius=1;
  const stick={x:0,y:0,reset};
  function reset(){
    const id=pointer;pointer=null;stick.x=stick.y=0;
    knob.style.transform='';base.classList.remove('engaged');
    if(id!==null&&base.hasPointerCapture?.(id))base.releasePointerCapture(id);
  }
  function move(event){
    if(event.pointerId!==pointer)return;
    const x=(event.clientX-cx)/radius,y=(cy-event.clientY)/radius;
    const length=Math.hypot(x,y),travel=Math.min(length,1),scale=length?travel/length:0;
    knob.style.transform='translate('+x*scale*radius+'px,'+(-y*scale*radius)+'px)';
    const force=length?Math.max(0,travel-.13)/(.87*length):0;
    stick.x=x*force;stick.y=y*force;
  }
  base.addEventListener('pointerdown',event=>{
    if(pointer!==null||!enabled())return;
    event.preventDefault();const rect=base.getBoundingClientRect();
    cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;radius=Math.max(1,rect.width*.31);
    pointer=event.pointerId;base.setPointerCapture(pointer);base.classList.add('engaged');move(event);
  });
  base.addEventListener('pointermove',move);
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    base.addEventListener(name,event=>{if(event.pointerId===pointer)reset();});
  }
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  return stick;
}

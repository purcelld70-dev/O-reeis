export const infraredFilter='grayscale(1) sepia(1) saturate(2.25) hue-rotate(51deg) brightness(1.15) contrast(.96)';
const pad=n=>String(n).padStart(2,'0');
export function tapeTime(seconds){
  const t=Math.floor(seconds)%86400;
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(pad).join(':');
}
export function moveCamcorder(tape,dt,reduced){
  const duration=reduced?.28:tape.raised?.76:.64;
  tape.lift=Math.max(0,Math.min(1,tape.lift+(tape.raised?dt:-dt)/duration));
  tape.on=tape.lift>=.97&&tape.charge>0;
}
export function cameraBattery(tape,dt){
  tape.charge=Math.max(0,Math.min(100,tape.charge-(tape.on?dt*100/150:0)));
  if(tape.charge===0&&tape.on){tape.on=false;tape.raised=false;return true;}
  return false;
}

export function tapeFault(tape,dt){
  if(!tape.on){tape.fault='';tape.faultLeft=0;return '';}
  if(tape.faultLeft>0){
    tape.faultLeft-=dt;if(tape.faultLeft<=0)tape.fault='';
  }else{
    tape.nextFault=(tape.nextFault??2.4)-dt;
    if(tape.nextFault<=0){
      const types=['tracking','dropout','sync'];
      const i=((tape.lastFault??Math.floor(Math.random()*3))+1+Math.floor(Math.random()*2))%3;
      tape.lastFault=i;tape.fault=types[i];tape.faultLeft=i===1?.32:.54;
      tape.nextFault=(tape.charge<22?2.4:5)+Math.random()*5;
    }
  }
  return tape.fault||'';
}

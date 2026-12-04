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
  tape.charge=Math.max(0,Math.min(100,tape.charge+dt*(tape.on?-100/150:100/205)));
  if(tape.charge===0&&tape.on){tape.on=false;tape.raised=false;return true;}
  return false;
}

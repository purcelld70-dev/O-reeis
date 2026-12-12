// Only these indoor fittings receive mains power. Other installed housings stay dark.
const circuits=new Map();
function circuit(x,z,power,color,cycle=0,phase=0){
  circuits.set(x+','+z,{power,color,cycle,phase});
}
const amber=0xffcd91,white=0xdde9db,cool=0xb5d3e9;
circuit(25,37,170,amber,7.4,.8); // entrance vestibule
circuit(17,33,82,white);circuit(37,33,15,cool);
// Cold fluorescents in the two long wings, with a failing amber fixture at the bend.
circuit(41,33,64,0x80cdff);
circuit(44,34,24,0xff924b,11.4,3.2);
circuit(8,12,58,0x87cbf1,12.6,1.1);
circuit(18,12,41,0x85c3ed);
circuit(13,24,19,amber,10.1,4.2);circuit(35,19,90,cool,8.6,3.3);circuit(25,12,74,white);
circuit(20,30,86,amber);circuit(19,24,71,white);circuit(30,24,13,cool);
circuit(9,20,17,cool);circuit(42,15,68,white);circuit(49,30,14,amber,11.3,7.1);
circuit(9,25,13,cool,9.1,1.4);circuit(26,30,24,amber);circuit(12,5,18,amber);
circuit(33,28,16,cool);circuit(42,36,19,cool);
export const indoorCircuit=(x,z)=>circuits.get(x+','+z);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function voltage(circuit,time,reduce=false){
  if(!circuit?.cycle||reduce)return 1;
  const t=(time+circuit.phase)%circuit.cycle;
  // A failed strike, a dim hold, then a soft restart. Independent clocks avoid a whole-school flash.
  const outage=smooth((t-2.0)/.19)*(1-smooth((t-2.58)/.30));
  const sag=smooth((t-4.25)/.28)*(1-smooth((t-4.60)/.43));
  return 1-.965*outage-.52*sag;
}

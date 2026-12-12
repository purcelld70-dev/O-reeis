import * as T from 'three';

const tau=Math.PI*2;
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const node=name=>T.PropertyBinding.sanitizeNodeName(name);
function clip(name,duration,samples,evaluate){
  const channels=new Map(),times=[],e=new T.Euler(),q=new T.Quaternion();
  for(let i=0;i<=samples;i++){
    const u=i/samples;times.push(duration*u);
    const put=(key,values)=>{if(!channels.has(key))channels.set(key,[]);channels.get(key).push(...values);};
    const rotate=(name,x=0,y=0,z=0)=>{
      q.setFromEuler(e.set(x,y,z,'YXZ'));put(node(name)+'.quaternion',[q.x,q.y,q.z,q.w]);
    };
    const move=(name,x,y,z)=>put(node(name)+'.position',[x,y,z]);
    evaluate(u,rotate,move);
  }
  const tracks=Array.from(channels,([key,values])=>key.endsWith('.position')?new T.VectorKeyframeTrack(key,times,values):new T.QuaternionKeyframeTrack(key,times,values));
  return new T.AnimationClip(name,duration,tracks);
}
// Neutral distances in the revised GLB, before applying the global costume scale.
const hipHeight=1.126,thighLength=.460,shinLength=.439;
function leg(side,forward,height,pelvis,foot,rotate){
  const down=1.111+pelvis-(.212+height),reach=Math.min(thighLength+shinLength-.001,Math.hypot(down,forward));
  const knee=Math.acos(T.MathUtils.clamp((reach*reach-thighLength**2-shinLength**2)/(2*thighLength*shinLength),-1,1));
  const thigh=-Math.atan2(forward,down)-Math.atan2(shinLength*Math.sin(knee),thighLength+shinLength*Math.cos(knee));
  rotate('Coxa.'+side,thigh+.013);rotate('Canela.'+side,knee-.054);
  rotate('Pé.'+side,foot-thigh-knee+.041);
}
function gait(running){
  const duration=running?.72:1.04,stance=running?.43:.61,travel=running?1.205:.928;
  return clip(running?'Correndo':'Andando',duration,40,(u,rot,move)=>{
    const angle=tau*u,beat=Math.cos(2*angle-.45);
    const pelvis=(running?-.186:-.085)+(running?.055:.028)*beat;
    move('Quadril',Math.sin(angle)*(running?.023:.046),hipHeight+pelvis,0);
    rot('Quadril',0,.072*Math.sin(angle),-.040*Math.sin(angle));
    rot('Tórax',running?.235+.055*beat:.055+.022*beat,-.135*Math.sin(angle),.055*Math.sin(angle));
    rot('Cabeça',running?-.16-.045*beat:-.03-.023*beat,.065*Math.sin(angle-.28),-.042*Math.sin(angle-.17));
    rot('Mandíbula',.054+(running?.074:.027)*(.5+.5*Math.sin(2*angle-.9)));
    rot('Dobra da orelha',.08*Math.sin(2*angle-.6),0,.054*Math.sin(angle-.9));
    rot('Orelha ereta',.055*Math.sin(2*angle-.85),0,-.041*Math.sin(angle-.5));
    for(const [index,side] of ['D','E'].entries()){
      const ph=(u+index*.5)%1,ground=ph<stance,f=ground?ph/stance:(ph-stance)/(1-stance);
      const forward=ground?(.5-f)*travel:(ease(f,0,1)-.5)*travel;
      const lift=ground?0:(running?.28:.155)*Math.sin(Math.PI*f)**1.3;
      const foot=ground?-.14+.32*ease(f,.62,1):.18-.32*ease(f,.12,.88);
      leg(side,forward,lift+.12*Math.abs(foot),pelvis,foot,rot);
      const arm=Math.cos(tau*ph),s=index?1:-1;
      rot('Braço.'+side,arm*(running?.78:.48),-.055*s,s*(running?.11:.066));
      rot('Antebraço.'+side,-(running?.93:.28)+arm*(running?.25:.11));
      rot('Mão.'+side,.085*Math.sin(tau*ph-.6),.063*s);
    }
  });
}
function scare(){
  return clip('Bote',1.62,56,(u,rot,move)=>{
    const t=u*1.62,brace=ease(t,0,.27)*(1-ease(t,.30,.55)),hit=ease(t,.30,.56),settle=ease(t,.65,1.32);
    const echo=Math.sin((t-.53)*23)*Math.exp(-Math.max(0,t-.53)*7)*hit;
    const pelvis=-.135*brace-.11*hit+.033*settle;
    move('Quadril',-.032*brace+.035*hit,hipHeight+pelvis,.06*hit);
    rot('Tórax',-.18*brace+.37*hit-.088*settle,.19*brace-.14*hit,-.09*hit);
    rot('Cabeça',.16*brace-.29*hit+.05*echo,-.24*brace+.20*hit-.13*settle,.086*hit);
    rot('Mandíbula',.075+.05*brace+1.03*ease(t,.38,.58)-.22*settle+.09*echo);
    rot('Orelha ereta',-.22*brace+.18*hit-.07*echo,0,-.12*hit);
    rot('Dobra da orelha',-.31*brace+.24*hit-.12*echo,0,.23*hit);
    for(const [i,side] of ['D','E'].entries()){
      const s=i?1:-1,grip=ease(t,.53+i*.06,.82+i*.08);
      leg(side,(i?-.20:.23)*hit,0,pelvis,0,rot);
      rot('Braço.'+side,.24*brace-(i?1.31:1.04)*hit,.12*s*hit,s*(.14+(.72+i*.14)*hit));
      rot('Antebraço.'+side,-.37-.40*brace+.24*hit-.27*grip,.10*s*hit);
      rot('Mão.'+side,.12+.31*brace-.20*hit,.21*s*hit,.10*s*grip);
      for(let j=1;j<=4;j++){
        rot('Dedo '+j+' base.'+side,-.12+.23*hit-(.34+j*.05)*grip,0,s*(j-2.5)*.10*hit);
        rot('Dedo '+j+' ponta.'+side,-.19+.25*hit-.48*grip);
      }
    }
  });
}
export const caioClips=()=>[gait(false),gait(true),scare()];

// The feet stay planted. The head finds the player before the shoulders follow.
export function watch(){
  return clip('Parado',3.8,72,(u,rot)=>{
    const slow=Math.sin(tau*u),tilt=ease(u,.015,.102)-ease(u,.58,.81);
    const twitch=ease(u,.103,.121)-ease(u,.121,.171);
    rot('Tórax',.066+.016*slow,-.07*tilt,-.023*slow);
    rot('Cabeça',-.009+.023*tilt,.051*tilt+.021*slow,.036+.053*tilt+.028*twitch);
    rot('Mandíbula',.021+.045*tilt+.018*slow+.042*twitch);
    rot('Orelha ereta',.072*tilt,0,-.064*slow);
    rot('Dobra da orelha',.053*slow+.06*twitch,0,.087*tilt);
    for(const side of ['D','E']){
      const s=side==='D'?-1:1;
      // One hand advances while the other hangs below the cuff.
      rot('Braço.'+side,s<0?-.115+.036*slow:.023,-.035*s,s*((s<0?.099:.018)+.019*slow));
      rot('Antebraço.'+side,s<0?-.38-.085*tilt:-.115+.052*slow);
      rot('Mão.'+side,.081*slow,.13*s,.06*s);
      for(let j=1;j<=4;j++){
        const bend=.16+.07*Math.cos(tau*u+j*.67)+.15*tilt;
        rot('Dedo '+j+' base.'+side,-bend,0,.02*s*(j-2.4));
        rot('Dedo '+j+' ponta.'+side,-bend*.85);
      }
    }
  });
}

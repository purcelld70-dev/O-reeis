export class Sound {
  constructor(){this.ctx=null;this.volume=.52;this.muted=false;this.threat=0;}
  start(){
    if(this.ctx){void this.ctx.resume();return;}
    try{
      this.ctx=new (window.AudioContext||window.webkitAudioContext)();
      const c=this.ctx;
      this.bus=c.createGain();this.bus.gain.value=this.muted?0:this.volume;this.bus.connect(c.destination);
      this.amb=c.createGain();this.amb.gain.value=.063;this.amb.connect(this.bus);
      for(const [freq,amp,type] of [[43,.37,'sine'],[56.1,.20,'triangle'],[66,.15,'sine'],[103.8,.05,'sine']]){
        const osc=c.createOscillator(),g=c.createGain();
        osc.frequency.value=freq;osc.type=type;g.gain.value=amp;osc.connect(g);g.connect(this.amb);osc.start();
      }
      const length=c.sampleRate*2;
      this.noise=c.createBuffer(1,length,c.sampleRate);
      const sample=this.noise.getChannelData(0);
      for(let i=0;i<sample.length;i++)sample[i]=Math.random()*2-1;
      void c.resume();
    }catch{this.ctx=null;}
  }
  settings(o){
    this.volume=o.volume;this.muted=o.muted;
    if(this.bus)this.bus.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.10);
  }
  mood(threat,menu=false){
    if(!this.amb)return;
    if(this.threat===threat&&this.menu===menu)return;
    this.threat=threat;this.menu=menu;
    this.amb.gain.setTargetAtTime(menu?.084:threat?.125:.066,this.ctx.currentTime,.36);
  }
  tone(freq,end,seconds,vol=.18,type='sine',delay=0){
    if(!this.ctx)return;
    const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,end),t+seconds);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.025,seconds*.1));
    g.gain.exponentialRampToValueAtTime(.001,t+seconds);
    o.connect(g);g.connect(this.bus);o.start(t);o.stop(t+seconds+.02);
  }
  grit(seconds,frequency,vol=.14,type='lowpass'){
    if(!this.ctx||!this.noise)return;
    const c=this.ctx,t=c.currentTime,n=c.createBufferSource(),g=c.createGain(),filter=c.createBiquadFilter();
    n.buffer=this.noise;filter.type=type;filter.frequency.value=frequency;g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.001,t+seconds);
    n.connect(filter);filter.connect(g);g.connect(this.bus);n.start(t,Math.random()*.5);n.stop(t+seconds);
  }
  event(key){
    if(key==='softStep'){this.tone(68,36,.12,.035);this.grit(.055,350,.038);}
    if(key==='cameraGrip'){this.grit(.20,690,.075);this.tone(145,98,.09,.034,'triangle');}
    if(key==='step'){this.tone(96,35,.175,.10);this.grit(.10,510,.16);}
    if(key==='latch'){this.grit(.09,1750,.16);this.tone(327,98,.12,.08,'triangle');}
    if(key==='heavy'){this.tone(68,28,.28,.105);this.grit(.15,310,.13);}
    if(key==='shutter'){this.grit(.13,2390,.34,'highpass');this.tone(910,332,.07,.085,'square');}
    if(key==='door'){this.grit(.52,570,.33);this.tone(105,38,.44,.30,'triangle');}
    if(key==='signal'){this.grit(.17,1020,.22,'bandpass');this.tone(790,270,.11,.059,'triangle');}
    if(key==='breaker'){this.grit(.16,780,.22);this.tone(94,31,.34,.15,'sawtooth');}
    if(key==='button'){this.tone(310,194,.105,.085,'triangle');}
    if(key==='clue'){this.tone(270,350,.24,.10);this.tone(415,407,.4,.072,'sine',.14);}
    if(key==='ghost'){this.tone(215,153,.9,.18,'triangle');this.tone(367,141,1.15,.17,'sine');}
    if(key==='pursuit'){this.tone(67,37,.78,.23,'triangle');this.tone(49,31,.68,.15,'triangle',.25);}
    if(key==='shock'){this.grit(.52,1230,.45,'highpass');this.tone(198,57,.75,.33,'sawtooth');this.tone(463,81,.65,.17,'square');}
  }
  speak(text,enabled,who='',language='pt-BR'){
    if(!('speechSynthesis' in window))return;
    speechSynthesis.cancel();
    if(!enabled||this.muted||!who||['Bilhete','Mensagem de Caio'].includes(who))return;
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang=language==='en'?'en-US':'pt-BR';utterance.rate=.94;utterance.volume=this.volume*.83;
    utterance.pitch=who==='Coronel'?.72:who==='Ana Clara'?1.13:who==='Layan'?1.02:.89;
    const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(language==='en'?'en':'pt'));
    if(voice)utterance.voice=voice;
    speechSynthesis.speak(utterance);
  }
}

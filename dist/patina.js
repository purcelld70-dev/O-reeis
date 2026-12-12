// Sparse scratches, flaked ink, and water stains. The seed keeps the same damage when switching language.
export function age(ctx,seed=11,amount=1){
  const {width:w,height:h}=ctx.canvas;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  ctx.save();
  for(let i=0;i<34;i++){
    const x=w*rnd(),y=i%3===0?h*rnd():i%2?0:h,r=h*(.016+rnd()*.38);
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(36,22,11,.28)');g.addColorStop(.84,'rgba(94,49,16,.09)');g.addColorStop(1,'rgba(64,26,9,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  for(let i=0;i<w*h*.018*amount;i++){
    const x=rnd()*w,y=rnd()*h,s=Math.min(x,y,w-x,h-y)<14?2:1;
    ctx.fillStyle=rnd()<.78?'rgba(35,29,20,.62)':'rgba(206,184,135,.45)';
    ctx.fillRect(x,y,s*(.4+2.3*rnd()),s*(.38+rnd()*1.5));
    if(i%17===0){
      ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.48+rnd()*.63;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rnd()*10,y+1);ctx.lineTo(x+15*rnd(),y+rnd()*5);ctx.stroke();
    }
  }
  const shade=ctx.createLinearGradient(0,0,0,h);
  for(const [stop,alpha] of [[0,.56],[.09,.05],[.85,.01],[1,.46]])shade.addColorStop(stop,'rgba(26,17,7,'+alpha+')');
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
}

// A strip travels along the projected viewport diagonal. Its opaque core
// is wider than that projection, so both corners disappear before handoff.
export function travel(canvas, origin, returning, handoff, reduced) {
  const ctx = canvas.getContext('2d');
  if (reduced.matches || !ctx) { handoff(); return Promise.resolve(); }
  const clamp = n => Math.max(0, Math.min(1,n));
  const ease = n => { n=clamp(n); return n*n*(3-2*n); };
  const mist = document.createElement('canvas');
  mist.width=640; mist.height=240;
  const ink=mist.getContext('2d'), pixels=ink.createImageData(mist.width,mist.height);
  for(let y=0;y<mist.height;y++) for(let x=0;x<mist.width;x++){
    const u=x/mist.width, v=y/mist.height, edge=Math.abs(2*u-1);
    const fold=Math.sin(v*9+u*13)+.52*Math.sin(v*17-u*25)+.17*Math.sin(v*39+u*53);
    const vein=Math.exp(-Math.abs(Math.sin(u*19+v*5+fold))*3);
    const filaments=.5+.5*Math.sin(71*u+33*v+4*fold+Math.sin(v*29));
    const grain=(Math.random()-.5)*.045;
    const glow=.22+.17*Math.sin(u*17+v*4+fold)+.35*vein+.16*vein*filaments+grain;
    const i=4*(y*mist.width+x);
    pixels.data[i]=46+178*glow;
    pixels.data[i+1]=35+137*glow;
    pixels.data[i+2]=58+76*glow;
    pixels.data[i+3]=255*(1-ease((edge-.48)/.52));
  }
  ink.putImageData(pixels,0,0);
  let width,height,span,cross,angle;
  function size(){
    width=innerWidth; height=innerHeight;
    const dpr=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    angle=-.41+(returning?Math.PI:0);
    span=Math.abs(width*Math.cos(angle))+Math.abs(height*Math.sin(angle));
    cross=Math.abs(width*Math.sin(angle))+Math.abs(height*Math.cos(angle));
  }
  size();
  const dust=Array.from({length:Math.min(3300,Math.max(1240,Math.round(width*height/330)))},()=>({
    u:Math.random(),v:Math.random(),z:.25+Math.random()*.75,phase:Math.random()*6.28
  }));
  function fleck(x,y,r,star){
    if(!star){ctx.fillRect(x,y,r,r);return;}
    ctx.beginPath();ctx.moveTo(x-r*2,y);ctx.lineTo(x-r*.32,y-r*.32);
    ctx.lineTo(x,y-r*2.7);ctx.lineTo(x+r*.32,y-r*.32);ctx.lineTo(x+r*2,y);
    ctx.lineTo(x+r*.32,y+r*.32);ctx.lineTo(x,y+r*2.7);ctx.lineTo(x-r*.32,y+r*.32);ctx.fill();
  }
  return new Promise(resolve=>{
    let elapsed=0,last=0,frame=0,switched=false;
    const swap=()=>{if(!switched){switched=true;handoff();}};
    function finish(){
      swap();cancelAnimationFrame(frame);window.removeEventListener('resize',size);
      document.removeEventListener('visibilitychange',visibility);
      reduced.removeEventListener('change',finish);canvas.width=canvas.height=1;resolve();
    }
    function visibility(){cancelAnimationFrame(frame);last=0;if(!document.hidden)frame=requestAnimationFrame(draw);}
    function draw(now){
      if(last)elapsed+=now-last;last=now;
      const t=elapsed/1000;
      ctx.clearRect(0,0,width,height);
      ctx.fillStyle='#ffe0a2';
      if(t<2.1){
        const g=clamp((t-.8)/.6);
        for(let i=0;i<Math.floor(135*g);i++){
          const p=dust[i],a=p.phase+t*(1+p.z),r=9+((p.u+.64*t)%1)**2*(40+85*g);
          ctx.globalAlpha=g*(1-ease((t-1.4)/.7))*(.4+.6*p.z);
          fleck(origin.x+Math.cos(a)*r,origin.y+Math.sin(a)*r*.76,p.z*1.9,i%12===0);
        }
      }
      if(t>=1.4){
        const center=t<2.6?-1.85*(1-ease((t-1.4)/1.2)):1.85*ease((t-3.1)/1.4);
        ctx.save();ctx.translate(width/2,height/2);ctx.rotate(angle);
        ctx.globalAlpha=1;
        ctx.drawImage(mist,(center-1.32)*span,-cross*.51,2.64*span,cross*1.02);
        for(let i=0;i<dust.length;i++){
          const p=dust[i],u=(p.u+t*(.07+.10*p.z))%1;
          const x=(center+(u-.5)*2.64)*span;
          const y=((p.v+.018*t*p.z)%1-.5)*cross;
          ctx.globalAlpha=(1-ease((Math.abs(u-.5)-.28)/.22))*(.78+.21*Math.sin(p.phase+t*4));
          ctx.fillStyle=i%5===0?'#fff4d6':'#edc586';
          fleck(x,y,.65+1.6*p.z,i%13===0);
        }
        ctx.restore();
      }
      ctx.globalAlpha=1;
      if(t>=2.78)swap();
      if(t>=4.5)finish();else frame=requestAnimationFrame(draw);
    }
    window.addEventListener('resize',size);
    document.addEventListener('visibilitychange',visibility);
    reduced.addEventListener('change',finish);
    frame=requestAnimationFrame(draw);
  });
}

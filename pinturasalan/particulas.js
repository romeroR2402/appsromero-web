// Efectos de pintura: pinceladas en la portada, cuadros hechos de particulas y salpicaduras.
// Si algo aqui falla, la pagina sigue funcionando con imagenes normales.
const Arte={quiet:matchMedia('(prefers-reduced-motion:reduce)').matches};
{
const cache={},rnd=(a,b)=>a+Math.random()*(b-a);
const read=src=>cache[src]??=new Promise((ok,no)=>{const i=new Image;i.onload=()=>{try{const k=Math.min(1,110/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,i.width*k|0);c.height=Math.max(1,i.height*k|0);const g=c.getContext('2d');g.drawImage(i,0,0,c.width,c.height);ok({w:c.width,h:c.height,r:i.width/i.height,d:g.getImageData(0,0,c.width,c.height).data})}catch(e){no(e)}};i.onerror=no;i.crossOrigin='anonymous';i.src=src});
const fit=c=>{const r=Math.min(devicePixelRatio||1,1.5),w=c.clientWidth,h=c.clientHeight;c.width=w*r;c.height=h*r;const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);return[g,w,h]};
const color=(p,x,y)=>{const i=((Math.min(p.h-1,y*p.h|0))*p.w+Math.min(p.w-1,x*p.w|0))*4;return`rgb(${p.d[i]},${p.d[i+1]},${p.d[i+2]})`};
const vivid=p=>{let b,m=-1;for(let k=0;k<7;k++){const i=(Math.random()*p.w*p.h|0)*4,a=p.d[i],c=p.d[i+1],e=p.d[i+2],v=Math.max(a,c,e)-Math.min(a,c,e)+Math.max(a,c,e)*.5;if(v>m){m=v;b=`rgb(${a},${c},${e})`}}return b};

// Portada: pinceladas que siguen remolinos y se apartan del cursor.
Arte.hero=async(cv,srcs)=>{
 const pal=(await Promise.all(srcs.map(s=>read(s).catch(()=>null)))).filter(Boolean);if(!pal.length)return;Arte.pal=pal;
 let g,W,H,P=[],E=[],mx=-999,my=-999,on=false,raf=0;const T=26;
 const born=p=>{p.x=rnd(-40,W+40);p.y=rnd(-40,H+40);p.t=0;p.life=rnd(160,420);p.c=vivid(pal[Math.random()*pal.length|0]);p.s=rnd(.7,1.9);p.w=Math.random()<.2?rnd(6,10):rnd(1.6,5);p.h=[];return p};
 const step=p=>{let vx=.35,vy=0;for(const e of E){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)+1,f=Math.exp(-((d/e.r)**2))*2.4;vx+=(-dy/d*e.s-dx/d*.12)*f;vy+=(dx/d*e.s-dy/d*.12)*f}
  vy+=Math.sin(p.x/140+p.y/210)*.5;const n=Math.hypot(vx,vy)||1;p.x+=vx/n*p.s;p.y+=vy/n*p.s;
  const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy);if(d<130){const f=(1-d/130)*5;p.x+=dx/(d+1)*f;p.y+=dy/(d+1)*f}
  p.h.push(p.x,p.y);if(p.h.length>T*2)p.h.splice(0,2);if(++p.t>p.life)born(p)};
 const draw=()=>{g.clearRect(0,0,W,H);g.lineCap=g.lineJoin='round';for(const p of P){if(p.h.length<6)continue;
  const q=Math.hypot((p.x-W/2)/(W*(W<820?.52:.34)),(p.y-H/2)/(H*(W<820?.25:.34))),a=Math.min(1,p.t/40,(p.life-p.t)/40)*(q<1?.07:Math.min(.8,.07+(q-1)*2.2));if(a<.02)continue;
  g.globalAlpha=a;g.strokeStyle=p.c;g.lineWidth=p.w;g.beginPath();g.moveTo(p.h[0],p.h[1]);for(let i=2;i<p.h.length;i+=2)g.lineTo(p.h[i],p.h[i+1]);g.stroke()}g.globalAlpha=1};
 const loop=()=>{raf=0;if(!on||Arte.quiet||document.hidden)return;P.forEach(step);draw();raf=requestAnimationFrame(loop)};
 const wake=Arte.wakeHero=()=>{if(!raf)raf=requestAnimationFrame(loop)};
 const init=()=>{[g,W,H]=fit(cv);if(!W)return;const m=Math.min(W,H);E=[[.1,.3,.5,1],[.9,.24,.45,-1],[.86,.82,.5,1],[.16,.84,.45,-1],[.5,.02,.35,1],[.5,1,.35,-1]].map(([x,y,r,s])=>({x:x*W,y:y*H,r:r*m,s}));
  P=Array.from({length:Math.min(1500,W*H/620|0)},()=>born({}));for(let k=0;k<70;k++)P.forEach(step);draw()};
 new ResizeObserver(()=>{if(cv.clientWidth!==W||cv.clientHeight!==H)init()}).observe(cv);
 new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on)wake()}).observe(cv);document.addEventListener('visibilitychange',wake);
 const box=cv.parentElement;box.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});box.addEventListener('pointerleave',()=>mx=my=-999);
 box.addEventListener('click',e=>{if(!e.target.closest('a'))Arte.splash(e.clientX,e.clientY,pal)})};

// Cuadro que se deshace en puntos de pintura y se arma como la siguiente obra.
Arte.cuadro=(cv,img)=>{let g,W=0,H=0,P=[],cur,t0=0,raf=0,on=false,hov=false,mx=-999,my=-999,n=0;
 const place=()=>{const s=Math.min((W-60)/cur.r,H-50),h=Math.min(440,s),w=h*cur.r,N=W<520?2600:5200,c=Math.sqrt(w*h/N),cols=Math.ceil(w/c),rows=Math.ceil(h/c),L=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)L.push([(x+.5)/cols,(y+.5)/rows]);for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}
  const x0=(W-w)/2,y0=(H-h)/2;while(P.length<L.length)P.push({x:rnd(0,W),y:rnd(0,H),vx:0,vy:0,c:'#ffb35c'});P.length=L.length;
  P.forEach((p,i)=>{const[a,b]=L[i];p.tx=x0+a*w;p.ty=y0+b*h;p.n=color(cur,a,b);p.z=c*1.18;p.at=rnd(0,26)});img.style.width=w+'px';img.style.height=h+'px'};
 const loop=()=>{raf=0;if(!on)return;const k=++t0;let far=0;g.clearRect(0,0,W,H);
  for(const p of P){if(k>p.at){p.c=p.n;const dx=p.tx-p.x,dy=p.ty-p.y;p.vx=(p.vx+dx*.022-dy*.006)*.86;p.vy=(p.vy+dy*.022+dx*.006)*.86;if(Math.abs(dx)+Math.abs(dy)>1.5)far++}
   if(hov){const dx=p.x-mx,dy=p.y-my,d=dx*dx+dy*dy;if(d<6400){const f=(1-d/6400)*2.6/(Math.sqrt(d)+1);p.vx+=dx*f;p.vy+=dy*f}}
   p.x+=p.vx;p.y+=p.vy;g.fillStyle=p.c;g.fillRect(p.x-p.z/2,p.y-p.z/2,p.z,p.z)}
  if(!hov&&k>30&&far<P.length*.01){img.style.opacity=1;setTimeout(()=>{if(img.style.opacity==='1')g.clearRect(0,0,W,H)},500);return}raf=requestAnimationFrame(loop)};
 const go=()=>{t0=0;if(!raf&&on)raf=requestAnimationFrame(loop)};
 const plain=()=>{img.style.opacity=1;if(g)g.clearRect(0,0,W,H)};
 new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on&&cur&&img.style.opacity!=='1')go()},{threshold:.15}).observe(cv);
 new ResizeObserver(()=>{if(cv.clientWidth===W&&cv.clientHeight===H)return;[g,W,H]=fit(cv);if(cur&&W){place();if(!Arte.quiet)go()}}).observe(cv);
 const box=cv.parentElement;box.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||Arte.quiet||!cur)return;const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;if(!hov){hov=true;img.style.opacity=0;go()}});box.addEventListener('pointerleave',()=>{hov=false});
 return async(src,chica=src)=>{const me=++n;let p=null;try{p=await read(chica)}catch{}if(me!==n)return;img.src=src;if(!p){cur=null;img.style.width=img.style.height='';return plain()}
  cur=p;if(!W)[g,W,H]=fit(cv);if(W)place();if(Arte.quiet)return plain();img.style.opacity=0;for(const q of P){q.vx+=rnd(-9,9);q.vy+=rnd(-9,9)}go()}};

// Salpicadura de pintura.
Arte.splash=async(x,y,pal)=>{if(Arte.quiet)return;pal=pal||Arte.pal;if(!pal?.length)return;
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:8';c.setAttribute('aria-hidden','true');document.body.append(c);const[g,W,H]=fit(c);
 const D=Array.from({length:90},()=>{const a=rnd(0,6.28),v=rnd(1,13);return{x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-3,r:rnd(2,11),c:vivid(pal[Math.random()*pal.length|0])}});let t=0;
 (function f(){g.clearRect(0,0,W,H);g.globalAlpha=Math.min(1,(80-t)/30);for(const d of D){d.vx*=.95;d.vy=d.vy*.95+.22;d.x+=d.vx;d.y+=d.vy;const s=Math.hypot(d.vx,d.vy);g.fillStyle=d.c;g.beginPath();g.ellipse(d.x,d.y,d.r*(1+s*.1),d.r/(1+s*.06),Math.atan2(d.vy,d.vx),0,7);g.fill()}if(++t<80)requestAnimationFrame(f);else c.remove()})()};
}

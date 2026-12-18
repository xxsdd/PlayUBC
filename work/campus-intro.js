/* Inline before the scene bundle so a cold start can paint while JS is busy.
   Keep the real canvas untouched: it must still accept WebGL or bitmaprenderer. */
(() => {
  const game = document.querySelector('.world > canvas');
  function startFilm(){
  if(game.hasAttribute('aria-busy'))return;
  const film = document.createElement('canvas');
  film.setAttribute('aria-hidden','true');
  game.after(film);
  game.setAttribute('aria-busy','true');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let worker, url, timer, resize, painter, done = false;
  const progress=({detail})=>{
    if(worker)worker.postMessage({detail});
    else painter?.update(detail);
  };
  game.addEventListener('campus-load',progress);

  // Self-contained for offline Blob workers and the non-worker fallback.
  function scene(surface, reduced) {
    const c = surface.getContext('2d'), tau = Math.PI * 2;
    const cream='#faf6e8', mint='#99dcbe', yellow='#ffca70', dark='#253c3e';
    const line=(color,width,...pts)=>{
      c.beginPath();
      for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    const dot=(x,y,r,color)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    };
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const start=performance.now();
    let value=4,label='{{loading}}';
    function update([percent,stage]){value=percent;label=stage;draw()}
    function draw(){
      const t=reduced?0:(performance.now()-start)/1000;
      const w=surface.width,h=surface.height;
      c.resetTransform();
      c.clearRect(0,0,w,h);
      c.translate(w/2,h/2);
      const scale=Math.min(w/420,h/250,devicePixelRatioSafe);
      c.scale(scale,scale);c.translate(0,-12);
      c.lineJoin=c.lineCap='round';
      // North Shore ridgeline and a warm, slowly pulsing sun.
      c.globalAlpha=.09+.035*Math.sin(t*2);
      dot(68,-43,37,yellow);c.globalAlpha=1;
      dot(68,-43,25,yellow);
      c.beginPath();
      for(let [x,y] of [[-174,33],[-119,-14],[-101,-7],[-64,-49],[-35,-23],[-23,-31],[4,-10],[33,-36],[70,-9],[106,-22],[169,33]]) c.lineTo(x,y);
      c.fillStyle='#637e7c';c.fill();
      line('#c3d6cf',2,-121,-12,-119,-14,-101,-7,-64,-49,-35,-23,-23,-31,4,-10,33,-36,70,-9);
      line('#c3d6cf',1.6,-78,-33,-65,-37,-61,-33,-55,-40);
      for(let s of [-1,1]){
        const x=s*(110-((t*5)%32));
        line('#e4ece3',1.4,x,-57,x+15,-57);
      }
      // Ladner tower, narrow clock faces, colonnade.
      box(-115,7,192,27,'#375757');
      for(let i=-110;i<74;i+=9)box(i,10,4,17,'#87aca0');
      box(-118,4,198,3,mint);
      box(5,-76,19,109,dark);
      for(let i=5;i<25;i+=6)box(i,-76,2,104,cream);
      box(3,-72,24,22,cream);
      dot(15,-61,8,dark);
      line(cream,1.3,11,-64,15,-61,18,-66);
      for(const [x,h] of [[-139,35],[-119,50],[-88,30],[56,35],[101,60],[127,42],[145,28]]){
        line(dark,3,x,33,x,24);
        for(let j=0;j<3;j++){
          const y=29-h+j*h*.19,a=h*(.13+.045*j);
          c.beginPath();c.moveTo(x,y);c.lineTo(x-a,y+h*.54);c.lineTo(x+a,y+h*.54);
          c.fillStyle=dark;c.fill();
          line(mint,1.5,x-a,y+h*.54,x,y);
        }
      }
      box(-157,33,314,9,'#435251');
      line('#93b8aa',1.6,-169,33,169,33);
      const phase=t*5, x=8*Math.sin(t*1.5);
      c.save();c.translate(x,0);
      for(let a of [-21,21]){
        dot(a,18,14,dark);
        for(let j=0;j<4;j++){
          const q=phase+j*tau/4;
          line('#73938c',1,a,18,a+13*Math.cos(q),18+13*Math.sin(q));
        }
        c.beginPath();c.arc(a,18,14,0,tau);c.strokeStyle=cream;c.lineWidth=2;c.stroke();
      }
      line(yellow,3,-21,18,-10,-1,1,18,-21,18);
      line(yellow,3,-10,-1,14,-1,1,18);
      line(cream,2.6,21,18,12,-8,18,-9);
      line(dark,4,-15,-4,-7,-4);
      const bob=Math.cos(phase*2)*.7;
      for(let s of [-1,1]){
        const px=1+s*7*Math.cos(phase),py=18+s*7*Math.sin(phase);
        line(s<0?'#72908a':cream,4,-9,-6,px+4,py*.43,px,py);
        line(dark,3,px-2,py,px+4,py);
      }
      line(dark,14,-9,-9,1,-22+bob);
      line(yellow,10,-9,-9,1,-22+bob);
      line(yellow,4,1,-22+bob,6,-12,15,-8);
      dot(6,-32+bob,6,cream);
      line(yellow,3,0,-34+bob,11,-34+bob);
      c.restore();
      for(let j=0;j<12;j++){
        const d=((j*30-t*70)%360+360)%360-180;
        c.globalAlpha=Math.min(1,(180-Math.abs(d))/38);
        line(mint,2,d-5,43,d+5,43);
      }
      c.globalAlpha=1;
      line(dark,6,-145,70,145,70);
      line(mint,6,-145,70,-145+2.9*value,70);
      dot(-145+2.9*value,70,4,yellow);
      c.font='600 13px "Microsoft YaHei", sans-serif';
      c.fillStyle=cream;c.textAlign='left';c.fillText(label,-147,98);
      c.textAlign='right';c.fillText(value+'%',147,98);
    }
    let devicePixelRatioSafe=1;
    function size([w,h,dpr]){
      surface.width=w;surface.height=h;devicePixelRatioSafe=dpr*1.2;draw();
    }
    return {draw,size,update};
  }

  const dimensions=()=>{
    const d=Math.min(2,devicePixelRatio||1);
    return [Math.round(game.clientWidth*d),Math.round(game.clientHeight*d),d];
  };
  function stop(){
    if(done)return;
    done=true;
    clearInterval(timer);
    worker?.terminate();
    if(url)URL.revokeObjectURL(url);
    window.removeEventListener('resize',resize);
    window.removeEventListener('error',stop);
    game.removeEventListener('campus-load',progress);
    film.remove();
    game.removeAttribute('aria-busy');
  }
  game.addEventListener('campus-painted',()=>{
    progress({detail:[100,'{{ready}}']});
    setTimeout(stop,180);
  },{once:true});
  window.addEventListener('error',stop);
  try{
    if(!still && film.transferControlToOffscreen && window.Worker){
      const source='const scene='+scene.toString()+';let painter;onmessage=({data})=>{if(data.detail)return painter.update(data.detail);if(data.canvas){painter=scene(data.canvas,false);setInterval(painter.draw,33)}painter.size(data.size)}';
      url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onerror=stop;
      const canvas=film.transferControlToOffscreen();
      worker.postMessage({canvas,size:dimensions()},[canvas]);
      resize=()=>worker.postMessage({size:dimensions()});
    }else{
      painter=scene(film,still);

      resize=()=>painter.size(dimensions());
      resize();
      if(!still)timer=setInterval(painter.draw,33);
    }
    window.addEventListener('resize',resize);
  }catch{stop()}
  }
  game.addEventListener('campus-reload',startFilm);
  startFilm();
})();

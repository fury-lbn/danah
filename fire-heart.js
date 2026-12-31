(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const song = byId("love-song");
  function playSong() {
    if (!song.paused && !song.ended) return;
    try {
      const result = song.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch (_) {}
  }
  try { song.volume = .76; } catch (_) {}
  playSong();

  // Most mobile browsers need a trusted tap before audible playback.
  // The song stays playing across scenes and loops, without an in-page pause control.
  document.addEventListener("click", playSong, true);
  document.addEventListener("keydown", e => {
    if (/^\d$/.test(e.key)) playSong();
  }, true);

  const canvas = byId("fireworks");
  const ctx = canvas && canvas.getContext("2d");
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let raf = 0, width = 0, height = 0, lastFrame = 0, lastLaunch = 0, sparkClock = 0, launchIndex = 0;
  let running = false, transitioning = false, particles = [], rockets = [];
  const TAU = Math.PI * 2;
  const palette = ["#ffb357","#ffdc9a","#ff594e","#fd668c","#fff2c2","#ff9851"];
  const random = (a,b) => a + Math.random() * (b-a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function heartPoint(theta) {
    return {
      x: 16 * Math.pow(Math.sin(theta),3) / 16,
      y: -(13*Math.cos(theta)-5*Math.cos(2*theta)-2*Math.cos(3*theta)-Math.cos(4*theta)+2.5)/29
    };
  }
  function fitCanvas() {
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.8);
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function pushParticle(p) {
    if (particles.length >= 480) particles.shift();
    particles.push({...p, age: 0, px:p.x, py:p.y});
  }
  function sparkFromPhoto() {
    const t = random(0,TAU);
    const pt = heartPoint(t);
    // Match the actual photograph's centered cover crop.
    const scale = Math.max(width/1200, height/1800);
    const x = width/2 + 8*scale + pt.x*170*scale;
    const y = height/2 + 22*scale + pt.y*320*scale;
    pushParticle({x, y, vx:random(-35,35)+pt.x*27, vy:random(-72,5), gravity:64,
      drag:.95, life:random(.45,1.08), size:random(.65,1.7), color:pick(["#ffcd62","#fff3c1","#ff881f","#ffdfb5"])});
  }
  function burst(x,y,heart,scale=1) {
    const size = Math.min(width, height) * (heart ? .19 : .15) * scale;
    const count = heart ? 84 : 49;
    const color = heart ? "#ff6385" : pick(palette);
    for (let i=0;i<count;i++) {
      const a = i/count * TAU + random(-.04,.04);
      let vx, vy;
      if (heart) {
        const h = heartPoint(a);
        vx = h.x*size*1.65 + random(-3,3);
        vy = h.y*size*2.6 + random(-3,3);
      } else {
        const speed = random(size*.48,size*1.25);
        vx=Math.cos(a)*speed; vy=Math.sin(a)*speed;
      }
      pushParticle({x, y, vx, vy, gravity:heart?27:42, drag:heart?.965:.94,
        life:random(1.0,1.75), size:random(.9,2.15)*Math.min(scale,1.4),
        color:i%5===0 ? "#fff1bf" : (heart && i%7===0 ? "#ffbd63" : color)});
    }
  }
  function launch(heart) {
    const side = launchIndex++ % 2 ? .72 : .28;
    const tx = Math.max(width*.16,Math.min(width*.84,width*(side+random(-.055,.055))));
    const ty = height*random(.13,.27);
    rockets.push({x:width*(.5+random(-.18,.18)), y:height*.79, tx,ty, time:0, life:random(.7,1.0), heart});
  }
  function drawParticle(p, dt) {
    p.age += dt;
    p.px = p.x; p.py = p.y;
    const damping = Math.pow(p.drag,dt*60);
    p.vx*=damping; p.vy=p.vy*damping+p.gravity*dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.age>=p.life) return false;
    const fade=Math.pow(Math.max(0,1-p.age/p.life),.75);
    const shimmer=.72+.28*Math.sin(p.age*35+p.x);
    ctx.globalAlpha=Math.max(.05,fade*shimmer);
    ctx.strokeStyle=p.color;
    ctx.lineWidth=p.size;
    ctx.beginPath();ctx.moveTo(p.px,p.py);ctx.lineTo(p.x,p.y);ctx.stroke();
    ctx.globalAlpha=fade*.19;
    ctx.fillStyle=p.color;
    ctx.beginPath();ctx.arc(p.x,p.y,p.size*3,0,TAU);ctx.fill();
    ctx.globalAlpha=fade*.96;
    ctx.fillStyle="#fff0d2";
    ctx.beginPath();ctx.arc(p.x,p.y,p.size*.67,0,TAU);ctx.fill();
    return true;
  }
  function frame(time) {
    if (!running || !ctx) return;
    if (!lastFrame) lastFrame = time;
    const dt=Math.min((time-lastFrame)/1000,.035);lastFrame=time;
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation="lighter";
    sparkClock+=dt;
    while(sparkClock>=.024){sparkClock-=.024;sparkFromPhoto();sparkFromPhoto()}
    if(time-lastLaunch>2000){
      launch(launchIndex%3!==1);lastLaunch=time;
    }
    for(let i=rockets.length-1;i>=0;i--){
      const r=rockets[i];r.time+=dt;
      const q=Math.min(1,r.time/r.life);
      const x=r.x+(r.tx-r.x)*q, y=r.y+(r.ty-r.y)*(1-Math.pow(1-q,1.45));
      ctx.globalAlpha=.85;ctx.strokeStyle="#ffdb9b";ctx.lineWidth=1.7;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(r.x-r.tx)*.028,y+15);ctx.stroke();
      pushParticle({x,y,vx:random(-8,8),vy:random(10,35),gravity:30,drag:.9,life:.3,color:"#ffbe63",size:1.35});
      if(q>=1){burst(r.tx,r.ty,r.heart);rockets.splice(i,1)}
    }
    particles=particles.filter(p=>drawParticle(p,dt));
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    raf=requestAnimationFrame(frame);
  }
  function startFireworks() {
    if(!ctx || reduceMotion?.matches || running) return;
    fitCanvas();
    if(!width || !height) return;
    running=true;lastFrame=0;lastLaunch=performance.now()-1800;
    launchIndex=0;particles=[];rockets=[];sparkClock=0;
    burst(width*.50,height*.20,true,.86);
    raf=requestAnimationFrame(frame);
  }
  function stopFireworks() {
    running=false;cancelAnimationFrame(raf);particles=[];rockets=[];
    if(ctx) ctx.clearRect(0,0,width,height);
  }
  document.addEventListener("christmas:fire-stage",startFireworks);
  document.addEventListener("christmas:quiz-stage",stopFireworks);
  window.addEventListener("resize",()=>{if(running)fitCanvas()});

  function openQuiz() {
    if(transitioning) return;
    transitioning=true;
    byId("fire-heart-button").classList.add("bursting");
    if(running){
      burst(width/2,height*.49,true,1.2);
      burst(width*.27,height*.23,false,1);
      burst(width*.73,height*.22,true,.9);
    }
    setTimeout(()=>document.dispatchEvent(new CustomEvent("christmas:open-quiz")),reduceMotion?.matches?60:800);
  }
  byId("fire-heart-button").addEventListener("click",openQuiz);
  byId("fire-heart-cta").addEventListener("click",openQuiz);
})();

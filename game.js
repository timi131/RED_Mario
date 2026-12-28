"use strict";
const canvas = document.getElementById("game");
const display = canvas.getContext("2d");
const buffer = document.createElement("canvas");
buffer.width=320; buffer.height=160;
const ctx=buffer.getContext("2d");
display.imageSmoothingEnabled=false;
ctx.imageSmoothingEnabled=false;
const $ = id => document.getElementById(id);
const W = 960, H = 480, FLOOR = 402;
let viewWidth=W;
const maps = [
  {name:"Город сообщений", sky:["#f9e1e3","#fff4f0","#f1c7cc"], far:"#e7b7bd", hill:"#d897a0", grass:"#f24953", edge:"#c42637", soil:"#f4d5d8", dark:"#8e4755", length:3440,
   ground:[[0,620],[720,1260],[1360,1980],[2090,2650],[2750,3440]],
   platforms:[[265,318,150],[470,266,96],[850,310,145],[1100,255,105],[1450,320,140],[1700,260,130],[2200,304,160],[2470,255,110],[2890,310,150],[3140,260,100]],
   enemies:[[510,402,465,590],[1000,402,920,1200],[1550,402,1450,1900],[2330,402,2180,2600],[2960,402,2850,3200]]},
  {name:"Магистраль данных", sky:["#e9e2f1","#f9edf2","#efccd8"], far:"#cfc0d7", hill:"#b49ebf", grass:"#e83a50", edge:"#ac2542", soil:"#e3d1e0", dark:"#78536b", length:3820,
   ground:[[0,540],[665,1120],[1230,1720],[1840,2350],[2470,3000],[3120,3820]],
   platforms:[[230,305,130],[430,248,90],[780,310,140],[990,245,100],[1310,300,120],[1530,235,110],[1930,300,140],[2190,250,100],[2550,306,140],[2790,244,110],[3220,310,140],[3490,250,130]],
   enemies:[[400,402,350,515],[870,402,740,1090],[1450,402,1290,1690],[2050,402,1890,2300],[2720,402,2520,2960],[3350,402,3200,3650]]},
  {name:"Центр доставки", sky:["#d2d9eb","#eaeaf4","#f5d2d8"], far:"#b9c2d9", hill:"#98a4c5", grass:"#ed3548", edge:"#aa253d", soil:"#d7d4e5", dark:"#655c7b", length:4160,
   ground:[[0,520],[645,1080],[1200,1620],[1750,2220],[2340,2810],[2940,3430],[3550,4160]],
   platforms:[[200,310,130],[395,245,90],[720,300,140],[950,230,90],[1280,305,120],[1480,245,100],[1830,300,130],[2050,240,120],[2400,300,130],[2650,235,100],[3010,300,130],[3250,240,110],[3650,300,150],[3890,240,100]],
   enemies:[[360,402,310,490],[810,402,700,1040],[1380,402,1240,1580],[1950,402,1790,2180],[2510,402,2380,2770],[3110,402,2980,3390],[3740,402,3590,3990]]}
];
maps.push(...createExtraLevels());
let bonusBlocks=[], powerNotice="", powerNoticeUntil=0;
let attemptLives=3, levelStartCoins=0, noticeUntil=0, lastRoutePercent=-1;
let state = "ready", level = 0, coins = 0, lives = 3, map, player, pickups, enemies, particles, camera = 0, clock = 0, soundOn = true, audio, keys = new Set(), jumpBuffer = 0, checkpoint = 0;
function beep(freq=440, duration=.09, type="sine", end=0) {
  if (!soundOn) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
    osc.type=type; osc.frequency.setValueAtTime(freq,t);
    if(end) osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.035,t); gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain); gain.connect(audio.destination); osc.start(t); osc.stop(t+duration);
  } catch (_) {}
}
function loadLevel() {
  map=maps[level]; checkpoint=0; camera=0; keys.clear(); jumpBuffer=0;
  levelStartCoins=coins; attemptLives=lives; noticeUntil=0; lastRoutePercent=-1;
  player={x:85,y:FLOOR-34,w:24,h:34,vx:0,vy:0,ground:true,face:1,coyote:.1,inv:0,grown:false,star:0,magnet:0,speed:0};
  pickups=[];
  map.ground.forEach(([a,b]) => {for(let x=a+100;x<b-35;x+=76) pickups.push({x,y:FLOOR-35,got:false});});
  map.platforms.forEach(([x,y,w])=>{for(let j=25;j<w-12;j+=48) pickups.push({x:x+j,y:y-23,got:false});});
  bonusBlocks=[];
  const powers=["grow","star","magnet","speed","life"];
  map.ground.forEach(([a,b],i)=>{
    const candidates=[a+(b-a)*.82,a+(b-a)*.57,a+(b-a)*.38];
    const x=candidates.find(x=>x>a+100 && x<b-55 && !map.platforms.some(([px,py,w])=>x<px+w+12 && x+27>px-12 && py<350 && py+18>292));
    if(x!==undefined && (i>0 || level%2===0))bonusBlocks.push({x:Math.round(x/3)*3,y:312,type:powers[(level+i)%powers.length],used:false});
  });
  powerNotice="";powerNoticeUntil=0;
  $("powerStatus").textContent="";$("powerStatus").hidden=true;
  enemies=map.enemies.map(([x,y,min,max],i)=>({x,y:y-23,min,max,dir:i%2?1:-1,alive:true}));
  particles=[]; updateHud();
}
function updateRoute(){
  if(!player || !map)return;
  const percent=Math.max(0,Math.min(100,Math.floor((player.x-85)/(map.length-95-85)*100)));
  if(percent===lastRoutePercent)return;
  lastRoutePercent=percent;
  $("routeFill").style.width=percent+"%";
  $("routePercent").textContent=percent+"%";
  $("routeProgress").setAttribute("aria-valuenow",String(percent));
}
function updateHud(){
  updateRoute();
  document.body.classList.toggle("game-active",state==="playing");
  document.body.classList.toggle("game-session",state!=="ready");
  $("coins").textContent=coins; $("level").textContent=(level+1)+" / "+maps.length;
  $("lives").textContent=lives; $("world").textContent=String(level+1).padStart(2,"0")+" · "+maps[level].name;
  $("status").textContent=({ready:"Ожидание запуска",playing:"Игра идёт",paused:"Пауза",lost:"Игра окончена",clear:"Уровень пройден",won:"Приключение завершено"})[state];
  $("pause").textContent=state==="paused"?"▶":"Ⅱ";
  $("pause").setAttribute("aria-label",state==="paused"?"Продолжить":"Пауза");
}
function overlay(mode) {
  const specs={
    ready:["✉","СЕТЬ ГОТОВА","Начнём игру","Помоги SMS-сообщению добраться до узла доставки.","Играть"],
    paused:["Ⅱ","ИГРА НА ПАУЗЕ","Пауза","Сообщение ждёт продолжения.","Продолжить"],
    lost:["♥","ПОПЫТКА ЗАВЕРШЕНА","Игра окончена","Пакетов собрано: "+coins+". Попробуем ещё?","Заново"],
    clear:["⚑","УРОВЕНЬ ПРОЙДЕН","Отличный прыжок!","Следующий сетевой узел уже ждёт.","Дальше"],
    won:["✦","ПРИКЛЮЧЕНИЕ ЗАВЕРШЕНО","Ты победил!","Все узлы пройдены. Пакетов собрано: "+coins+".","Играть снова"]
  };
  $("overlay").hidden=mode==="playing";
  if(mode!=="playing"){
    const [mark,kicker,title,desc,button]=specs[mode];
    $("mark").textContent=mark; $("kicker").textContent=kicker; $("overlayTitle").textContent=title;
    $("overlayText").textContent=desc; $("primary").innerHTML=button+' <span>→</span>';
  }
  const next=nextUnfinished(maps.length);
  $("resumeRun").hidden=!(mode==="ready" && completedCount()>0 && next>=0);
  if(!$("resumeRun").hidden)$("resumeRun").textContent="Продолжить с уровня "+(next+1);
  updateHud();
}
function start() {
  if(state==="lost" || state==="won"){if(state==="won")level=0;coins=0;lives=3;loadLevel();}
  else if(state==="clear"){level++;loadLevel();}
  state="playing"; keys.clear(); jumpBuffer=0; overlay(state); beep(520,.12,"triangle",780);
  if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
function restart(){coins=0;lives=3;loadLevel();state="playing";overlay(state);beep(440,.12,"triangle",660);}
function togglePause(){
  if(state==="playing"){state="paused";keys.clear();clearTouch();overlay(state);}
  else if(state==="paused") start();
}
$("primary").addEventListener("click",start);
$("resumeRun").addEventListener("click",()=>{
  const next=nextUnfinished(maps.length);
  if(next<0)return;
  level=next;coins=0;lives=3;loadLevel();start();
});
$("pause").addEventListener("click",togglePause);
$("sound").addEventListener("click",()=>{
  soundOn=!soundOn; $("sound").querySelector(".sound-label").textContent=soundOn?"Звук вкл.":"Звук выкл.";
  $("sound").setAttribute("aria-label",soundOn?"Выключить звук":"Включить звук"); if(soundOn) beep();
});
const bindings={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",Space:"jump",ArrowUp:"jump",KeyW:"jump"};
function press(key){if(key==="jump"&&!keys.has(key)) jumpBuffer=.13; keys.add(key);}
function release(key){keys.delete(key); if(key==="jump" && player.vy< -220) player.vy=-220;}
document.addEventListener("keydown",e=>{
  if($("levelPicker").open || $("achievementPicker").open)return;
  if(bindings[e.code] && state==="playing"){e.preventDefault();if(!e.repeat) press(bindings[e.code]);}
  else if(e.code==="KeyP"&&!e.repeat){e.preventDefault();togglePause();}
  else if(e.code==="KeyR"&&!e.repeat){e.preventDefault();restart();}
  else if(e.code==="Enter" && state!=="playing" && (document.activeElement===document.body || document.activeElement===canvas)){e.preventDefault();start();}
});
document.addEventListener("keyup",e=>{if(bindings[e.code]) release(bindings[e.code]);});
const touchPointers=new Map();
document.querySelectorAll("[data-key]").forEach(el=>{
  const key=el.dataset.key;
  el.addEventListener("pointerdown",e=>{
    e.preventDefault();
    if(state!=="playing")return;
    el.setPointerCapture(e.pointerId);touchPointers.set(e.pointerId,key);
    el.classList.add("pressed");press(key);
  });
  const end=e=>{
    if(!touchPointers.has(e.pointerId))return;
    touchPointers.delete(e.pointerId);
    if(![...touchPointers.values()].includes(key)){release(key);el.classList.remove("pressed");}
  };
  for(const evt of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(evt,end);
});
function clearTouch(){
  touchPointers.clear();
  document.querySelectorAll("[data-key].pressed").forEach(el=>el.classList.remove("pressed"));
}
window.addEventListener("blur",()=>{keys.clear();clearTouch();if(state==="playing")togglePause();});
document.addEventListener("visibilitychange",()=>{if(document.hidden && state==="playing")togglePause();});
function burst(x,y,color,n=9){
  for(let i=0;i<n;i++) particles.push({x,y,vx:(Math.random()-.5)*230,vy:-Math.random()*230,life:.35+Math.random()*.4,color});
}
const powerNames={grow:"Рост",star:"Неуязвимость",magnet:"Магнит SMS",speed:"Ускорение",life:"Дополнительная жизнь"};
function powerMessage(text){powerNotice=text;powerNoticeUntil=clock+2;}
function shrink(){
  if(!player.grown)return;
  player.y+=player.h-34;player.h=34;player.grown=false;
}
function grantPower(type){
  const p=player;
  if(type==="grow"){
    if(!p.grown){
      const top=p.y-12;
      const blocked=map.platforms.some(([x,y,w])=>p.x<x+w && p.x+p.w>x && top<y+18 && p.y>y);
      if(!blocked){p.y=top;p.h=46;p.grown=true;}
      else {p.inv=Math.max(p.inv,3);powerMessage("Защита");return;}
    }else p.inv=Math.max(p.inv,3);
  }
  if(type==="star")p.star=10;
  if(type==="magnet")p.magnet=15;
  if(type==="speed")p.speed=12;
  if(type==="life"){if(lives<9)lives++;updateHud();}
  powerMessage(powerNames[type]);burst(p.x+12,p.y,"#ffcb52",18);beep(520,.22,"triangle",1050);
}
function hurt(){
  if(player.inv>0 || player.star>0)return;
  if(player.grown){shrink();player.inv=1.7;powerMessage("Рост потерян");beep(280,.18,"triangle",130);return;}
  lives--; beep(240,.25,"triangle",85); updateHud();
  if(lives<=0){state="lost";overlay(state);return;}
  player.x=checkpoint;player.y=FLOOR-34;player.vy=0;player.vx=0;player.inv=1.7;player.ground=true;camera=Math.max(0,checkpoint-220);
}
function step(dt){
  clock+=dt;
  if(state!=="playing")return;
  const p=player, oldX=p.x, oldY=p.y;
  p.inv=Math.max(0,p.inv-dt);
  for(const key of ["star","magnet","speed"])p[key]=Math.max(0,p[key]-dt);
  jumpBuffer=Math.max(0,jumpBuffer-dt);
  p.coyote=p.ground?.1:Math.max(0,p.coyote-dt);
  const dir=(keys.has("right")?1:0)-(keys.has("left")?1:0);
  if(dir){p.face=dir;p.vx=Math.max(-(p.speed>0?340:255),Math.min(p.speed>0?340:255,p.vx+dir*2100*dt));}
  else {p.vx*=Math.pow(.0003,dt);if(Math.abs(p.vx)<3)p.vx=0;}
  if(jumpBuffer>0 && p.coyote>0){countAchievement("jumps");p.vy=-610;p.ground=false;p.coyote=0;jumpBuffer=0;beep(340,.15,"square",620);}
  p.x=Math.max(0,Math.min(map.length-24,p.x+p.vx*dt));
  const solids=map.ground.map(([a,b])=>({x:a,y:FLOOR,w:b-a,h:120})).concat(map.platforms.map(([x,y,w])=>({x,y,w,h:18})));
  for(const s of solids){
    if(p.x<s.x+s.w && p.x+p.w>s.x && p.y<s.y+s.h && p.y+p.h>s.y){
      if(oldX+p.w<=s.x) p.x=s.x-p.w;
      else if(oldX>=s.x+s.w) p.x=s.x+s.w;
    }
  }
  p.vy=Math.min(850,p.vy+1550*dt);p.y+=p.vy*dt;p.ground=false;
  for(const s of solids){
    if(p.x<s.x+s.w && p.x+p.w>s.x && p.y<s.y+s.h && p.y+p.h>s.y){
      if(oldY+p.h<=s.y+1 && p.vy>=0){p.y=s.y-p.h;p.vy=0;p.ground=true;}
      else if(oldY>=s.y+s.h-1 && p.vy<0){p.y=s.y+s.h;p.vy=0;}
    }
  }
  for(const b of bonusBlocks){
    if(!b.used && p.vy<0 && oldY>=b.y+24-1 && p.y<=b.y+24 && p.x<b.x+27 && p.x+p.w>b.x){
      b.used=true;p.y=b.y+24;p.vy=0;grantPower(b.type);
    }
  }
  for(const c of pickups){
    if(!c.got && p.magnet>0){
      const dx=p.x+p.w/2-c.x,dy=p.y+p.h/2-c.y,dist=Math.hypot(dx,dy);
      if(dist<125 && dist>1){c.x+=dx/dist*210*dt;c.y+=dy/dist*210*dt;}
    }
    if(!c.got && Math.abs(p.x+p.w/2-c.x)<22 && Math.abs(p.y+p.h/2-c.y)<26){
      c.got=true;coins++;countAchievement("packets");burst(c.x,c.y,"#ff5361",6);beep(760,.1,"sine",1100);updateHud();
    }
  }
  for(const e of enemies){
    if(!e.alive)continue;
    e.x+=e.dir*58*dt;
    if(e.x<=e.min){e.x=e.min;e.dir=1;} if(e.x>=e.max){e.x=e.max;e.dir=-1;}
    if(p.x<e.x+25 && p.x+p.w>e.x && p.y<e.y+23 && p.y+p.h>e.y){
      if(p.star>0){e.alive=false;countAchievement("stomps");burst(e.x+12,e.y,"#ffcb52");beep(440,.1,"triangle",700);}
      else if(p.vy>0 && oldY+p.h<=e.y+10){e.alive=false;countAchievement("stomps");p.vy=-390;p.ground=false;burst(e.x+12,e.y,"#ff7980");beep(280,.12,"square",150);}
      else hurt();
    }
  }
  if(p.y>H+50){p.star=0;p.inv=0;if(p.grown)shrink();hurt();}
  const active=[p.grown?"Рост":"",p.star>0?"Звезда "+Math.ceil(p.star)+"с":"",p.magnet>0?"Магнит "+Math.ceil(p.magnet)+"с":"",p.speed>0?"Скорость "+Math.ceil(p.speed)+"с":""].filter(Boolean).join(" · ");
  if($("powerStatus").textContent!==active){$("powerStatus").textContent=active;$("powerStatus").hidden=!active;}
  for(const [a,b] of map.ground){
    if(p.ground && p.x>a+70 && p.x<b-30 && a+35>checkpoint){
      checkpoint=a+35;
      if(a>0){countAchievement("nodes");noticeUntil=clock+1.6;burst(a+18,FLOOR-45,"#64c9a1",12);beep(540,.15,"triangle",810);}
    }
  }
  updateRoute();
  if(p.x>map.length-95 && p.ground){
    recordLevel(level,coins-levelStartCoins);
    countAchievement("levels");
    if(lives===attemptLives)countAchievement("clean");
    checkAchievements();
    state=level===maps.length-1?"won":"clear";beep(520,.3,"triangle",1040);overlay(state);
  }
  camera+=(Math.max(0,Math.min(map.length-viewWidth,p.x-viewWidth*.323))-camera)*Math.min(1,dt*7);
  particles.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=550*dt;q.life-=dt;});
  particles=particles.filter(q=>q.life>0);
}
function rect(x,y,w,h,color){
  ctx.fillStyle=color; ctx.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,Math.max(3,Math.round(w/3)*3),Math.max(3,Math.round(h/3)*3));
}
function poly(points,color){
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach(([x,y],i)=>{const a=Math.round(x/3)*3,b=Math.round(y/3)*3;i?ctx.lineTo(a,b):ctx.moveTo(a,b);});
  ctx.closePath();ctx.fill();
}
function noise(n){const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);}
const operators=[
  {name:"МТС",color:"#e52c3b",light:"#ff7880"},
  {name:"МегаФон",color:"#20a968",light:"#74d79c"},
  {name:"Билайн",color:"#e8b820",light:"#ffe479"},
  {name:"T2",color:"#292c36",light:"#797d8d"}
];
function cityLayer(rate,base,color,seed,spacing){
  const offset=camera*rate, first=Math.floor(offset/spacing)-1;
  for(let i=first;i<first+14;i++){
    const x=i*spacing-offset, w=spacing*(.62+noise(i+seed)*.3);
    const h=38+noise(i*7+seed)*105, y=base-h;
    rect(x,y,w,h+30,color);
    rect(x+6,y-6,w-12,6,color);
    for(let j=9;j<w-6;j+=15)for(let k=12;k<h-8;k+=18)
      if(noise(i*37+j*3+k*7)>.38)rect(x+j,y+k,6,6,"#fff0ee");
    if(i%3===0){
      rect(x+w*.45,y-24,3,24,color);
      rect(x+w*.45-6,y-21,15,3,color);
      rect(x+w*.45-9,y-15,21,3,color);
    }
  }
}
function radio(x,y,color,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  rect(-3,-66,6,66,color);rect(-15,-8,30,6,color);
  rect(-12,-50,24,3,color);rect(-9,-35,18,3,color);
  poly([[-12,-7],[-3,-48],[0,-48],[-8,-7]],color);
  poly([[9,-7],[0,-48],[3,-48],[13,-7]],color);
  rect(-6,-72,12,9,"#e63240");
  // Stepped radio waves.
  for(let r=15;r<=30;r+=15){
    rect(-r,-70,3,12,color);rect(r-3,-70,3,12,color);
    rect(-r+3,-76,6,3,color);rect(r-9,-76,6,3,color);
    rect(-r+3,-55,6,3,color);rect(r-9,-55,6,3,color);
  }
  ctx.restore();
}
function background(){
  const g=ctx.createLinearGradient(0,0,0,480);
  g.addColorStop(0,map.sky[0]);g.addColorStop(.62,map.sky[1]);g.addColorStop(1,map.sky[2]);
  ctx.fillStyle=g;ctx.fillRect(0,0,960,480);
  // The network grid and its dotted connections sit behind the city.
  for(let x=-(camera*.08%48);x<960;x+=48)rect(x,0,3,480,"#ffffff35");
  for(let y=24;y<390;y+=48)rect(0,y,960,3,"#ffffff35");
  for(let i=0;i<9;i++){
    const x=((i*153-camera*.14)%1377+1377)%1377-75;
    const y=45+noise(i+55)*105;
    for(let j=0;j<75;j+=9)rect(x+j,y,3,3,"#e8a6ad");
    rect(x-3,y-3,9,9,"#db6773");rect(x+72,y-3,9,9,"#db6773");
  }
  cityLayer(.17,315,map.far,18,105);
  cityLayer(.30,367,map.hill,57,125);
  for(let i=Math.floor(camera*.38/230)-1;i<Math.floor(camera*.38/230)+6;i++){
    const x=i*230-camera*.38;
    radio(x,365,"#a96877",.75+noise(i+4)*.35);
  }
}
function terrain(x,y,w,h,platform=false){
  rect(x,y,w,h,map.dark);
  rect(x+3,y+12,w-6,h-12,map.soil);
  rect(x,y,w,9,map.grass);rect(x,y+9,w,6,map.edge);
  // Server panels with indicator lights and circuit traces.
  for(let j=9;j<w-15;j+=36){
    rect(x+j,y+22,24,platform?3:3,"#ffffff90");
    if(!platform){
      rect(x+j,y+30,21,3,map.dark);
      rect(x+j,y+39,15,3,map.dark);
      rect(x+j+18,y+39,6,6,j%72<36?"#e63240":"#ffffff");
      rect(x+j,y+60,24,3,"#ffffff90");
      rect(x+j+6,y+63,3,15,"#ffffff90");
    }
  }
  if(platform)rect(x+6,y+h-3,w-12,3,map.dark);
}
function envelope(x,y,size=1){
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);
  rect(-9,-6,18,12,"#b92535");rect(-9,-6,18,9,"#ff4554");
  poly([[-6,-4],[0,0],[6,-4],[6,-1],[0,3],[-6,-1]],"#fff3ee");
  ctx.restore();
}
function drawBot(e){
  const x=e.x,y=e.y,op=operators[enemies.indexOf(e)%operators.length];
  rect(x+3,y+18,6,6,"#3d3d4c");rect(x+16,y+18,6,6,"#3d3d4c");
  rect(x,y+5,24,15,"#383b48");rect(x+3,y+3,18,15,op.color);
  rect(x+6,y+4,12,3,op.light);
  rect(x+6,y+9,12,6,"#fff5f0");rect(x+9,y+10,3,3,"#292c36");rect(x+15,y+10,3,3,"#292c36");
  rect(x+11,y-3,3,6,"#383b48");rect(x+9,y-6,6,3,op.color);
}
function drawWorld(){
  ctx.save();ctx.translate(-Math.round(camera/3)*3,0);
  const visible=(x,w=0)=>x+w>camera-60 && x<camera+W+60;
  for(const [a,b] of map.ground){
    if(!visible(a,b-a))continue;
    terrain(a,FLOOR,b-a,100);
    if(a>0)drawCheckpoint(a+12,a+35<=checkpoint);
    for(let x=a+24;x<b-15;x+=72){
      rect(x,FLOOR-6,6,6,"#f46a70");rect(x+9,FLOOR-3,12,3,"#e93644");
    }
  }
  for(const [x,y,w] of map.platforms) if(visible(x,w)){
    terrain(x,y,w,21,true);rect(x+9,y+21,w-18,6,map.dark);
  }
  for(const b of bonusBlocks)if(visible(b.x,27)){
    if(b.used){rect(b.x,b.y,27,24,"#8e6570");rect(b.x+3,b.y+3,21,3,"#d7acb2");}
    else{
      // A faint glimmer hints at the hidden block.
      if(Math.sin(clock*3+b.x)>.15){rect(b.x+12,b.y+9,3,9,"#ef9c71");rect(b.x+9,b.y+12,9,3,"#ef9c71");}
    }
  }
  for(const c of pickups)if(!c.got && visible(c.x,12)){
    const bob=Math.round(Math.sin(clock*4+c.x*.04))*3;
    envelope(c.x,c.y+bob);
  }
  for(const e of enemies)if(e.alive && visible(e.x,25))drawBot(e);
  const fx=map.length-58;
  if(visible(fx,35)){
    rect(fx,FLOOR-93,6,93,"#563e50");rect(fx-3,FLOOR-99,12,9,"#e63240");
    rect(fx+6,FLOOR-87,33,24,"#e63240");envelope(fx+22,FLOOR-75,.8);
    rect(fx-6,FLOOR-6,18,6,"#563e50");
  }
  drawPlayer();
  for(const q of particles)rect(q.x,q.y,3,3,q.color);
  ctx.restore();
}
function drawCheckpoint(x,active){
  const color=active?"#23966e":"#a75c69";
  rect(x,FLOOR-51,3,51,"#563e50");
  rect(x-3,FLOOR-54,9,6,color);
  rect(x+3,FLOOR-48,21,12,color);
  rect(x+6,FLOOR-45,9,3,"#fff4ef");
  rect(x-3,FLOOR-3,9,3,"#563e50");
}
function drawPlayer(){
  const p=player;
  if(p.inv>0 && Math.floor(clock*12)%2===0)return;
  const preview=state==="ready";
  const x=preview?(viewWidth<800?viewWidth-75:789):Math.round(p.x/3)*3, y=preview?FLOOR-(viewWidth<800?51:85):Math.round(p.y/3)*3;
  ctx.save();ctx.translate(x+(p.face<0?24:0),y);ctx.scale(p.face,1);
  if(preview)ctx.scale(viewWidth<800?1.5:2.5,viewWidth<800?1.5:2.5);
  else if(p.grown){ctx.translate(0,-12);ctx.scale(1,46/34);}
  if(p.star>0 && Math.floor(clock*9)%2===0){rect(-3,-3,30,39,"#ffdb61");}
  // A little running SMS bubble.
  rect(0,3,24,21,"#b92336");rect(3,0,18,3,"#b92336");
  rect(3,3,18,15,"#fff7f3");rect(3,18,9,3,"#fff7f3");
  poly([[6,21],[6,27],[15,21]],"#b92336");
  rect(6,6,12,3,"#f9a7a8");
  rect(9,10,3,6,"#292c36");rect(18,10,3,6,"#292c36");
  rect(-3,13,3,6,"#e63240");rect(24,13,3,6,"#e63240");
  rect(5,25,6,6,"#b92336");rect(16,25,6,6,"#b92336");
  const run=p.ground&&Math.abs(p.vx)>30?Math.floor(clock*12)%2:0;
  rect(run?1:3,30,9,3,"#e63240");rect(run?15:17,30,9,3,"#e63240");
  ctx.restore();
}
function label(x,y,text,color){
  const d=display;
  d.font="700 12px Arial, sans-serif";
  const width=Math.ceil(d.measureText(text).width)+16;
  d.fillStyle="#fff9f6";d.beginPath();d.roundRect(x-width/2,y-15,width,20,6);d.fill();
  d.fillStyle=color;d.textAlign="center";d.textBaseline="middle";d.fillText(text,x,y-5);
}
function drawLabels(){
  if(state==="playing" && clock<powerNoticeUntil){
    const d=display;d.save();d.fillStyle="#9b4a16";d.beginPath();d.roundRect(viewWidth/2-100,76,200,28,8);d.fill();
    d.fillStyle="#fff";d.font="700 13px Arial, sans-serif";d.textAlign="center";d.textBaseline="middle";
    d.fillText("★ "+powerNotice,viewWidth/2,90);d.restore();
  }
  if(state==="playing" && clock<noticeUntil){
    const d=display;
    d.save();d.fillStyle="#237b5e";d.beginPath();d.roundRect(viewWidth/2-89,44,178,28,8);d.fill();
    d.fillStyle="#fff";d.font="700 13px Arial, sans-serif";d.textAlign="center";d.textBaseline="middle";
    d.fillText("✓  Точка сохранена",viewWidth/2,58);d.restore();
  }
  const offset=Math.round(camera/3)*3;
  for(let i=0;i<enemies.length;i++){
    const e=enemies[i],x=e.x+12-offset;
    if(e.alive && x>30 && x<viewWidth-30)label(x,e.y-12,operators[i%operators.length].name,"#42414a");
  }
  if(state==="ready" && viewWidth>=800){
    const d=display;
    d.save();
    d.strokeStyle="#d74855";d.lineWidth=2;d.setLineDash([5,6]);
    d.beginPath();d.moveTo(816,202);d.lineTo(816,299);d.stroke();d.setLineDash([]);
    d.shadowColor="#a42b3d30";d.shadowBlur=12;d.shadowOffsetY=5;
    d.fillStyle="#fff9f6";d.beginPath();d.roundRect(665,124,220,78,14);d.fill();
    d.shadowColor="transparent";
    d.fillStyle="#e63240";d.beginPath();d.roundRect(679,138,39,39,9);d.fill();
    d.strokeStyle="#fff";d.lineWidth=2;d.lineJoin="round";
    d.strokeRect(687,149,23,16);d.beginPath();d.moveTo(687,149);d.lineTo(698.5,158);d.lineTo(710,149);d.stroke();
    d.textAlign="left";d.textBaseline="middle";d.fillStyle="#292c36";
    d.font="700 17px Arial, sans-serif";d.fillText("SMS в пути",729,149);
    d.fillStyle="#68707c";d.font="13px Arial, sans-serif";d.fillText("Сеть подключена",729,170);
    d.fillStyle="#20a968";d.beginPath();d.arc(696,188,3,0,Math.PI*2);d.fill();
    d.restore();
  }
}
function render(){
  ctx.setTransform(1/3,0,0,1/3,0,0);
  background();drawWorld();
  display.clearRect(0,0,viewWidth,H);display.drawImage(buffer,0,0,viewWidth/3,buffer.height,0,0,viewWidth,H);drawLabels();
}
function resizeGame(){
  const next=window.matchMedia("(max-width: 700px) and (orientation: portrait)").matches?480:W;
  if(next!==viewWidth){
    viewWidth=next;canvas.width=viewWidth;canvas.height=H;
    display.imageSmoothingEnabled=false;
    if(player && map) camera=Math.max(0,Math.min(map.length-viewWidth,player.x-viewWidth*.323));
  }
}
window.addEventListener("resize",resizeGame);
resizeGame();
loadLevel();overlay("ready");
let last=performance.now(),acc=0;
function frame(now){
  acc+=Math.min(.05,(now-last)/1000);last=now;
  while(acc>=1/120){step(1/120);acc-=1/120;}
  render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

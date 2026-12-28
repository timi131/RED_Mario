"use strict";
const achievementList=[
  {id:"first",name:"На связи",hint:"Собери первый SMS-пакет.",test:s=>s.packets>=1},
  {id:"flood",name:"Завал эсэмэсками",hint:"Собери 100 SMS-пакетов.",test:s=>s.packets>=100},
  {id:"storm",name:"SMS-шторм",hint:"Собери 500 SMS-пакетов.",test:s=>s.packets>=500},
  {id:"jump",name:"Прыжок в сеть",hint:"Прыгни 50 раз.",test:s=>s.jumps>=50},
  {id:"bounce",name:"Сигнал отскочил",hint:"Отскочи от сетевого бота.",test:s=>s.stomps>=1},
  {id:"node",name:"Надёжный узел",hint:"Активируй 10 контрольных точек.",test:s=>s.nodes>=10},
  {id:"delivery",name:"Доставлено",hint:"Пройди любой уровень.",test:s=>s.levels>=1},
  {id:"perfect",name:"Чистая линия",hint:"Пройди уровень без потери жизни.",test:s=>s.clean>=1},
  {id:"network",name:"Вся сеть на связи",hint:"Пройди все 30 уровней.",test:s=>Object.keys(progress.best).length===30}
];
const achievementKey="sms-runner-achievements-v1";
const statNames=["packets","jumps","stomps","nodes","levels","clean"];
function readAchievements(){
  const result={unlocked:[],stats:{}};
  try{
    const saved=JSON.parse(localStorage.getItem(achievementKey)||"{}");
    result.unlocked=Array.isArray(saved.unlocked)?saved.unlocked.filter(id=>achievementList.some(a=>a.id===id)):[];
    for(const key of statNames)result.stats[key]=Math.max(0,Math.floor(Number(saved.stats?.[key])||0));
  }catch(_){}
  return result;
}
let achievements=readAchievements(), toastTimer, toastQueue=[], toastShowing=false;
function showAchievement(){
  if(toastShowing || !toastQueue.length)return;
  const a=toastQueue.shift(),el=$("achievementToast");
  el.textContent="🏆 Достижение · "+a.name;el.hidden=false;toastShowing=true;
  toastTimer=setTimeout(()=>{el.hidden=true;toastShowing=false;showAchievement();},2600);
}
function checkAchievements(){
  let changed=false;
  for(const a of achievementList){
    if(!achievements.unlocked.includes(a.id) && a.test(achievements.stats)){
      achievements.unlocked.push(a.id);toastQueue.push(a);changed=true;
    }
  }
  if(changed){try{localStorage.setItem(achievementKey,JSON.stringify(achievements));}catch(_){} showAchievement();}
}
function countAchievement(key){
  achievements.stats[key]=(achievements.stats[key]||0)+1;
  checkAchievements();
  try{localStorage.setItem(achievementKey,JSON.stringify(achievements));}catch(_){}
}
function openAchievements(){
  const wasPlaying=state==="playing";
  if(wasPlaying)togglePause();
  const list=$("achievementList");list.replaceChildren();
  const summary=document.createElement("p");summary.className="progress-summary";
  summary.textContent="Открыто "+achievements.unlocked.length+" / "+achievementList.length;list.append(summary);
  for(const a of achievementList){
    const open=achievements.unlocked.includes(a.id),row=document.createElement("div");
    row.className="achievement-row"+(open?" unlocked":"");
    const title=document.createElement("b"),hint=document.createElement("span");
    title.textContent=open?"🏆 "+a.name:"🔒 Секретное достижение";
    hint.textContent=open?a.hint:"Условие скрыто";
    row.append(title,hint);list.append(row);
  }
  $("achievementPicker").onclose=()=>{if(wasPlaying && state==="paused")start();};
  $("achievementPicker").showModal();
}
$("chooseAchievements").addEventListener("click",openAchievements);
$("closeAchievements").addEventListener("click",()=>$("achievementPicker").close());

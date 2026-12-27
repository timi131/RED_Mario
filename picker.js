// Level selection is available from any game state.
function fillLevelPicker() {
  const list=$("levelList");
  list.replaceChildren();
  const summary=document.createElement("p");
  summary.className="progress-summary";
  summary.textContent="Пройдено уровней: "+completedCount()+" / "+maps.length;
  list.append(summary);
  districts.forEach((district,chapter)=>{
    const section=document.createElement("section");
    section.className="chapter";
    const heading=document.createElement("h3");
    heading.textContent=String(chapter+1).padStart(2,"0")+" · "+district.name;
    section.append(heading);
    const grid=document.createElement("div");
    grid.className="level-grid";
    for(let i=chapter*5;i<Math.min((chapter+1)*5,maps.length);i++){
      const m=maps[i], button=document.createElement("button");
      button.type="button";button.className="level-tile"+(i===level?" current":"");
      const best=progress.best[i];
      button.setAttribute("aria-label","Уровень "+(i+1)+", "+m.name+(i===level?", текущий":""));
      if(i===level)button.setAttribute("aria-current","true");
      const sx=x=>Math.round(5+x/m.length*170);
      const sw=w=>Math.max(2,Math.round(w/m.length*170));
      const ground=m.ground.map(([a,b])=>'<rect x="'+sx(a)+'" y="40" width="'+sw(b-a)+'" height="8" rx="2" fill="#e63240"/>').join("");
      const platforms=m.platforms.map(([x,y,w])=>'<rect x="'+sx(x)+'" y="'+Math.round(40-(402-y)*.16)+'" width="'+sw(w)+'" height="3" rx="1" fill="#b95563"/>').join("");
      button.innerHTML='<svg viewBox="0 0 180 54" aria-hidden="true"><rect width="180" height="54" rx="6" fill="#fbe9eb"/>'+platforms+ground+'<circle cx="8" cy="35" r="3" fill="#e63240"/></svg><span class="tile-number">'+String(i+1).padStart(2,"0")+'</span><span class="tile-name"></span>';
      button.querySelector(".tile-name").textContent=m.name;
      if(best!==undefined){
        const badge=document.createElement("span");
        badge.className="tile-best";badge.textContent="✓ "+best+" пак.";
        button.append(badge);
        button.setAttribute("aria-label","Уровень "+(i+1)+", "+m.name+", пройден, рекорд "+best+" пакетов");
      }
      button.addEventListener("click",()=>selectLevel(i));
      grid.append(button);
    }
    section.append(grid);list.append(section);
  });
}
let resumeAfterPicker=false;
function openPicker(){
  resumeAfterPicker=state==="playing";
  if(resumeAfterPicker)togglePause();
  fillLevelPicker();
  $("levelPicker").showModal();
  const current=$("levelList").querySelector(".current");
  if(current){current.focus({preventScroll:true});current.scrollIntoView({block:"nearest"});}
}
function selectLevel(i){
  resumeAfterPicker=false;
  level=i;coins=0;lives=3;loadLevel();state="playing";overlay(state);
  $("levelPicker").close();
  beep(520,.12,"triangle",780);
}
$("chooseLevel").addEventListener("click",openPicker);
$("closePicker").addEventListener("click",()=>$("levelPicker").close());
$("levelPicker").addEventListener("close",()=>{
  if(resumeAfterPicker && state==="paused")start();
  resumeAfterPicker=false;
  $("chooseLevel").focus();
});

"use strict";
const SAVE_KEY="sms-runner-progress-v1";
function readProgress(){
  try{
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||"{}");
    const best={};
    for(const [key,value] of Object.entries(saved.best||{})){
      const i=Number(key);
      if(Number.isInteger(i) && i>=0 && i<30 && Number.isInteger(value) && value>=0 && value<10000)best[i]=value;
    }
    return {best};
  }catch(_){return {best:{}};}
}
let progress=readProgress();
function recordLevel(index,packets){
  progress.best[index]=Math.max(progress.best[index]??0,packets);
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(progress));}catch(_){}
}
function completedCount(){return Object.keys(progress.best).length;}
function nextUnfinished(total){
  for(let i=0;i<total;i++)if(progress.best[i]===undefined)return i;
  return -1;
}

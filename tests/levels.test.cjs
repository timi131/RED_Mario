const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const path=require("node:path"),root=path.resolve(__dirname,"..");
const noop=()=>{};
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),measureText:t=>({width:t.length*7})},{
  get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)
});
const els={};
const make=()=>({getContext:()=>ctx,addEventListener:noop,querySelector:()=>({textContent:""}),setAttribute:noop,blur:noop,style:{},dataset:{}});
const document={getElementById:id=>els[id] ||= make(),querySelectorAll:()=>[],addEventListener:noop,activeElement:null,createElement:make,body:{classList:{toggle:noop}}};
const storage={};
const localStorage={getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v;}};
const sandbox={document,localStorage,setTimeout:noop,window:{addEventListener:noop,matchMedia:()=>({matches:false})},performance:{now:()=>0},requestAnimationFrame:noop,HTMLElement:class{},console,Math};
vm.createContext(sandbox);
const run=s=>vm.runInContext(s,sandbox);
for(const f of ["levels.js","progress.js","game.js","achievements.js","picker.js"])run(fs.readFileSync(path.join(root,f),"utf8"));
assert.equal(run("maps.length"),30);
assert.equal(run("new Set(maps.map(m=>m.name)).size"),30);
const issues=run(`maps.flatMap((m,i)=>{
 const bad=[];
 for(let j=1;j<m.ground.length;j++){const gap=m.ground[j][0]-m.ground[j-1][1];if(gap>155||gap<0)bad.push("gap "+gap);}
 for(const [x,y,w] of m.platforms)if(x<0||x+w>m.length||y>=402)bad.push("platform");
 for(const [x,y,min,max] of m.enemies)if(min>x||x>max||!m.ground.some(([a,b])=>min>=a&&max+25<=b))bad.push("enemy");
 return bad.map(s=>[i+1,s]);
})`);
assert.equal(issues.length,0,JSON.stringify(issues));
const results=run(`Array.from({length:30},(_,i)=>{
 level=i;coins=0;lives=99;loadLevel();state="playing";enemies=[];bonusBlocks=[];press("right");
 let held=0,ticks=0;
 for(;ticks<12000 && state==="playing";ticks++){
  const island=map.ground.find(([a,b])=>player.x>=a-24 && player.x<b);
  if(held>0 && --held===0)release("jump");
  if(island && player.ground && player.x+player.w>island[1]-42 && island[1]<map.length && !keys.has("jump")){
   press("jump");held=35;
  }
  step(1/120);
 }
 return {level:i+1,state,lost:99-lives,ticks};
})`);
const failed=results.filter(r=>!["clear","won"].includes(r.state)||r.lost>0);
assert.equal(failed.length,0,JSON.stringify(failed));
console.log("30 levels passed geometry and automated traversal (without enemies).");
run('window.innerWidth=390;window.innerHeight=844;resizeGame();render();');
assert.equal(run('viewWidth'),222);
run('window.innerWidth=1920;window.innerHeight=1080;resizeGame();render();');
assert.equal(run('viewWidth'),852);
console.log("Portrait and landscape viewport rendering passed.");

assert.equal(run("completedCount()"),30);
assert.equal(run("nextUnfinished(30)"),-1);
run("delete progress.best[0];recordLevel(0,17);recordLevel(0,3);");
assert.equal(run("readProgress().best[0]"),17);
console.log("Completion and best-score persistence passed.");

run('level=0;coins=0;lives=3;loadLevel();state="playing";grantPower("grow");');
assert.equal(run('player.h'),46);
run('hurt()');assert.equal(run('player.h'),34);assert.equal(run('lives'),3);
run('grantPower("star");player.inv=0;hurt()');assert.equal(run('lives'),3);
run('grantPower("life")');assert.equal(run('lives'),4);
run('grantPower("magnet");grantPower("speed")');assert.ok(run('player.magnet>0 && player.speed>0'));
console.log("Bonus effects passed.");

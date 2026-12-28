// Exercise the same script order as the HTML, including the bundled offline build.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),noop=()=>{};
function testPage(file){
  const html=fs.readFileSync(path.join(root,file),"utf8"), ids=new Map(), listeners={};
  const context2d=new Proxy({createLinearGradient:()=>({addColorStop:noop}),measureText:t=>({width:t.length*7})},{
    get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)
  });
  class Element{
    constructor(){this.style={};this.dataset={};this.children=[];this.events={};this.classList={add:noop,remove:noop,toggle:noop,contains:()=>false};this.hidden=false;}
    addEventListener(type,fn){(this.events[type]??=[]).push(fn);}
    dispatch(type,event={}){for(const fn of this.events[type]||[])fn(event);}
    setAttribute(k,v){this[k]=v;}
    querySelector(){return this.child??=new Element();}
    getContext(){return context2d;}
    append(el){this.children.push(el);}
    replaceChildren(){this.children=[];}
    showModal(){this.open=true;}
    close(){this.open=false;this.dispatch("close");}
    focus(){} blur(){} scrollIntoView(){} setPointerCapture(){}
  }
  for(const match of html.matchAll(/\bid="([^"]+)"/g))ids.set(match[1],new Element());
  const body=new Element();
  const document={body,activeElement:body,hidden:false,getElementById:id=>{
    if(!ids.has(id))throw Error("Missing element "+id);return ids.get(id);
  },createElement:()=>new Element(),querySelector:()=>new Element(),querySelectorAll:()=>[],
  addEventListener:(type,fn)=>{(listeners[type]??=[]).push(fn);}};
  const storage={};let frame;
  const sandbox={document,setTimeout:noop,HTMLElement:Element,window:{addEventListener:noop,matchMedia:()=>({matches:false})},
    localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},
    performance:{now:()=>0},requestAnimationFrame:fn=>{frame=fn;},console,Math};
  sandbox.window.window=sandbox.window;
  // Browser error listener is installed on window before the game scripts.
  vm.createContext(sandbox);
  for(const match of html.matchAll(/<script(?:\s+src="([^"]+)")?\s*>([\s\S]*?)<\/script>/g)){
    const source=match[1]?fs.readFileSync(path.join(root,match[1]),"utf8"):match[2];
    vm.runInContext(source,sandbox,{filename:match[1]||file});
  }
  const run=s=>vm.runInContext(s,sandbox);
  assert.equal(run("state"),"ready");
  frame(16);
  ids.get("primary").dispatch("click");
  assert.equal(run("state"),"playing");
  for(const fn of listeners.keydown||[])fn({code:"ArrowRight",preventDefault:noop});
  frame(32);frame(48);
  assert.ok(run("player.x")>85);
  ids.get("chooseLevel").dispatch("click");
  assert.equal(run("state"),"paused");
  assert.equal(ids.get("levelPicker").open,true);
  run("selectLevel(29)");
  assert.equal(run("level"),29);
  assert.equal(run("state"),"playing");
  frame(64);
}
testPage("index.html");
testPage("play-offline.html");
console.log("HTML and offline bundle smoke tests passed.");

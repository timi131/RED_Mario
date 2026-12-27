"use strict";
const shell=document.querySelector(".shell");
const fullscreenButton=$("fullscreen");
let nativeFullscreen=false;
function fullscreenState(enabled){
  document.body.classList.toggle("immersive",enabled);
  fullscreenButton.setAttribute("aria-label",enabled?"Выйти из полноэкранного режима":"На весь экран");
  fullscreenButton.title=enabled?"Выйти из полноэкранного режима":"На весь экран";
  fullscreenButton.textContent=enabled?"⊡":"⛶";
}
fullscreenButton.addEventListener("click",async()=>{
  if(document.body.classList.contains("immersive")){
    if(document.fullscreenElement && document.exitFullscreen){
      try{await document.exitFullscreen();}catch(_){}
    }
    nativeFullscreen=false;fullscreenState(false);
    return;
  }
  fullscreenState(true);
  if(shell.requestFullscreen){
    try{await shell.requestFullscreen();nativeFullscreen=true;}catch(_){/* CSS full-screen fallback */}
  }
});
document.addEventListener("fullscreenchange",()=>{
  if(!document.fullscreenElement && nativeFullscreen){
    nativeFullscreen=false;fullscreenState(false);
  }
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape" && !$("levelPicker").open && document.body.classList.contains("immersive") && !document.fullscreenElement){
    nativeFullscreen=false;fullscreenState(false);
  }
});

(function(){
 let gesture=null,dragging=false,ghost=null,hint=null,finishPending=false,suppressUntil=0,api,ctx;
 async function start(e){dragging=true;clearTimeout(window.auraBuddyHoverTimer);gesture.node.setPointerCapture?.(gesture.id);ghost=document.createElement('div');ghost.className='buddy-ghost';ghost.innerHTML=gesture.node.outerHTML;ghost.querySelector('[data-robo]')?.removeAttribute('data-robo');hint=document.createElement('div');hint.className='buddy-hint';hint.textContent='Drop onto a window to ask Aura about it · Esc cancels';document.body.append(ghost,hint);document.body.classList.add('buddy-dragging');const area=await api.buddyStart({x:e.screenX,y:e.screenY,localX:e.clientX,localY:e.clientY});if(ghost){ghost.style.left=(area.start.x-area.x)+'px';ghost.style.top=(area.start.y-area.y)+'px';}}
 async function finish(e,cancel=false){if(finishPending)return;finishPending=true;suppressUntil=Date.now()+600;const was=dragging;gesture=null;try{if(was){const result=await api.buddyEnd({x:e?.screenX,y:e?.screenY,localX:e?.clientX,localY:e?.clientY,cancel});if(result?.image)ctx.accept(result);}}catch(error){ctx.toast(error.message.replace(/^Error invoking remote method '[^']+': Error: /,''));}finally{dragging=false;finishPending=false;ghost?.remove();hint?.remove();ghost=hint=null;document.body.classList.remove('buddy-dragging');}}
 function initialize(options){ctx=options;api=options.api;
  document.addEventListener('pointerdown',e=>{if(options.settingsMode||e.button!==0)return;const node=e.target.closest('[data-robo]')||e.target.closest('.hub-bot,#brand')?.querySelector('[data-robo]');if(!node)return;gesture={id:e.pointerId,node,x:e.screenX,y:e.screenY,cx:e.clientX,cy:e.clientY};},true);
  document.addEventListener('pointermove',e=>{if(!gesture||finishPending)return;if(!dragging&&Math.hypot(e.clientX-gesture.cx,e.clientY-gesture.cy)>9){start(e).catch(error=>{ctx.toast(error.message);finish(e,true);});}if(dragging&&ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';}},true);
  document.addEventListener('pointerup',e=>{if(!gesture)return;if(dragging){e.preventDefault();finish(e);}else gesture=null;},true);
  document.addEventListener('pointercancel',e=>{if(dragging)finish(e,true);else gesture=null;},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dragging){e.preventDefault();e.stopImmediatePropagation();finish(null,true);}},true);
  document.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
 }
 window.AuraBuddy={initialize,active:()=>dragging,suppressClick:()=>Date.now()<suppressUntil};
})();

export function createBin(ui){
  const can=document.querySelector('#missionCan img'),trash=document.getElementById('missionTrash'),mouth=document.getElementById('missionMouth');
  const order=[...ui.art.missionItems];
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  let drops=0,drag=null,waiting=false;
  function show(){
    can.src=ui.art.missionCans[drops===0?0:drops<3?1:drops<5?2:3];trash.style.left='';trash.style.top='';trash.hidden=drops>=5;
    if(drops<5)trash.src=order[drops];
  }
  function down(event){
    if(drag||waiting||event.button!==0)return;
    const rect=trash.getBoundingClientRect();drag={id:event.pointerId,x:event.clientX-rect.left-rect.width/2,y:event.clientY-rect.top-rect.height/2};event.preventDefault();trash.setPointerCapture(event.pointerId);
  }
  function move(event){if(drag?.id!==event.pointerId)return;event.preventDefault();trash.style.left=event.clientX-drag.x+'px';trash.style.top=event.clientY-drag.y+'px';}
  function up(event){
    if(drag?.id!==event.pointerId)return;
    const rect=mouth.getBoundingClientRect(),x=event.clientX-drag.x,y=event.clientY-drag.y;
    drag=null;
    if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom){waiting=true;trash.style.left=x+'px';trash.style.top=y+'px';ui.submit();}else show();
  }
  function cancel(event){if(drag?.id===event.pointerId){drag=null;show();}}
  trash.addEventListener('pointerdown',down);trash.addEventListener('pointermove',move);trash.addEventListener('pointerup',up);trash.addEventListener('pointercancel',cancel);show();
  return {
    accept(count){
      ui.sound('trash');
      const anim=trash.animate([{transform:'scale(1)',opacity:1},{transform:'scale(0)',opacity:0}],{duration:140,easing:'ease-in'});
      anim.onfinish=()=>{drops=count;waiting=drops===5;show();};
    },
    close(){
      trash.removeEventListener('pointerdown',down);trash.removeEventListener('pointermove',move);trash.removeEventListener('pointerup',up);trash.removeEventListener('pointercancel',cancel);
      if(drag&&trash.hasPointerCapture(drag.id))trash.releasePointerCapture(drag.id);
      trash.getAnimations().forEach(anim=>anim.cancel());
    }
  };
}

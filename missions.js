import {missionArt,arrowSrc} from './mission-art.js';
import {createBin} from './missions/bin.js';
import {createPaint} from './missions/paint.js';
import {createWire} from './missions/wire.js';
import {createFountain} from './missions/fountain.js';
import {createMop} from './missions/mop.js';
export function createMissions(env){
  const data=missionData,assets=env.assets,done=new Set(),filled=new Set(),removed=new Set(),gallery=[],rings=new Map();
  const hud=document.getElementById('missionHud'),fill=document.getElementById('missionFill'),list=document.getElementById('missionList');
  const binOverlay=document.getElementById('missionOverlay'),overlay=document.getElementById('paintingOverlay'),canvas=document.getElementById('paintingCanvas'),paint=canvas.getContext('2d');
  const images={},sounds={wire:new Audio('/wire-connect.mp3'),water:new Audio('/small-water-drop.mp3'),trash:document.getElementById('trashSound'),success:document.getElementById('successSound')};
  for(const [key,path] of Object.entries({board:'/mission-board.png',canvas:'/mission-canvas.png',wire:'/mission-wiring.png',fountain:'/mission-fountain-effects.png'})){images[key]=new Image();images[key].src=path;}
  assets.filledBin=new Image();assets.filledBin.src=missionArt.filledBin;
  document.querySelector('#missionMeter img').src=missionArt.missionMeter;fill.src=missionArt.missionFill;
  const arrow=new Image();arrow.src=arrowSrc;
  const views={bin:createBin,draw:createPaint,swap:createPaint,wire:createWire,fountain:createFountain,mop:createMop};
  let tasks=[],current=null,view=null,pending=false,sending=false,count=0,frame=0,last=0,timer=null,scale=1,left=0,top=0,pointer=null;
  function sound(key){env.sound(sounds[key]);}
  function target(){
    const state=env.state();
    if(!state.usable)return null;
    let best=null,range=state.range;
    for(const site of state.practice?data.testSites:data.sites){
      if(!state.practice){
        if(!tasks.includes(site.id)||done.has(site.id))continue;
        if(site.type==='swap'&&gallery.length<3||site.type==='draw'&&gallery.length>=3)continue;
      }
      const dist=Math.hypot(state.player.x-site.x,state.player.y-site.y);
      if(dist<=range&&(state.practice||state.ghost||!env.wallBetween(state.player.x,state.player.y,site.x,site.y))){best=site;range=dist;}
    }
    return best;
  }
  function update(value=0){
    fill.style.clipPath='inset(0 '+(100-value*100)+'% 0 0)';
    const rows=[],ids=type=>tasks.filter(id=>data.list[id].type===type);
    const bins=ids('bin'),pictures=ids('swap'),wires=ids('wire'),paintDone=pictures.filter(id=>done.has(id)).length;
    if(bins.length)rows.push({text:data.types.bin.name,count:bins.filter(id=>done.has(id)).length,total:bins.length,done:bins.every(id=>done.has(id))});
    if(tasks.includes(data.ids.draw)){
      const drawn=done.has(data.ids.draw),swap=drawn&&pictures.length>0;
      rows.push({text:swap?data.types.swap.name:data.types.draw.name,count:swap?paintDone:gallery.length,total:swap?pictures.length:3,done:drawn&&paintDone===pictures.length});
    }
    for(const type of ['fountain','wire','mop']){
      const items=ids(type);
      if(items.length)rows.push({text:data.types[type].name,count:items.filter(id=>done.has(id)).length,total:items.length,done:items.every(id=>done.has(id))});
    }
    list.innerHTML=rows.map(row=>'<span style="color:'+(row.done?'#ffe24a':'#fff')+'">'+row.text+' ('+(row.done?'완료':row.count+'/'+row.total)+')</span>').join('<br>');
  }
  function surface(){paint.setTransform(1,0,0,1,0,0);paint.clearRect(0,0,canvas.width,canvas.height);paint.setTransform(scale,0,0,scale,left,top);paint.imageSmoothingEnabled=false;return paint;}
  function point(event){const r=canvas.getBoundingClientRect();return {x:((event.clientX-r.left)*canvas.width/r.width-left)/scale,y:((event.clientY-r.top)*canvas.height/r.height-top)/scale};}
  function capture(event){event.preventDefault();pointer=event.pointerId;canvas.setPointerCapture(pointer);}
  function title(text,y,size=24){paint.fillStyle='#fff';paint.font='bold '+size+'px system-ui';paint.textAlign='center';paint.fillText(text,450,y);}
  function fit(){canvas.width=window.innerWidth;canvas.height=window.innerHeight;scale=Math.min(canvas.width/900,canvas.height/600);left=(canvas.width-900*scale)/2;top=(canvas.height-600*scale)/2;}
  function tick(now){
    const active=view,dt=Math.min(.033,(now-last)/1000||.016);last=now;
    active?.tick?.(dt,now);
    if(view!==active||!view||overlay.hidden)return;
    view.draw(now);frame=requestAnimationFrame(tick);
  }
  function close(send=true){
    if(send&&(current||pending)&&!env.state().practice)env.send({type:'missionClose'});
    clearTimeout(timer);timer=null;cancelAnimationFrame(frame);frame=0;
    if(pointer!==null&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
    pointer=null;
    view?.close?.();view=null;current=null;pending=false;sending=false;count=0;
    binOverlay.hidden=true;overlay.hidden=true;
  }
  function reset(ids=[]){close(false);tasks=[...ids];done.clear();filled.clear();removed.clear();gallery.length=0;update();}
  function start(id){
    if(!pending)return;
    pending=false;
    if(id===null)return;
    current=data.list[id];count=0;sending=false;
    const state=env.state();
    if(state.practice){
      done.delete(id);
      if(current.type==='bin')filled.delete(id);
      if(current.type==='swap')removed.delete(id-data.ids.swap);
      if(current.type==='draw'){
        for(const item of data.list)if(item.type==='draw'||item.type==='swap')done.delete(item.id);
        removed.clear();
      }
      if(current.type==='swap'&&!gallery[id-data.ids.swap]){
        for(let i=gallery.length;i<3;i++){const art=document.createElement('canvas');art.width=397;art.height=255;const p=art.getContext('2d');p.fillStyle='#fff';p.fillRect(0,0,397,255);gallery.push(art);}
      }
    }
    env.stop();
    view=views[current.type]({id,type:current.type,index:id-data.ids.swap,assets,images,art:missionArt,gallery,done,removed,surface,point,capture,title,sound,submit,update});
    if(current.type==='bin')binOverlay.hidden=false;
    else{overlay.hidden=false;fit();last=performance.now();frame=requestAnimationFrame(tick);}
  }
  function open(id){
    if(current||pending)return;
    env.stop();pending=true;
    if(env.state().practice)start(id);
    else if(!env.send({type:'missionOpen',id}))pending=false;
  }
  function drop(message){
    if(current?.id!==message.id)return;
    sending=false;
    if(message.count===null){close(false);return;}
    count=message.count;view?.accept?.(count);
    if(count===current.steps)timer=setTimeout(()=>close(false),350);
  }
  function progress(message){
    const item=data.list[message.id];
    if(item.type==='bin')filled.add(item.id);
    if(message.player===env.state().id){
      sound('success');done.add(item.id);
      if(item.type==='swap')removed.add(item.id-data.ids.swap);
    }
    update(message.value);
  }
  function submit(){
    if(!current||sending)return;
    sending=true;
    const state=env.state();
    if(!state.practice){if(!env.send({type:'missionDrop',id:current.id}))sending=false;return;}
    const id=current.id,steps=current.steps;
    drop({id,count:count+1});
    if(count===steps){progress({id,player:state.id,value:0});if(!state.ghost&&data.shock(id,Math.random()))env.electro();}
  }
  function outline(ctx,obj){
    if(target()?.obj!==obj)return;
    const name=obj.frames?.length>1?obj.frames[Math.floor(performance.now()*(obj.fps||4)/1000)%obj.frames.length]:obj.image,img=assets[name];
    if(!img?.complete||!img.naturalWidth)return;
    const crop=obj.sw&&name===obj.image,w=crop?obj.sw:img.naturalWidth,h=crop?obj.sh:img.naturalHeight,key=[name,crop?obj.sx:0,crop?obj.sy:0,w,h].join(':');
    if(!rings.has(key)){
      const mask=document.createElement('canvas');mask.width=w;mask.height=h;const c=mask.getContext('2d');
      if(crop)c.drawImage(img,obj.sx,obj.sy,w,h,0,0,w,h);else c.drawImage(img,0,0);
      c.globalCompositeOperation='source-in';c.fillStyle='#ffdf35';c.fillRect(0,0,w,h);
      const ring=document.createElement('canvas');ring.width=w+4;ring.height=h+4;const border=ring.getContext('2d');
      for(const x of [0,2,4])for(const y of [0,2,4])if(x!==2||y!==2)border.drawImage(mask,x,y);
      rings.set(key,ring);
    }
    const px=2*obj.w/w,py=2*obj.h/h;
    ctx.drawImage(rings.get(key),obj.x-obj.w/2-px,obj.y-obj.h-py,obj.w+2*px,obj.h+2*py);
  }
  function painted(ctx,obj,dark){
    if(obj.painting===undefined||!done.has(data.ids.swap+obj.painting)&&!removed.has(obj.painting))return false;
    const fake=gallery[obj.painting];
    if(done.has(data.ids.swap+obj.painting)&&fake){const scale=Math.min(obj.w/fake.width,obj.h/fake.height),w=fake.width*scale,h=fake.height*scale;ctx.drawImage(fake,obj.x-w/2,obj.y-obj.h/2-h/2,w,h);}
    else{ctx.save();ctx.fillStyle=dark?'rgba(0,0,0,.35)':'rgba(25,19,14,.42)';ctx.fillRect(obj.x-obj.w/2,obj.y-obj.h,obj.w,obj.h);ctx.restore();}
    return true;
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])canvas.addEventListener(type,event=>{
    const method={pointerdown:'down',pointermove:'move',pointerup:'up',pointercancel:'cancel'}[type];view?.[method]?.(event);
    if((type==='pointerup'||type==='pointercancel')&&pointer===event.pointerId)pointer=null;
  });
  window.addEventListener('resize',()=>{if(!overlay.hidden)fit();});
  document.getElementById('closeMission').addEventListener('click',()=>close());document.getElementById('closePainting').addEventListener('click',()=>close());
  return {hud,arrow,done,filled,gallery,removed,target,open,start,drop,progress,close,reset,update,outline,painted,get busy(){return pending||current!==null;},get tasks(){return tasks;},get sites(){return env.state().practice?data.testSites:data.sites;}};
}

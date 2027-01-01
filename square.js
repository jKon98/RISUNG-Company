export const palette=['#fffefa','#ff8c20','#803da4','#3a8626','#5275df','#c71e26','#ffe453','#99f64c','#34d4c6','#ff96b6','#915b36','#f02aca','#ff500f','#93dfff','#a7a5b5','#be487a'];

const bones=[
  ['body',44,67,'M29 29H58L62 44 63 76 47 85 23 76 28 42Z'],
  ['legL',36,72,'M21 70H46V84L17 115H9Z'],
  ['legR',54,72,'M45 70H63L86 115H73L45 84Z'],
  ['armL',31,35,'M0 23H32V41L0 54Z'],
  ['armR',56,35,'M55 28H89V49L55 43Z'],
  ['head',43,31,'M20 0H70V29L56 34H32L20 30Z']
].map(([key,x,y,path])=>({key,x,y,shape:new Path2D(path)}));

function avatar(ctx,sheet,skin,x,y,h,pose={}){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(h/107,h/107);
  ctx.rotate(pose.tilt||0);
  ctx.translate(-45,-111);
  for(const bone of bones){
    ctx.save();
    ctx.translate(bone.x,bone.y);
    ctx.rotate(pose[bone.key]||0);
    ctx.translate(-bone.x,-bone.y);
    ctx.clip(bone.shape);
    ctx.drawImage(skin,0,0);
    if(bone.key==='head'){
      ctx.drawImage(sheet,91,9,20,9,34,10,22,9);
      ctx.drawImage(sheet,97,19,15,8,39,20,13,7);
    }
    ctx.restore();
  }
  ctx.restore();
}

const clamp=t=>Math.min(1,Math.max(0,t));
function ease(t){
  t=clamp(t);
  return t*t*(3-2*t);
}

export function createSquare(canvas,badge,send,ready){
  const ctx=canvas.getContext('2d');
  const skins=[],homes=new Map();
  const houses=new Image(),sheet=new Image(),actions=new Image(),icons=new Image();
  let state,me,seats=[],menu,hit,w,h,size,font,dpr,dirty=true,loaded=false;
  houses.src='/houses.webp';sheet.src='/villager.webp';actions.src='/action.webp';
  icons.src='/roles.webp';
  Promise.all([houses.decode(),sheet.decode(),actions.decode(),icons.decode()]).then(()=>{
    for(const color of palette){
      const skin=document.createElement('canvas');
      skin.width=90;skin.height=116;
      const brush=skin.getContext('2d');
      brush.drawImage(sheet,0,0);
      const pixels=brush.getImageData(0,0,90,116);
      const rgb=[1,3,5].map(n=>parseInt(color.slice(n,n+2),16));
      for(let i=0;i<pixels.data.length;i+=4){
        const shade=pixels.data[i]/255;
        for(let j=0;j<3;j++)pixels.data[i+j]=rgb[j]*shade;
      }
      brush.putImageData(pixels,0,0);
      skins.push(skin);
    }
    loaded=true;
    if(state)drawRoles();
    dirty=true;
    ready();
  });

  function drawRoles(){
    const {roles,role}=state;
    const mine=roles.indexOf(role);
    badge.width=roles.length*66-4;
    badge.height=59;
    const bar=badge.getContext('2d');
    for(let i=0;i<roles.length;i++)bar.drawImage(icons,10,5,62,59,i*66,0,62,59);
    const pixels=bar.getImageData(0,0,badge.width,badge.height);
    const data=pixels.data;
    const white=[255,255,255],green=[24,184,56],red=[238,44,54],own=[83,214,83];
    const dots={citizen:green,doctor:green,impostor:red};
    for(let i=0;i<data.length;i+=4){
      const slot=Math.floor(i/4%badge.width/66);
      const dot=data[i]>224;
      const tint=slot===mine?own:dot?dots[roles[slot]]||white:white;
      const shade=dot?1:Math.min(data[i]/196,1);
      for(let j=0;j<3;j++)data[i+j]=tint[j]*shade;
    }
    bar.putImageData(pixels,0,0);
    roles.forEach((job,i)=>{
      const x=i*66;
      if(job==='doctor')bar.drawImage(icons,96,15,41,40,x+13,9,37,36);
      else if(job==='impostor')bar.drawImage(icons,96,76,33,35,x+14,8,35,37);
      else if(job==='citizen')avatar(bar,sheet,skins[0],x+32,48,40);
      else bar.drawImage(icons,154,13,28,44,x+20,9,24,37);
    });
  }

  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    ctx.scale(dpr,dpr);
    const n=state.players.length;
    const k=clamp((n-7)/9);
    size=Math.min(h*(.212-.075*k),w*(.18-.062*k));
    font=Math.max(10,Math.min(h*.023,w*.016)*(1-.2*k));
    const rx=Math.min(w*.374,h*.7),ry=h*.405-size*.52;
    seats=state.players.map((p,i)=>{
      const angle=-Math.PI/2+(i+(n>=6&&n%2===0?.5:0))*Math.PI*2/n;
      const a=angle+.113*k*Math.sin(2*angle);
      const u=Math.cos(a),v=Math.sin(a);
      const b=angle+.195*k*Math.sin(2*angle);
      return {p,x:w*.5+rx*u,y:h*.54+ry*v,cx:w*(.5+(.125+.034*k)*Math.cos(b)),cy:h*(.54+(.103+.055*k)*Math.sin(b))+size*.19};
    });
    dirty=true;
  }

  function home(p,light,outline,door){
    const key=[light,outline,door,p.dead].join('/');
    if(homes.has(key))return homes.get(key);
    const tile=document.createElement('canvas');
    tile.width=352;tile.height=330;
    const c=tile.getContext('2d');
    c.translate(10,-6);
    if(p.dead)c.filter='grayscale(1) brightness(.6)';
    c.drawImage(houses,light?0:316,0,310,330,0,0,310,330);
    const frame=[[730,177,64,109,210,189],[835,179,35,108,239,189],[912,182,74,109,265,168]][door];
    c.drawImage(houses,...frame,frame[2],frame[3]);
    if(outline){
      c.resetTransform();
      c.globalCompositeOperation='source-in';
      c.fillStyle=outline;
      c.fillRect(0,0,352,330);
      const edge=document.createElement('canvas');
      edge.width=352;edge.height=330;
      const b=edge.getContext('2d');
      for(let i=0;i<24;i++)b.drawImage(tile,Math.cos(i*Math.PI/12)*10,Math.sin(i*Math.PI/12)*10);
      b.drawImage(home(p,light,null,door),0,0);
      homes.set(key,edge);
      return edge;
    }
    homes.set(key,tile);
    return tile;
  }

  function target(p){
    if(me.dead||p.dead)return false;
    return state.phase==='vote'||(state.phase==='night'&&p!==me&&state.role!=='citizen');
  }

  function pick(event){
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    if(state?.vote)return;
    if(hit&&Math.abs(x-hit.x)<hit.w/2&&Math.abs(y-hit.y)<hit.h/2)return hit;
    return seats.find(s=>target(s.p)&&Math.abs(x-s.x)<size*.51&&Math.abs(y-s.y)<size*.51);
  }
  canvas.onpointermove=event=>canvas.style.cursor=pick(event)?'pointer':'default';
  canvas.onclick=event=>{
    const item=pick(event);
    if(hit&&item===hit){
      send({type:state.phase==='vote'?'vote':'action',id:menu});
      menu=null;
    }else menu=item&&item.p.id!==menu?item.p.id:null;
    hit=null;
    dirty=true;
  };

  function label(text,x,y,max,color='#fff'){
    ctx.font='bold '+font+'px system-ui,"Noto Sans CJK KR",sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineJoin='round';
    ctx.lineWidth=Math.max(2.5,font*.21);
    ctx.strokeStyle='#332539';
    ctx.strokeText(text,x,y,max);
    ctx.fillStyle=color;
    ctx.fillText(text,x,y,max);
  }
  function ability(x,y,r){
    ctx.save();
    ctx.filter='brightness(1.31)';
    ctx.drawImage(actions,24,9,62,59,x-r/2,y-r/2,r,r);
    ctx.filter='none';
    const doctor=state.role==='doctor';
    const a=doctor?[110,19,41,40]:[110,80,33,35];
    ctx.drawImage(actions,...a,x-r*.323,y-r*.38,r*.646,r*.646);
    ctx.restore();
  }
  function panel(s,night){
    const x=s.x,y=s.y+size*.1;
    const r=Math.max(34,Math.min(size*.44,h*.082));
    const width=night?r:Math.max(r*2.3,size*.9);
    hit={x,y,w:width,h:r};
    ctx.fillStyle='#09070bc7';
    ctx.beginPath();ctx.roundRect(x-width*.59,y-r*.68,width*1.18,r*1.36,r*.23);ctx.fill();
    if(night)ability(x,y,r);
    else{
      label(s.p.nickname,x,s.y-size*.54,width);
      ctx.fillStyle='#fffdf6';
      ctx.beginPath();ctx.roundRect(x-width/2,y-r/2,width,r,r*.15);ctx.fill();
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold '+r*.38+'px system-ui,"Noto Sans CJK KR",sans-serif';
      ctx.fillStyle='#302434';
      ctx.fillText('투표하기',x,y,width*.91);
    }
  }
  function draw(elapsed){
    if(!loaded||!state)return;
    if(w!==canvas.clientWidth||h!==canvas.clientHeight)layout();
    const {phase,span,action,votes,result}=state;
    const going=phase==='in',leaving=phase==='out',night=phase==='night';
    const moving=going||leaving;
    const eject=phase==='verdict'&&result.id;
    if(!dirty&&!moving&&!eject)return;
    dirty=false;
    const t=clamp(elapsed/span),walk=going?1-t:leaving?t:night?0:1;
    const step=ease((walk-.17)/.75);
    const door=!moving||walk<.065||walk>.96?0:walk<.14||walk>.89?1:2;
    const lit=night||going&&t>.5||leaving&&state.day>1&&t<.5;
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,w,h);
    const actors=[];
    let selection;
    hit=null;
    for(const s of seats){
      const {p,x,y}=s;
      const chosen=night?action===p.id:state.vote===p.id;
      const edge=target(p)?(chosen?'#ff3e47':'#4bff4e'):null;
      ctx.fillStyle='#261f313d';
      ctx.beginPath();ctx.ellipse(x,y+size*.345,size*.435,size*.12,0,0,Math.PI*2);ctx.fill();
      ctx.drawImage(home(p,lit&&!p.dead,edge,p.dead?0:door),x-size/2,y-size/2,size*352/330,size);
      if(p.dead)continue;
      if(phase==='vote'||phase==='verdict'){
        ctx.save();
        ctx.translate(x-size*.165,y-size*.235);
        ctx.transform(1,.37,-.5,.88,0,0);
        ctx.font='900 '+size*.24+'px system-ui,"Noto Sans CJK KR",sans-serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#fff';ctx.fillText(votes[p.id]||0,0,0,size*.316);
        ctx.restore();
      }
      if(night){
        label(p.nickname,x,y-size*.52,size*1.25);
        if(chosen)ability(x,y-size*.215,Math.max(25,size*.365));
      }else if(step>0){
        const jump=eject===p.id?clamp((t-.19)/.66):0;
        const dx=x+size*.25,dy=y+size*.377;
        const around=dy>s.cy+size*.5;
        const bend=around?Math.sin(Math.PI*step)*size*.63:0;
        const a=dx+(s.cx-dx)*step+bend,b=dy+(s.cy-dy)*step;
        const height=Math.min(size*.52,h*(.093-.041*clamp((seats.length-8)/8)))*ease(step*6);
        actors.push({p,x:a,y:b,height,jump});
      }
      if(menu===p.id&&target(p))selection=s;
    }
    actors.sort((a,b)=>a.y-b.y);
    for(const a of actors){
      const {x,y,height,jump,p}=a;
      ctx.fillStyle='#3b2c4059';
      ctx.beginPath();ctx.ellipse(x,y,height*.36*(1-jump),height*.087,0,0,Math.PI*2);ctx.fill();
      const py=y-h*1.27*jump*jump;
      avatar(ctx,sheet,skins[p.color],x,py,height,{tilt:jump*6.28});
      if(step>.77){
        const width=Math.min(size,w*(seats.length>=10?.57:.85)/seats.length);
        label(p.nickname,x,py-height-font*.68,width);
      }
    }
    if(selection)panel(selection,night);
  }
  return {
    portrait(tile,color){
      if(loaded)avatar(tile.getContext('2d'),sheet,skins[color],44,82,77);
    },
    update(msg,changed){
      if(changed||msg.vote||state?.action!==msg.action){menu=null;hit=null;}
      const first=!state||msg.day===1&&changed&&msg.phase==='out';
      state=msg;
      if(first&&loaded)drawRoles();
      me=msg.players.find(p=>p.id===msg.id);
      if(first||seats.length!==msg.players.length)layout();
      else seats.forEach((s,i)=>s.p=msg.players[i]);
      dirty=true;
    },
    clear(){state=me=menu=hit=null;seats=[];},
    draw
  };
}

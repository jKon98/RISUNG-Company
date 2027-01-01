export const palette=['#fffefa','#ff8c20','#803da4','#3a8626','#5275df','#c71e26','#ffe453','#99f64c','#34d4c6','#ff96b6','#915b36','#f02aca','#ff500f','#93dfff','#a7a5b5','#be487a'];

function limb(ctx,x,y,mx,my,tx,ty,width){
  const a=Math.atan2(ty-y,tx-x);
  const dx=width*Math.sin(a),dy=-width*Math.cos(a);
  ctx.beginPath();
  ctx.moveTo(x+dx,y+dy);
  ctx.arcTo(mx+dx*.62,my+dy*.62,tx,ty,4);
  ctx.lineTo(tx,ty);
  ctx.arcTo(mx-dx*.62,my-dy*.62,x-dx,y-dy,4);
  ctx.lineTo(x-dx,y-dy);
  ctx.arc(x,y,width,a+Math.PI/2,a+Math.PI*1.5);
  ctx.stroke();
  ctx.fill();
}

function avatar(ctx,skin,x,y,h,pose){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale((pose?.facing??1)*h/107,h/107);
  ctx.translate(-45,-111);
  if(!pose){
    ctx.drawImage(skin.body,0,0);
    ctx.restore();
    return;
  }
  const {phase=0,reach=0,weight=0,jump=0,time}=pose;
  const swing=Math.cos(phase*Math.PI);
  const lift=Math.sin(phase*Math.PI);
  const fly=Math.sin(jump*Math.PI);
  const rest=(1-weight)*(1-fly);
  const breath=time*1.73;
  const sway=rest*(Math.sin(time*1.09)*3.2+Math.sin(time*.63)*1.1);
  const waist=45+sway;
  const hip=72+weight*(3-4*lift*lift)+rest*.8*Math.cos(time*2.18);
  const neck=45+weight*4+sway*.73+rest*Math.sin(breath-.4)*.7;
  const top=hip-43-rest*1.65*Math.sin(breath);
  ctx.translate(45,hip);
  ctx.rotate(jump*Math.PI*2*pose.facing);
  ctx.translate(-45,-hip);
  ctx.lineJoin='round';
  ctx.lineWidth=4.5;
  ctx.strokeStyle='#070707';
  ctx.fillStyle=skin.color;
  for(const side of [-1,1]){
    const beat=(phase+(side+1)/2)%2;
    const air=Math.max(0,side*lift);
    const stride=(beat<1?1-2*beat:-side*swing)*reach;
    const foot=45+side*(30-26*weight)+stride*weight;
    const floor=109-weight*air*11-fly*(7-side*5);
    const root=waist+side*(9-4*weight);
    const vx=foot-root,vy=floor-hip;
    const knee=Math.sqrt(Math.max(0,21*21/(vx*vx+vy*vy)-.25))*weight*.63;
    limb(ctx,root,hip,root+vx*.5+vy*knee,hip+vy*.5-vx*knee,foot,floor,10);
  }
  function arm(side){
    const wave=rest*.076*Math.sin(breath-.55+side*.22);
    const angle=side*(.03*weight+.69*rest+2.17*fly+wave+swing*weight*.96)-sway*.019;
    const elbow=angle+weight*(.39+side*.24*lift)-side*rest*(.23+.08*Math.cos(breath-.8));
    const sx=neck+side*13*(1-weight)-weight*2,sy=top+8+side*(swing*weight+sway*.24);
    const mx=sx+14*Math.sin(angle),my=sy+14*Math.cos(angle);
    limb(ctx,sx,sy,mx,my,mx+14*Math.sin(elbow),my+14*Math.cos(elbow),6);
  }
  arm(-1);
  ctx.beginPath();
  ctx.moveTo(waist-19+4*weight,hip);
  ctx.quadraticCurveTo(neck-16,top+9,neck-13,top-2);
  ctx.lineTo(neck+13,top-2);
  ctx.quadraticCurveTo(neck+16,top+9,waist+19-4*weight,hip);
  ctx.stroke();
  ctx.lineTo(waist,hip+6);
  ctx.fill();
  arm(1);
  ctx.fillRect(neck-13,top-4,26,12);
  ctx.translate(neck,top+rest*.6*Math.sin(breath+.45));
  ctx.rotate(weight*(.045*swing-.055)+rest*.038*Math.sin(time*1.09-.5));
  ctx.drawImage(skin.body,24,3,43,26,-21,-25,43,26);
  const blink=time%4.37;
  if(rest&&blink<.19){
    const open=9-8*rest*Math.sin(blink*Math.PI/.19)**2;
    ctx.fillRect(-11,-18,22,9);
    ctx.drawImage(skin.body,34,10,22,9,-11,-13.5-open/2,22,open);
  }
  ctx.restore();
}

const clamp=t=>Math.min(1,Math.max(0,t));
function routes(seats,size,height,trips=[]){
  const nodes=[];
  const boxes=seats.map(s=>{
    const l=s.x-size*.45-height*.4,r=s.x+size*.56+height*.4;
    const t=s.y-size*.44,b=s.y+size*.45+height;
    const x=s.x+size*.26;
    const exit={x,y:b},end={x:s.cx,y:s.cy};
    nodes.push({x:l,y:t},{x:r,y:t},{x:l,y:b},{x:r,y:b},exit,end);
    const door={x,y:s.y+size*.082+height,d:0};
    return {l,r,t,b,s,exit,end,door};
  });
  for(const trip of trips){
    if(!trip.from)nodes.push(trip.center);
  }
  for(const a of nodes){
    a.links=[];
    for(const b of nodes){
      if(a===b)break;
      const dx=b.x-a.x,dy=b.y-a.y;
      const blocked=boxes.some(box=>{
        const left=(box.l+.001-a.x)/(dx||1e-9),right=(box.r-.001-a.x)/(dx||1e-9);
        const top=(box.t+.001-a.y)/(dy||1e-9),bottom=(box.b-.001-a.y)/(dy||1e-9);
        return Math.max(0,Math.min(left,right),Math.min(top,bottom))<
          Math.min(1,Math.max(left,right),Math.max(top,bottom));
      });
      if(!blocked){
        const length=Math.hypot(dx,dy);
        a.links.push([b,length]);
        b.links.push([a,length]);
      }
    }
  }
  function route(exit,end,door,arrival){
    for(const node of nodes){
      node.dist=Infinity;
      node.used=false;
      node.prev=null;
    }
    exit.dist=door?exit.y-door.y:0;
    for(;;){
      let a;
      for(const node of nodes){
        if(!node.used&&node.dist<(a?.dist??Infinity))a=node;
      }
      if(!a||a===end)break;
      a.used=true;
      for(const [b,length] of a.links){
        if(a.dist+length<b.dist){
          b.dist=a.dist+length;
          b.prev=a;
        }
      }
    }
    const path=[];
    for(let a=end;a;a=a.prev)path.unshift({x:a.x,y:a.y,d:a.dist});
    if(door)path.unshift(door);
    if(arrival)path.push({...arrival,d:end.dist+end.y-arrival.y});
    let facing=Math.sign(end.x-exit.x)||1;
    for(let i=path.length-1;i>0;i--){
      const dx=path[i].x-path[i-1].x;
      if(Math.abs(dx)>.01)facing=Math.sign(dx);
      path[i].facing=facing;
    }
    return path;
  }
  for(const {s,exit,end,door} of boxes)s.path=route(exit,end,door);
  for(const trip of trips){
    const from=boxes.find(b=>b.s===trip.from),to=boxes.find(b=>b.s===trip.to);
    trip.path=route(from?.exit||trip.center,to.exit,from?.door,to.door);
  }
}

export function createSquare(canvas,badge,send,ready){
  const ctx=canvas.getContext('2d');
  const backdrop=document.createElement('canvas');
  const skins=[],homes=new Map();
  const houses=new Image(),sheet=new Image(),actions=new Image(),icons=new Image();
  let state,me,seats=[],trips=[],menu,hit,w,h,size,height,font,nameWidth,dpr,dirty=true,loaded=false;
  houses.src='/houses.webp';sheet.src='/villager.webp';actions.src='/action.webp';
  icons.src='/roles.webp';
  const cross=new Image();
  cross.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAXCAYAAAAP6L+eAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAABtSURBVEhL7YyxCcAwAMNyS+/ps72wXUTwIAKGli4RaLM1fuG4znslsx6Lpcx6LJYy67FYyqzHYimzHoulzHosljJz7PCGOzzd4el34RV2SJn1WCxl1mOxlFmPxVJmPRZLmfVYLGXWY7GUmTDGAyW0Yd9+68E3AAAAAElFTkSuQmCC';
  Promise.all([houses.decode(),sheet.decode(),actions.decode(),icons.decode(),cross.decode()]).then(()=>{
    for(const color of [...palette,'#858585']){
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
      brush.drawImage(sheet,91,9,20,9,34,10,22,9);
      brush.drawImage(sheet,97,19,15,8,39,20,13,7);
      const face=document.createElement('canvas');
      face.width=43;face.height=30;
      const head=face.getContext('2d');
      head.drawImage(skin,24,3,43,27,0,0,43,27);
      head.beginPath();
      head.moveTo(4,23);
      head.quadraticCurveTo(9,30,34,26);
      head.lineWidth=3;
      head.stroke();
      skins.push({body:skin,face,color});
    }
    loaded=true;
    if(state)drawRoles();
    dirty=true;
    ready();
  });

  function drawRoles(){
    const {roles,slot:mine}=state;
    badge.width=roles.length*66-4;
    badge.height=59;
    const bar=badge.getContext('2d');
    for(let i=0;i<roles.length;i++)bar.drawImage(icons,10,5,62,59,i*66,0,62,59);
    const pixels=bar.getImageData(0,0,badge.width,badge.height);
    const data=pixels.data;
    const white=[255,255,255],green=[24,184,56],red=[238,44,54];
    const dots={citizen:green,doctor:green,random:green,impostor:red,randomImpostor:red};
    const own=dots[roles[mine]]===red?red:[83,214,83];
    for(let i=0;i<data.length;i+=4){
      const slot=Math.floor(i/4%badge.width/66);
      const dot=data[i]>224;
      const tint=slot===mine?own:dot?dots[roles[slot]]||white:white;
      const shade=dot?1:Math.min(data[i]/196,1);
      for(let j=0;j<3;j++)data[i+j]=tint[j]*shade;
    }
    bar.putImageData(pixels,0,0);
    roles.forEach((slot,i)=>{
      const job=i===mine?state.role:slot;
      const x=i*66;
      if(job==='doctor')bar.drawImage(icons,96,15,41,40,x+13,9,37,36);
      else if(i===mine&&job==='impostor')bar.drawImage(icons,96,76,33,35,x+14,8,35,37);
      else if(i===mine&&job==='citizen')avatar(bar,skins[0],x+32,48,40);
      else bar.drawImage(icons,154,13,28,44,x+20,9,24,37);
    });
  }

  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    ctx.scale(dpr,dpr);
    if(!w||!h)return;
    const n=state.players.length;
    const k=clamp((n-7)/9);
    size=Math.min(h*(.212-.075*k),w*(.18-.062*k));
    font=Math.max(10,Math.min(h*.023,w*.016)*(1-.2*k));
    height=Math.min(size*.52,h*(.093-.041*clamp((n-8)/8)));
    const ry=Math.min(h*.405-size*.52,(h*.88-size*.89-height)/2);
    const rx=Math.min(w*.374,ry*1.5,w*.49-size*.56-height*.8);
    const mid=Math.min(h*.54,h*.99-ry-size*.45-height);
    seats=state.players.map((p,i)=>{
      const angle=-Math.PI/2+(i+(n>=6&&n%2===0?.5:0))*Math.PI*2/n;
      const a=angle+.113*k*Math.sin(2*angle);
      const u=Math.cos(a),v=Math.sin(a);
      return {p,x:w*.5+rx*u,y:mid+ry*v,angle:angle+.135*Math.sin(2*angle)};
    });
    let scale=1;
    for(let i=0;i<n;i++){
      const a=seats[i],b=seats[(i+1)%n];
      const dx=Math.abs(a.x-b.x)/(size*1.01+height*.8);
      const dy=Math.abs(a.y-b.y)/(size*.89+height);
      scale=Math.min(scale,Math.max(dx,dy));
    }
    size*=scale;
    height*=scale;
    const innerY=Math.min(h*(.134+.073*k),ry-size*.505-height*.5-font*1.12);
    const innerX=Math.min(w*(.152+.045*k),h*(.205+.095*k),rx-size*.58-height*.42);
    nameWidth=Math.min(size,w*(n>=10?.57:.85)/n);
    backdrop.x=Math.floor((w*.5-innerX-height*.45)*dpr);
    backdrop.y=Math.floor((mid-innerY-height*.65)*dpr);
    backdrop.width=Math.ceil((innerX*2+height*.9)*dpr)+2;
    backdrop.height=Math.ceil((innerY*2+height*1.3)*dpr)+2;
    for(const s of seats){
      s.rate=.00094+s.p.color*.000008;
      s.delay=s.p.color*2.37;
      s.cx=w*.5+innerX*Math.cos(s.angle);
      s.cy=mid+height*.5+font*.36+innerY*Math.sin(s.angle);
      if(s.y>mid&&Math.abs(s.x-s.cx)<size*.56+height*.4)s.cy=Math.min(s.cy,s.y-size*.46);
    }
    trips=[];
    if(state.phase==='visit'){
      const self=seats.find(s=>s.p===me);
      const target=seats.find(s=>s.p.id===state.action);
      if(target)trips.push({from:self,to:target,count:1});
      if(state.visit?.count)trips.push({center:{x:w/2,y:h/2+height/2},to:self,count:state.visit.count});
    }
    routes(seats,size,height,trips);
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

  function label(text,x,y,max,face){
    ctx.font='bold '+font+'px system-ui,"Noto Sans CJK KR",sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineJoin='round';
    ctx.lineWidth=Math.max(2.5,font*.21);
    ctx.strokeStyle='#332539';
    if(face){
      const width=font*1.65,gap=font*.22;
      max=Math.max(font,max-width-gap);
      x+=(width+gap)/2;
      ctx.drawImage(face,x-Math.min(ctx.measureText(text).width,max)/2-gap-width,y-width*.35,width,width*.7);
    }
    ctx.strokeText(text,x,y,max);
    ctx.fillStyle='#fff';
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
  function idle(now){
    const {x,y,width,height:h}=backdrop;
    if(dirty)backdrop.getContext('2d').drawImage(canvas,x,y,width,h,0,0,width,h);
    else{
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(backdrop,x,y);
      ctx.restore();
    }
    for(const s of seats){
      if(!s.p.dead)avatar(ctx,skins[s.p.color],s.cx,s.cy,height,{time:now*s.rate+s.delay,facing:s.path.at(-1).facing});
    }
  }
  function walkPath(path,step,back,time){
    const total=path.at(-1).d;
    const dist=step*total;
    const i=path.findIndex((point,j)=>j&&point.d>=dist);
    const a=path[i-1],b=path[i];
    const u=(dist-a.d)/(b.d-a.d);
    const pose={time,facing:b.facing};
    if(step>0&&step<1){
      const length=total*107/height;
      const steps=Math.min(11,Math.max(3,Math.round(length/56)));
      pose.phase=(back?1-step:step)*steps;
      pose.reach=Math.min(28,length/steps/2);
      const mix=clamp(Math.min(pose.phase,steps-pose.phase)*2);
      pose.weight=mix*mix*(3-2*mix);
      if(back)pose.facing*=-1;
    }
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,pose};
  }
  function visits(t,now){
    const index=Math.min(trips.length-1,Math.floor(t*trips.length));
    const trip=trips[index];
    const progress=t*trips.length-index;
    const leg=Math.min(progress,1-progress);
    const spread=trip?.count>1 ? .105 : 0;
    const duration=.33-spread*.5;
    const enter=.065+duration;
    const actors=[];
    hit=null;
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,w,h);
    ctx.save();
    if(trip){
      const {from,to,path,count}=trip;
      if(!from){
        const zoom=1+clamp(leg/.12)*.72;
        const pan=clamp((leg-.085)/.225);
        const focus=pan*pan*(3-2*pan);
        ctx.translate(w/2,h/2);
        ctx.scale(zoom,zoom);
        ctx.translate(-w/2-(to.x-w/2)*focus,-h/2-(to.y+size*.13-h/2)*focus);
      }
      for(let i=0;i<count;i++){
        const delay=spread*i/Math.max(1,count-1);
        const step=(leg-.065-delay)/duration;
        if(step<=0||step>=1)continue;
        const actor=walkPath(path,step,progress>.5,now*.001);
        actors.push(actor);
      }
    }
    for(const s of seats){
      const {p,x,y}=s;
      let gate=0;
      if(s===trip?.from)gate=Math.min(leg-.012,.14-leg);
      if(s===trip?.to)gate=Math.min(leg-enter+.085,enter+spread+.04-leg);
      const door=gate<=0?0:gate<.025?1:2;
      ctx.drawImage(home(p,!p.dead,null,door),x-size/2,y-size/2,size*352/330,size);
    }
    for(const a of actors){
      avatar(ctx,skins[trip.from?me.color:palette.length],a.x,a.y,height,a.pose);
    }
    if(trip&&state.visit?.saved===trip.to.p.id){
      const {x,y}=trip.to;
      for(let i=0;i<11;i++){
        const age=(progress-.45-(i%4)*.024)/.24;
        if(age<0||age>1)continue;
        const r=size*(.075+.016*(i%3));
        ctx.globalAlpha=Math.min(1,age*8,(1-age)*3);
        ctx.drawImage(cross,x+Math.cos(i*2.4)*size*.49-r/2,y+size*(.27*Math.sin(i*2.4)-age*.77)-r/2,r,r*23/22);
      }
    }
    ctx.globalAlpha=1;
    for(const {p,x,y} of seats)label(p.nickname,x,y-size*.52,size*1.25);
    ctx.restore();
  }
  function draw(elapsed,now=elapsed){
    if(!loaded||!state)return;
    if(w!==canvas.clientWidth||h!==canvas.clientHeight)layout();
    if(!w||!h)return;
    const {phase,span,action,votes,result}=state;
    if(phase==='visit'){
      if(dirty||trips.length)visits(clamp(elapsed/span),now);
      dirty=false;
      return;
    }
    const going=phase==='in',leaving=phase==='out',night=phase==='night';
    const moving=going||leaving;
    const eject=phase==='verdict'&&result.id;
    const still=!night&&!moving&&!eject;
    if(!dirty&&(night||still)){
      if(still)idle(now);
      return;
    }
    const t=clamp(elapsed/span),walk=going?1-t:leaving?t:night?0:1;
    const step=clamp((walk-.17)/.75);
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
      ctx.drawImage(home(p,lit&&!p.dead,edge,p.dead?0:door),x-size/2,y-size/2,size*352/330,size);
      if(p.dead||p.id===eject||night||going&&step===0){
        label(p.nickname,x,y-size*.52,size*1.25,skins[p.color].face);
      }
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
        if(chosen)ability(x,y-size*.215,Math.max(25,size*.365));
      }else if(still){
        label(p.nickname,s.cx,s.cy-height-font*.68,nameWidth);
      }else if(step>0){
        const jump=eject===p.id?clamp((t-.19)/.66):0;
        const actor=walkPath(s.path,step,going,now*s.rate+s.delay);
        actor.pose.jump=jump;
        actors.push({...actor,p,jump});
      }
      if(menu===p.id&&target(p))selection=s;
    }
    actors.sort((a,b)=>a.y-b.y);
    for(const a of actors){
      const {x,y,jump,p}=a;
      const py=y-h*1.27*jump*jump;
      avatar(ctx,skins[p.color],x,py,height,a.pose);
      if(step>.77&&p.id!==eject)label(p.nickname,x,py-height-font*.68,nameWidth);
    }
    if(selection)panel(selection,night);
    if(still)idle(now);
    dirty=false;
  }
  return {
    portrait(tile,color){
      if(loaded)avatar(tile.getContext('2d'),skins[color],44,82,77);
    },
    update(msg,changed){
      if(changed||msg.vote||state?.action!==msg.action){menu=null;hit=null;}
      const first=!state||msg.day===1&&changed&&msg.phase==='out';
      state=msg;
      if(first&&loaded)drawRoles();
      me=msg.players.find(p=>p.id===msg.id);
      if(first||seats.length!==msg.players.length||changed&&msg.phase==='visit')layout();
      else seats.forEach((s,i)=>s.p=msg.players[i]);
      dirty=true;
    },
    clear(){state=me=menu=hit=null;seats=[];trips=[];},
    draw
  };
}

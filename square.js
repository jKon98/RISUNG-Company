export const palette=['#fffefa','#ff8c20','#803da4','#3a8626','#5275df','#c71e26','#ffe453','#99f64c','#34d4c6','#ff96b6','#915b36','#f02aca','#ff500f','#93dfff','#a7a5b5','#be487a'];

function limb(ctx,x,y,mx,my,tx,ty,width,open=false){
  const a=Math.atan2(ty-y,tx-x);
  const dx=width*Math.sin(a),dy=-width*Math.cos(a);
  ctx.beginPath();
  ctx.moveTo(x+dx,y+dy);
  ctx.arcTo(mx+dx*.62,my+dy*.62,tx,ty,4);
  ctx.lineTo(tx,ty);
  ctx.arcTo(mx-dx*.62,my-dy*.62,x-dx,y-dy,4);
  ctx.lineTo(x-dx,y-dy);
  if(!open)ctx.arc(x,y,width,a+Math.PI/2,a+Math.PI*1.5);
  ctx.stroke();
  ctx.fill();
}

function avatar(ctx,skin,x,y,h,pose){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(h/107,h/107);
  ctx.translate(-45,-111);
  if(!pose){
    ctx.drawImage(skin.body,0,0);
    ctx.restore();
    return;
  }
  const {phase=0,reach=0,weight=0,time,dx=0,dy=0,kick=0,extend=0,toeX=0,toeY=0}=pose;
  const turn=Math.abs(dx)*weight;
  const swing=Math.cos(phase*Math.PI);
  const lift=Math.sin(phase*Math.PI);
  const rest=(1-weight)*(1-kick);
  const breath=time*1.73;
  const sway=rest*(Math.sin(time*1.09)*3.2+Math.sin(time*.63)*1.1);
  const waist=45+sway+dx*extend*5;
  const hip=72+weight*(3-4*lift*lift)+rest*.8*Math.cos(time*2.18);
  const neck=45+dx*weight*4+sway*.73+rest*Math.sin(breath-.4)*.7-dx*extend*9;
  const top=hip-43-rest*1.65*Math.sin(breath);
  ctx.lineJoin='round';
  ctx.lineWidth=4.5;
  ctx.strokeStyle='#070707';
  ctx.fillStyle=skin.color;
  for(const side of [-1,1]){
    const beat=(phase+(side+1)/2)%2;
    const air=Math.max(0,side*lift);
    const stride=(beat<1?1-2*beat:-side*swing)*reach;
    const root=waist+side*(9-4*turn);
    const raised=side*(toeX-45)>0?kick:0;
    const foot=45+side*(30-13*weight-13*turn-9*kick)+dx*stride*weight;
    const floor=109-weight*(air*11-dy*stride*.13);
    if(raised){
      const tx=foot+(root+side*12-foot)*raised;
      const ty=floor-raised*5;
      const vx=tx+(toeX-tx)*extend-root,vy=ty+(toeY-ty)*extend-hip;
      const length=Math.hypot(vx,vy);
      const reach=Math.min(45.8,length);
      const ux=vx/length,uy=vy/length;
      const bend=side*Math.sqrt(23*23-reach*reach/4);
      const mx=root+ux*reach/2+uy*bend,my=hip+uy*reach/2-ux*bend;
      limb(ctx,root,hip,mx,my,root+ux*reach,hip+uy*reach,10);
      continue;
    }
    const vx=foot-root,vy=floor-hip;
    const knee=Math.sqrt(Math.max(0,21*21/(vx*vx+vy*vy)-.25))*weight*(.63*dx+side*(1-Math.abs(dx))*.24);
    limb(ctx,root,hip,root+vx*.5+vy*knee,hip+vy*.5-vx*knee,foot,floor,10);
  }
  function arm(side){
    const wave=rest*.076*Math.sin(breath-.55+side*.22);
    const swingArm=swing*weight*(side*dx*.96+(1-Math.abs(dx))*.4);
    const angle=side*(.66*weight-.63*turn+.69*rest+kick*.95+wave)+swingArm-sway*.019-dx*extend*.52;
    const elbow=angle+side*kick*.82+weight*(.39*dx+side*.24*lift)-side*rest*(.23+.08*Math.cos(breath-.8));
    const sx=neck+side*13*(1-turn)-dx*weight*2,sy=top+8+side*(swing*weight+sway*.24);
    const mx=sx+14*Math.sin(angle),my=sy+14*Math.cos(angle);
    limb(ctx,sx,sy,mx,my,mx+14*Math.sin(elbow),my+14*Math.cos(elbow),6,true);
  }
  const near=pose.armed||turn<.025?0:dx<0?1:-1;
  if(!pose.baton){
    if(!pose.armed&&near!==-1)arm(-1);
    if(near!==1)arm(1);
  }
  ctx.beginPath();
  ctx.moveTo(waist-19+4*turn,hip);
  ctx.quadraticCurveTo(neck-16,top+9,neck-13,top-2);
  ctx.lineTo(neck+13,top-2);
  ctx.quadraticCurveTo(neck+16,top+9,waist+19-4*turn,hip);
  ctx.stroke();
  ctx.lineTo(waist,hip+6);
  ctx.fill();
  ctx.fillRect(neck-13,top-4,26,12);
  if(near)arm(near);
  if(turn<.5&&!pose.baton){
    for(const side of [-1,1]){
      if(side===-1&&pose.armed)continue;
      ctx.beginPath();
      ctx.arc(neck+side*13*(1-turn)-dx*weight*2,top+8+side*(swing*weight+sway*.24),6,0,2*Math.PI);
      ctx.fill();
    }
  }
  if(pose.baton)ctx.save();
  ctx.translate(neck,top+rest*.6*Math.sin(breath+.45));
  ctx.rotate(weight*(.045*swing-.055*dx)+rest*.038*Math.sin(time*1.09-.5));
  const front=1-dx*weight;
  ctx.transform(1,0,.16*front,1,2*front,0);
  if(pose.face){
    ctx.drawImage(pose.face,-21,-25);
  }else{
    ctx.drawImage(skin.head,-21,-25);
    const blink=time%4.37;
    const open=blink<.19?9-8*rest*Math.sin(blink*Math.PI/.19)**2:9;
    const look=pose.look??dx*weight*4;
    ctx.drawImage(skin.body,34,10,22,9,-11+look,-13.5-open/2,22,open);
    const jaw=pose.voice>.012?Math.min(1,pose.voice*16)*(1.8+1.6*Math.sin(time*38)):0;
    ctx.drawImage(skin.body,39,20,13,7,-6+look*.8,-8+jaw,13,7);
  }
  if(pose.baton){
    ctx.restore();
    ctx.translate(neck,top);
    const {ready,tap}=pose;
    const grip=33-11*ready+tap*2;
    function bent(side,x,y){
      ctx.beginPath();
      ctx.moveTo(side*13,0);
      ctx.quadraticCurveTo(side*30,17,side*26,24);
      ctx.quadraticCurveTo(side*25,27,side*x,y+3);
      ctx.quadraticCurveTo(side*(x-4),y,side*x,y-3);
      ctx.lineTo(side*17,21);
      ctx.lineTo(side*10,12);
      ctx.stroke();
      ctx.lineTo(side*9,-1);
      ctx.fill();
    }
    bent(1,13,grip+3+tap*2);
    ctx.save();
    ctx.translate(-16,grip);
    ctx.rotate(2.4*(1-ready)+ready*(.81-.68*(1-tap)));
    ctx.scale(-1,1);
    ctx.globalAlpha*=ready;
    ctx.drawImage(pose.baton,-35,-32,45,42);
    ctx.restore();
    bent(-1,16,grip);
  }
  ctx.restore();
}

const redJob=job=>job==='spy'||job==='rogue';
const police=job=>job==='police'||job==='rogue';
const watching=job=>job==='watcher'||job==='spy';
const clamp=t=>Math.min(1,Math.max(0,t));
function routes(seats,size,height,trips=[]){
  const nodes=[];
  const boxes=seats.map(s=>{
    const l=s.x-size*.43-height*.33,r=s.x+size*.44+height*.33;
    const t=s.y-size*.44,b=s.y+size*.45+height;
    const x=s.x+size*.26;
    const exit={x,y:b},end={x:s.cx,y:s.cy};
    const rear={x:l,y:t};
    nodes.push(rear,{x:r,y:t},{x:l,y:b},{x:r,y:b},exit,end);
    const door={x,y:s.y+size*.082+height,d:0};
    return {l,r,t,b,s,exit,end,door,rear};
  });
  for(const trip of trips){
    if(!trip.from&&!nodes.includes(trip.center))nodes.push(trip.center);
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
    return path;
  }
  for(const {s,exit,end,door} of boxes)s.path=route(exit,end,door);
  for(const trip of trips){
    const from=boxes.find(b=>b.s===trip.from),to=boxes.find(b=>b.s===trip.to);
    if(trip.guests){
      trip.path=route(from.exit,to.rear,from.door);
      const x=to.s.x-size*.36,y=to.s.y-size*.012;
      const end=trip.path.at(-1);
      trip.path.push({x,y,d:end.d+Math.hypot(x-end.x,y-end.y)});
    }else{
      trip.path=route(from?.exit||trip.center,to.exit,from?.door,trip.cop?null:to.door);
      if(trip.cop){
        const end=trip.path.at(-1);
        trip.path.push({x:end.x-height*.88,y:end.y,d:end.d+height*.88});
      }
    }
  }
}

function ragdoll(engine,x,y,color,dir){
  const {Bodies,Body,Constraint,Composite}=Matter;
  const parts=[];
  const category=1<<(color+1);
  function part(px,py,w,h,angle=0){
    const b=Bodies.rectangle(x+px,y+py,w,h,{
      angle,friction:.62,frictionAir:.02,restitution:.12,
      chamfer:{radius:Math.min(4,h*.4)},collisionFilter:{group:-color-1,category}
    });
    parts.push(b);
    return b;
  }
  function pin(a,b,px,py){
    const joint=Constraint.create({
      bodyA:a,pointA:{x:x+px-a.position.x,y:y+py-a.position.y},
      bodyB:b,pointB:{x:x+px-b.position.x,y:y+py-b.position.y},
      length:0,stiffness:.9,damping:.2
    });
    parts.push(joint);
    return joint;
  }
  function chain(x,y,mx,my,tx,ty,width){
    const upper=part((x+mx)/2,(y+my)/2,Math.hypot(mx-x,my-y),width,Math.atan2(my-y,mx-x));
    const lower=part((mx+tx)/2,(my+ty)/2,Math.hypot(tx-mx,ty-my),width*.66,Math.atan2(ty-my,tx-mx));
    const root=pin(torso,upper,x,y),bend=pin(upper,lower,mx,my);
    return {root,bend,upper,lower,rest:upper.angle};
  }
  const torso=part(0,-58,29,46);
  const head=part(0,-93,37,24);
  pin(torso,head,0,-81);
  const arms=[],legs=[];
  for(const side of [-1,1]){
    arms.push(chain(side*12,-74,side*21,-63,side*28,-51,10));
    legs.push(chain(side*10,-38,side*19,-21,side*28,-3,14));
  }
  parts.push(Bodies.rectangle(x,y+25,2000,50,{isStatic:true,friction:.95,collisionFilter:{mask:category}}));
  const group=Composite.create();
  Composite.add(group,parts);
  Composite.add(engine.world,group);
  Body.setVelocity(head,{x:2*dir,y:.38});
  Body.setVelocity(torso,{x:1.7*dir,y:.5});
  const doll={head,torso,arms,legs,group,x,y,steps:0,next:0,hit:false};
  Matter.Events.on(engine,'collisionStart',event=>{
    if(event.pairs.some(pair=>pair.bodyA===head||pair.bodyB===head))doll.hit=true;
  });
  return doll;
}

function strikes(count){
  const length=Math.max(7,count);
  return Array.from({length},(_,i)=>i?650+1500*(i-1)/(length-2):0);
}

function simulate(engine,dolls,doll,ms,beats=[]){
  const step=1000/120;
  const end=Math.floor(ms/step);
  while(doll.steps<end){
    doll.steps++;
    if(doll.next<beats.length&&doll.steps*step>=beats[doll.next]){
      const i=doll.next++,dir=i%2?1:-1;
      const {head,torso}=doll;
      (doll.contacts??=[]).push({...torso.position});
      const lift=i?Math.max(-2,Math.min(7,(torso.position.y-doll.y+52)*.24)):3.4;
      Matter.Body.setVelocity(torso,{x:dir*(i?6.4:3.2),y:-lift});
      Matter.Body.setVelocity(head,{x:dir*(i?3.4:4.2),y:-lift*.65});
      Matter.Body.setAngularVelocity(torso,dir*(i?.16:.26));
    }
    for(const {head,torso,arms,legs} of dolls.values()){
      const angle=head.angle-torso.angle;
      head.torque-=angle*.045+head.angularVelocity*.12;
      for(const {upper,lower,rest} of legs){
        const hip=upper.angle-torso.angle-rest;
        const knee=lower.angle-upper.angle;
        const pull=hip-Math.max(-.7,Math.min(.7,hip));
        const bend=knee-Math.max(-.28,Math.min(1.65,knee));
        upper.torque-=.0255*pull+.0045*hip;
        lower.torque-=.012*bend+.0015*knee;
      }
      for(const {upper,lower,rest} of arms){
        upper.torque-=0.0008*(upper.angle-torso.angle-rest);
        lower.torque-=0.001*(lower.angle-upper.angle);
      }
    }
    Matter.Engine.update(engine,step);
  }
}

export function createSquare(canvas,badge,send,stab,punch,open,speech=new Map()){
  const ctx=canvas.getContext('2d');
  const backdrop=document.createElement('canvas');
  const skins=[],dark=[],homes=new Map(),dolls=new Map();
  const visitor=document.createElement('canvas');
  visitor.width=144;
  visitor.height=168;
  const can=new Image();
  can.src='/paint-can.png';
  const nearby=[];
  let canEdge;
  const field=new Image();
  const dusk=document.createElement('canvas');
  field.src='/field.webp';
  let lastFrame,view,engine,duration,center,done=false,struck=-1;
  const houses=new Image(),sheet=new Image(),actions=new Image(),icons=new Image();
  let state,me,seats=[],circle=[],trips=[],menu,hit,w,h,size,height,font,nameWidth,dpr,dirty=true,loaded=false;
  houses.src='/houses.webp';sheet.src='/villager.webp';actions.src='/action.webp';
  icons.src='/roles.webp';
  const cross=new Image();
  cross.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAXCAYAAAAP6L+eAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAABtSURBVEhL7YyxCcAwAMNyS+/ps72wXUTwIAKGli4RaLM1fuG4znslsx6Lpcx6LJYy67FYyqzHYimzHoulzHosljJz7PCGOzzd4el34RV2SJn1WCxl1mOxlFmPxVJmPRZLmfVYLGXWY7GUmTDGAyW0Yd9+68E3AAAAAElFTkSuQmCC';
  const knife=new Image(),blood=new Image();
  knife.src='/knife.webp';
  blood.src='/blood.webp';
  const star=new Image();
  star.src='/mayor.png';
  const eye=new Image(),gaze=new Image(),illusion=new Image(),baton=new Image();
  baton.src='/baton.png';
  illusion.src='/illusion.png';
  eye.src='/watcher.png';
  gaze.src='/watch-face.png';
  const ready=Promise.all([eye.decode(),gaze.decode(),illusion.decode(),baton.decode(),star.decode(),knife.decode(),blood.decode(),houses.decode(),sheet.decode(),actions.decode(),icons.decode(),cross.decode(),field.decode(),can.decode()]).then(()=>{
    canEdge=border(can,'white',6);
    dusk.width=field.width;
    dusk.height=field.height;
    const sky=dusk.getContext('2d');
    sky.drawImage(field,0,0);
    const image=sky.getImageData(0,0,dusk.width,dusk.height);
    const data=image.data;
    for(let i=0;i<data.length;i+=4){
      const r=data[i],g=data[i+1],b=data[i+2];
      data[i]=r*.63-58;
      data[i+1]=r*.56+g*.4+b*.19-72;
      data[i+2]=r*.15+g*.3+b*.57-12;
    }
    sky.putImageData(image,0,0);
    for(const color of [...palette,'#38383e']){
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
      const base=document.createElement('canvas');
      base.width=43;base.height=26;
      base.getContext('2d').drawImage(skin,24,3,43,26,0,0,43,26);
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
      function expression(eyes,mouth){
        const tile=document.createElement('canvas');
        tile.width=43;tile.height=30;
        const c=tile.getContext('2d');
        c.drawImage(base,0,0);
        c.drawImage(sheet,eyes,9,21,9,11,6,21,9);
        c.drawImage(sheet,mouth,18,16,14,14,14,14,11);
        return tile;
      }
      skins.push({body:skin,head:base,face,color,hurt:expression(119,122),sad:expression(119,148),dead:expression(145,148)});
      function tint(image){
        const tile=document.createElement('canvas');
        tile.width=image.width;tile.height=image.height;
        const c=tile.getContext('2d');
        c.drawImage(image,0,0);
        c.globalCompositeOperation='source-atop';
        c.fillStyle='rgba(5,12,30,.32)';
        c.fillRect(0,0,tile.width,tile.height);
        return tile;
      }
      const shade=tint(base);
      const peek=document.createElement('canvas');
      peek.width=43;peek.height=30;
      const look=peek.getContext('2d');
      look.drawImage(shade,0,0);
      look.drawImage(gaze,10,3);
      dark.push({...skins.at(-1),head:shade,body:tint(skin),peek,color:'rgb('+rgb.map((n,i)=>Math.round(n*.68+[2,4,10][i])).join(',')+')'});
    }
    loaded=true;
    if(state?.roles&&state.phase!=='lobby')drawRoles();
    dirty=true;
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
    const dots={citizen:green,doctor:green,illusion:green,watcher:green,police:green,rogue:red,random:green,impostor:red,spy:red,randomImpostor:red};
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
      if(police(job))bar.drawImage(baton,x+9,6,44,41);
      else if(watching(job))bar.drawImage(eye,x+9,15,44,24);
      else if(job==='illusion')bar.drawImage(illusion,x+9,12,44,31);
      else if(job==='doctor')bar.drawImage(icons,96,15,41,40,x+13,9,37,36);
      else if(i===mine&&job==='impostor')bar.drawImage(icons,96,76,33,35,x+14,8,35,37);
      else if(i===mine&&job==='citizen')avatar(bar,skins[0],x+32,48,40);
      else bar.drawImage(icons,154,13,28,44,x+20,9,24,37);
    });
  }

  function fall(s,ms=2400,beats){
    const {p}=s;
    let doll=dolls.get(p.id);
    if(p.exiled){
      ms=4340;
      beats=strikes(seats.filter(seat=>!seat.p.dead).length);
    }
    const r=state.run?.[p.id];
    const x=r?r.x*107/73:beats?0:(s.x+size*.26-w/2)*107/height;
    const y=r?r.y*107/73+53.5:beats?53.5:(s.y+size*.51-center)*107/height+107*.82;
    if(!doll){
      if(!engine)engine=Matter.Engine.create({constraintIterations:5,positionIterations:8});
      doll=ragdoll(engine,x,y,p.color,x<0?1:-1);
      dolls.set(p.id,doll);
    }else if(x!==doll.x||y!==doll.y){
      Matter.Composite.translate(doll.group,{x:x-doll.x,y:y-doll.y});
      doll.x=x;
      doll.y=y;
    }
    if(ms)simulate(engine,dolls,doll,ms,beats);
    return doll;
  }

  function body(s,ms=3500){
    if(ms<300)return;
    const {p}=s,skin=skins[p.color];
    const x=s.x+size*.26,y=s.y+size*.51+height*.82;
    if(ms<1100){
      const step=(ms-300)/800;
      const start=s.y+size*.082+height;
      avatar(ctx,skin,x,start+(y-start)*step,height,{
        time:ms*.001,phase:step*3,weight:smooth(Math.min(step,1-step)*7),dy:1,reach:22,face:skin.hurt
      });
      return;
    }
    const doll=dolls.get(p.id)||fall(s);
    const {torso,head,arms,legs}=doll;
    ctx.save();
    ctx.translate(w/2,center);
    ctx.scale(height/107,height/107);
    ctx.fillStyle=skin.color;
    ctx.strokeStyle='#070707';
    ctx.lineWidth=4.5;
    ctx.lineJoin='round';
    function draw({root,bend,lower},arm=false){
      const a=Matter.Constraint.pointAWorld(root),b=Matter.Constraint.pointAWorld(bend);
      limb(ctx,a.x,a.y,b.x,b.y,2*lower.position.x-b.x,2*lower.position.y-b.y,arm?6:10,arm);
    }
    for(const leg of legs)draw(leg);
    draw(arms[1],true);
    ctx.save();
    ctx.translate(torso.position.x,torso.position.y);
    ctx.rotate(torso.angle);
    ctx.beginPath();
    ctx.moveTo(-18,19);
    ctx.lineTo(-13,-24);
    ctx.lineTo(13,-24);
    ctx.lineTo(18,19);
    ctx.stroke();
    ctx.lineTo(0,25);
    ctx.fill();
    ctx.restore();
    draw(arms[0],true);
    ctx.translate(head.position.x,head.position.y);
    ctx.rotate(head.angle);
    const dead=doll.next?doll.steps>=300:doll.hit;
    ctx.drawImage(dead?skin.dead:skin.hurt,-21,-13);
    ctx.restore();
  }

  function jobIcon(c,job){
    if(police(job))c.drawImage(baton,-37,-35,74,69);
    else if(watching(job))c.drawImage(eye,-37,-20,74,40);
    else if(job==='illusion')c.drawImage(illusion,-37,-26,74,52);
    else if(job==='doctor')c.drawImage(icons,96,15,41,40,-36,-35,72,70);
    else if(job==='impostor')c.drawImage(icons,96,76,33,35,-33,-35,66,70);
    else avatar(c,skins[0],0,35,70);
  }

  function reveal(s,ms,shrink){
    const {p}=s;
    const job=p.fallen||state.result?.role||state.role;
    const name=police(job)?'경찰':job==='illusion'?'정신병자':watching(job)?'감시자':job==='impostor'?'임포스터':job==='doctor'?'의사':'시민';
    const mayor=state.phase==='verdict';
    const fly=smooth((ms-(mayor?0:500))/430);
    const scale=Math.min(w*.89/532,h*.75/446);
    ctx.save();
    if(fly&&shrink){
      ctx.resetTransform();
      ctx.translate(w*dpr/2,h*dpr/2);
      ctx.scale(scale*dpr*fly*shrink,scale*dpr*fly*shrink);
      ctx.rotate((fly-1)*Math.PI*6);
      ctx.fillStyle='white';
      ctx.beginPath();
      ctx.roundRect(-266,-223,532,446,29);
      ctx.fill();
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillStyle='#111';
      ctx.font='bold 36px system-ui,"Noto Sans CJK KR",sans-serif';
      if(mayor){
        ctx.fillText(p.nickname+'은(는) 시장입니다.',0,0,478);
        ctx.restore();
        return;
      }
      ctx.fillText(state.phase==='intro'?'당신의 직업:':p.nickname+'의 직업:',0,-164,462);
      const pop=smooth((ms-880)/250),slide=smooth((ms-1240)/440);
      const width=42*name.length+17;
      ctx.translate(-width*.5*slide,159);
      ctx.scale(pop,pop);
      ctx.imageSmoothingEnabled=false;
      jobIcon(ctx,job);
      if(slide){
        ctx.globalAlpha=slide;
        ctx.fillStyle=job==='impostor'||redJob(job)?'#d31826':'#00852c';
        ctx.font='bold 44px system-ui,"Noto Sans CJK KR",sans-serif';
        ctx.fillText(name,36+width/2+16*(1-slide),0);
      }
    }
    ctx.restore();
  }

  function layout(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    dpr=Math.min(window.devicePixelRatio||1,2,Math.max(1,Math.sqrt(2073600/(w*h))));
    const width=Math.round(w*dpr),pixels=Math.round(h*dpr);
    if(canvas.width!==width||canvas.height!==pixels){
      canvas.width=width;
      canvas.height=pixels;
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!w||!h)return;
    const n=state.players.length;
    const unit=Math.min(h,w*.68);
    size=unit*.163;
    height=unit*.073;
    font=Math.max(10,unit*.027);
    const rx=Math.min(w*.4,h*.59),ry=h*.31,mid=h*.5;
    center=mid;
    if(state.phase==='lobby'){
      backdrop.width=canvas.width+2*Math.ceil(canvas.width*.12);
      backdrop.height=canvas.height+2*Math.ceil(canvas.height*.18);
      backdrop.x=undefined;
      dirty=true;
      seats=state.players.map((p,i)=>{
        const s=seats.find(s=>s.p.id===p.id);
        return {...s,p,index:i,rate:.00094+p.color*.000008,delay:p.color*2.37};
      });
      return;
    }
    seats=state.players.map((p,i)=>{
      const {x,y,angle}=state.places[i];
      return {p,index:i,x:w/2+rx*x/590,y:mid+ry*y/310,angle};
    });
    const innerY=Math.min(h*.146,ry-size*.46-height*.5-font*.92);
    const innerX=Math.min(w*.198,h*.28,rx-size*.58-height*.42);
    nameWidth=Math.min(size,innerX*3.1/n,w*.57/n);
    backdrop.x=Math.floor((w*.5-innerX-height*.45)*dpr);
    backdrop.y=Math.floor((mid-innerY-height*.65)*dpr);
    backdrop.width=Math.ceil((innerX*2+height*.9)*dpr)+2;
    backdrop.height=Math.ceil((innerY*2+height*1.3)*dpr)+2;
    for(const s of seats){
      if(s.p.fallen&&dolls.has(s.p.id))fall(s,0);
      s.rate=.00094+s.p.color*.000008;
      s.delay=s.p.color*2.37;
      s.cx=w*.5+innerX*Math.cos(s.angle);
      s.cy=mid+height*.5+font*.36+innerY*Math.sin(s.angle);
      if(s.y<mid&&s.cy<s.y+size*.46+height){
        const gap=size*.57+height*.41;
        s.cx=s.x<w*.5?Math.max(s.cx,s.x+gap):Math.min(s.cx,s.x-gap);
      }
      if(s.y>mid&&Math.abs(s.x-s.cx)<size*.56+height*.4)s.cy=Math.min(s.cy,s.y-size*.46);
    }
    for(const s of seats){
      s.tag=s.cx;
      const gap=height*.31+nameWidth/2;
      for(const other of seats){
        const dy=s.cy-other.cy;
        if(dy>height*.45&&dy<height+font*1.25&&Math.abs(s.cx-other.cx)<gap){
          s.tag=other.cx+Math.sign(s.cx-other.cx)*gap;
        }
      }
    }
    circle=[...seats].sort((a,b)=>a.cy-b.cy);
    trips=[];
    const speed=height*.0019;
    if(state.phase==='visit'&&state.visit){
      const self=seats.find(s=>s.p===me);
      const target=seats.find(s=>s.p.id===state.action);
      const {count,cops=0,attacks,healed,saved,colors,patrol=0}=state.visit;
      const center={x:w/2,y:mid+height/2};
      if(target&&state.kill){
        trips.push({from:self,to:target,attack:true});
      }else if(target&&watching(state.role)){
        const guests=colors.map((color,i)=>({center,to:target,color,cop:i<patrol}));
        trips.push({from:self,to:target,guests});
      }else if(target){
        trips.push({from:self,to:target,cop:police(state.role),attack:state.role==='impostor',heal:saved});
      }
      for(let i=0;i<count;i++){
        trips.push({center,to:self,cop:i<cops,attack:i>=cops&&i<cops+attacks,heal:healed&&attacks>0&&i===cops+attacks});
      }
      trips.sort((a,b)=>Number(b.cop)-Number(a.cop)||Number(b.attack)-Number(a.attack));
    }
    routes(seats,size,height,trips.flatMap(t=>t.guests?[t,...t.guests]:[t]));
    for(const s of seats)s.walk=s.path.at(-1).d/speed;
    let start=0;
    for(const trip of trips){
      trip.walk=trip.path.at(-1).d/speed;
      trip.start=start;
      trip.enter=300+trip.walk;
      let stay=trip.cop?3600:trip.attack?3400:trip.heal?2400:1700;
      if(trip.guests){
        let at=620;
        for(const guest of trip.guests){
          guest.walk=guest.path.at(-1).d/speed;
          guest.start=at;
          guest.span=guest.walk*2+(guest.cop?4600:2200);
          at+=guest.span;
        }
        stay=trip.guests.length?at+730:4200;
      }
      trip.span=trip.enter*2+stay;
      start+=trip.span;
    }
    dirty=true;
  }

  function border(image,color,r){
    const tile=document.createElement('canvas');
    tile.width=image.width;
    tile.height=image.height;
    const c=tile.getContext('2d');
    c.drawImage(image,0,0);
    c.globalCompositeOperation='source-in';
    c.fillStyle=color;
    c.fillRect(0,0,tile.width,tile.height);
    const edge=document.createElement('canvas');
    edge.width=image.width;
    edge.height=image.height;
    const b=edge.getContext('2d');
    for(let i=0;i<24;i++)b.drawImage(tile,Math.cos(i*Math.PI/12)*r,Math.sin(i*Math.PI/12)*r);
    b.drawImage(image,0,0);
    return edge;
  }

  function home(p,light,outline,door){
    const key=[light,outline,door,p.dead].join('/');
    if(homes.has(key))return homes.get(key);
    if(outline){
      const edge=border(home(p,light,null,door),outline,10);
      homes.set(key,edge);
      return edge;
    }
    const tile=document.createElement('canvas');
    tile.width=352;tile.height=330;
    const c=tile.getContext('2d');
    c.translate(10,-6);
    c.drawImage(houses,light?0:316,0,310,330,0,0,310,330);
    const frame=[[730,177,64,109,210,189],[835,179,35,108,239,189],[912,182,74,109,265,168]][door];
    c.drawImage(houses,...frame,frame[2],frame[3]);
    if(light||p.dead){
      c.resetTransform();
      const image=c.getImageData(0,0,352,330);
      const data=image.data;
      for(let i=0;i<data.length;i+=4){
        const r=data[i],g=data[i+1],b=data[i+2];
        if(light?g-b>60:b-r>65){
          const pane=p.dead?(light?g*.43:b*.67):g*1.08;
          data[i]=data[i+1]=pane;
          data[i+2]=p.dead?pane:pane*.76;
        }else if(light){
          data[i]=r*.43;
          data[i+1]=g*.43;
          data[i+2]=b*.48;
        }
      }
      c.putImageData(image,0,0);
      if(light&&!p.dead){
        c.globalCompositeOperation='source-atop';
        for(const [x,y,r] of [[102,193,92],[273,168,62]]){
          const glow=c.createRadialGradient(x,y,0,x,y,r);
          glow.addColorStop(0,'#fff2b8a8');
          glow.addColorStop(1,'#ffe4a000');
          c.fillStyle=glow;
          c.fillRect(x-r,y-r,r*2,r*2);
        }
      }
    }
    homes.set(key,tile);
    return tile;
  }

  function target(p){
    if(me.dead||p.dead)return false;
    return state.phase==='vote'||(state.phase==='night'&&p!==me&&state.role!=='citizen'&&(p.id!==state.lastTarget||redJob(state.role)));
  }

  function pick(event){
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    if(state?.phase==='lobby')return nearby.find(o=>Math.abs(x-o.x)<=o.r&&Math.abs(y-o.y)<=o.r);
    if(state?.vote)return;
    const button=hit?.find(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(y-b.y)<b.h/2);
    if(button)return button;
    return seats.find(s=>target(s.p)&&Math.abs(x-s.x)<size*.51&&Math.abs(y-s.y)<size*.51);
  }
  canvas.onpointerdown=e=>{
    const r=state?.run?.[me.id];
    if(state?.phase!=='chase'||!r?.knife||r.down!=null||e.button!==0)return;
    const rect=canvas.getBoundingClientRect();
    const angle=Math.atan2(e.clientY-rect.top-h/2,e.clientX-rect.left-w/2);
    send({type:'swing',angle});
  };
  canvas.onpointermove=event=>canvas.style.cursor=pick(event)?'pointer':'default';
  canvas.onclick=event=>{
    const item=pick(event);
    if(state?.phase==='lobby'){
      if(item)open(item.panel);
      return;
    }
    if(hit?.includes(item)){
      send(state.phase==='vote'?{type:'vote',id:menu}:{type:'action',id:menu,kill:item.kill});
      menu=null;
    }else menu=item&&item.p.id!==menu?item.p.id:null;
    hit=null;
    dirty=true;
  };

  function label(p,x,y,max,face){
    const text=p.nickname;
    ctx.font='400 '+font+'px system-ui,"Noto Sans CJK KR",sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    if(face||p.id===state.mayor){
      const left=face?font*1.87:0,right=p.id===state.mayor?font*1.2:0;
      max=Math.max(font,max-left-right);
      x+=(left-right)/2;
      const half=Math.min(ctx.measureText(text).width,max)/2;
      if(face){
        const width=font*1.65;
        ctx.drawImage(face,x-half-left,y-width*.35,width,width*.7);
      }
      if(right)ctx.drawImage(star,x+half+font*.2,y-font*.52,font,font*45/43);
    }
    ctx.fillStyle=state.mates?.includes(p.id)?'#ff3030':'#fff';
    ctx.fillText(text,x,y,max);
  }
  function ability(x,y,r,job){
    ctx.save();
    ctx.filter='brightness(1.31)';
    ctx.drawImage(actions,24,9,62,59,x-r/2,y-r/2,r,r);
    ctx.filter='none';
    if(police(job))ctx.drawImage(baton,x-r*.37,y-r*.37,r*.74,r*.69);
    else if(watching(job))ctx.drawImage(eye,x-r*.36,y-r*.24,r*.72,r*.39);
    else{
      const a=job==='doctor'?[110,19,41,40]:[110,80,33,35];
      ctx.drawImage(actions,...a,x-r*.323,y-r*.38,r*.646,r*.646);
    }
    ctx.restore();
  }
  function panel(s,night){
    const x=s.x,y=s.y+size*.1;
    const r=Math.max(34,Math.min(size*.44,h*.082));
    const dual=night&&redJob(state.role);
    const both=dual&&s.p.id!==state.lastTarget;
    const width=night?(both?r*2.14:r):Math.max(r*2.3,size*.9);
    ctx.fillStyle='#09070bc7';
    ctx.beginPath();ctx.roundRect(x-width*.59,y-r*.68,width*1.18,r*1.36,r*.23);ctx.fill();
    if(night){
      const jobs=both?[state.role,'impostor']:[dual?'impostor':state.role];
      hit=jobs.map((job,i)=>{
        const cx=both?x+(i-.5)*r*1.14:x;
        ability(cx,y,r,job);
        return {x:cx,y,w:r,h:r,kill:job==='impostor'};
      });
    }else{
      hit=[{x,y,w:width,h:r}];
      label(s.p,x,s.y-size*.54,width);
      ctx.fillStyle='#fffdf6';
      ctx.beginPath();ctx.roundRect(x-width/2,y-r/2,width,r,r*.15);ctx.fill();
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold '+r*.38+'px system-ui,"Noto Sans CJK KR",sans-serif';
      ctx.fillStyle='#302434';
      ctx.fillText('투표',x,y,width*.91);
    }
  }
  function idle(now){
    if(!dirty&&seats.length>=8&&now-lastFrame<32)return;
    lastFrame=now;
    const {x,y,width,height:h}=backdrop;
    if(dirty)backdrop.getContext('2d').drawImage(canvas,x,y,width,h,0,0,width,h);
    else{
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(backdrop,x,y);
      ctx.restore();
    }
    for(const s of circle){
      if(!s.p.dead)avatar(ctx,skins[s.p.color],s.cx,s.cy,height,{time:now*s.rate+s.delay,voice:speech.get(s.p.id)||0});
    }
  }
  function background(shade,pad=0,c=ctx){
    const scale=Math.max((w+pad)/(field.width*.962),(h+pad)/(field.height*.906),Math.min(h*.00192,w*.00119));
    const width=field.width*scale,height=field.height*scale;
    const x=w*.5-width*.481,y=center-height*.453;
    if(shade<1)c.drawImage(field,x,y,width,height);
    if(shade){
      c.globalAlpha=shade;
      c.drawImage(dusk,x,y,width,height);
      c.globalAlpha=1;
    }
  }
  function drawHome({p,x,y},shade,edge,door){
    if(shade<1)ctx.drawImage(home(p,false,edge,door),x-size/2,y-size/2,size*352/330,size);
    if(shade){
      ctx.globalAlpha=shade;
      ctx.drawImage(home(p,true,edge,door),x-size/2,y-size/2,size*352/330,size);
      ctx.globalAlpha=1;
    }
  }
  function doorAt(ms){
    return ms < -230||ms>285?0:ms < -120||ms>165?1:2;
  }
  function walkPath(path,step,back,time){
    const total=path.at(-1).d;
    const dist=step*total;
    const i=path.findIndex((point,j)=>j&&point.d>=dist);
    const a=path[i-1],b=path[i];
    const u=(dist-a.d)/(b.d-a.d);
    const pose={time};
    if(step>0&&step<1){
      let dx=0,dy=0;
      for(let j=1;j<path.length;j++){
        const from=path[j-1],to=path[j];
        const part=Math.min(to.d,dist+height*.32)-Math.max(from.d,dist-height*.32);
        if(part<=0)continue;
        dx+=(to.x-from.x)*part/(to.d-from.d);
        dy+=(to.y-from.y)*part/(to.d-from.d);
      }
      const norm=Math.hypot(dx,dy)*(back?-1:1);
      pose.dx=dx/norm;
      pose.dy=dy/norm;
      const stride=height*.52;
      pose.phase=(back?total-dist:dist)/stride;
      pose.reach=stride*107/(2*height);
      const mix=clamp(Math.min(dist,total-dist)/(height*.34));
      pose.weight=mix*mix*(3-2*mix);
    }
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,pose};
  }
  const panes=new Path2D('M43 160L86 180L84 200L43 183Z M43 186L83 203L82 220L43 204Z M89 182L141 202L138 219L87 202Z M87 205L137 222L134 242L86 222Z');
  function smooth(t){
    t=clamp(t);
    return t*t*(3-2*t);
  }
  function attack(trip,ms){
    const {x,y,p}=trip.to;
    const thrust=smooth((ms-1250)/200)-smooth((ms-1640)/430);
    const fall=smooth((ms-1460)/630);
    const raise=smooth((ms-820)/430)-smooth((ms-1250)/200);
    ctx.save();
    ctx.translate(x-size/2,y-size/2);
    ctx.scale(size/330,size/330);
    ctx.translate(10,-6);
    ctx.clip(panes);
    ctx.transform(1,.42,-.055,1,43,160);
    ctx.globalAlpha=smooth((ms-180)/360)*smooth((3200-ms)/450);
    ctx.save();
    ctx.translate(28-7*fall,30+fall*32);
    ctx.rotate(-fall*1.24);
    avatar(ctx,dark[p.color],0,29,54,{time:ms*.001,dx:1});
    ctx.restore();
    const killer=dark[trip.from?me.color:palette.length];
    const move=14*(1-smooth((ms-250)/620))+12*smooth((ms-2230)/560);
    const body=76+move+raise*4-thrust*8;
    avatar(ctx,killer,body,58,55,{time:ms*.001,dx:-1,armed:1});
    const hand=body-11-thrust*9+raise*3;
    const wrist=32-raise*14-thrust*3;
    ctx.save();
    ctx.translate(hand,wrist);
    ctx.rotate(.19+raise*.95-thrust*.21);
    ctx.fillStyle='#181616';
    ctx.beginPath();
    ctx.moveTo(-27.5,-1);
    ctx.lineTo(-24,-3.1);
    ctx.lineTo(-7,-3.1);
    ctx.lineTo(-7,3.2);
    ctx.lineTo(-27.5,2.2);
    ctx.fill();
    ctx.drawImage(knife,-27,-2.65,35,5.25);
    ctx.restore();
    ctx.fillStyle=killer.color;
    ctx.strokeStyle='#090909';
    ctx.lineWidth=1.9;
    limb(ctx,body-3,23,body+2-thrust*9,34-raise*5,hand,wrist,3,true);
    if(ms>=1450){
      const index=trips.indexOf(trip);
      if(struck!==index){
        struck=index;
        stab();
      }
      const age=ms-1450;
      const splash=1-(1-clamp(age/170))**3;
      ctx.globalAlpha*=1-smooth((age-260)/1130);
      ctx.translate(31,26+smooth(age/1300)*10);
      ctx.scale(splash,splash);
      ctx.drawImage(blood,-33,-28,68,56);
    }
    ctx.restore();
  }
  function camera(x,y,zoom){
    const dx=w/(2*zoom),dy=h/(2*zoom);
    ctx.translate(w/2,h/2);
    ctx.scale(zoom,zoom);
    ctx.translate(-Math.max(dx,Math.min(w-dx,x)),-Math.max(dy,Math.min(h-dy,y)));
  }
  function visits(elapsed,now){
    const trip=trips.find(t=>elapsed<t.start+t.span);
    hit=null;
    ctx.save();
    let leaving=0,entering=0,inside,actor,hidden,owner;
    function patrol(officer,ms){
      const post=officer.path.at(-1);
      const door=officer.path.at(-2);
      const rest=Math.min(ms,3600-ms);
      const ready=smooth(rest/420);
      const tap=Math.pow(.5+.5*Math.cos((ms-560)*Math.PI/260),2);
      actor={x:post.x,y:post.y,alpha:1,color:officer.color,pose:{time:now*.001,baton,ready,tap,look:4*ready}};
      const step=clamp((rest-820)/550);
      entering=doorAt(rest-820);
      if(step>0){
        owner={x:door.x,y:trip.to.y+size*.082+height+(door.y-trip.to.y-size*.082-height)*step,
          pose:{time:now*.001,dy:ms<1800?1:-1,look:-5*step,weight:Math.sin(step*Math.PI),phase:step*1.6,reach:13}};
      }
    }
    if(trip){
      const {from,path,walk,span}=trip;
      const local=elapsed-trip.start;
      inside=local-trip.enter;
      const leg=Math.min(local,span-local);
      const dt=leg-300;
      leaving=doorAt(dt);
      entering=doorAt(walk-dt);
      if(dt>0&&dt<walk){
        actor=walkPath(path,dt/walk,local>span/2,now*.001);
        actor.alpha=from?1:smooth(dt/430);
      }
      const close=trip.attack||trip.heal?smooth((leg-trip.enter)/(trip.attack?510:350)):0;
      let zoom=1+1.12*smooth(leg/480)+1.88*close;
      const focus=actor||(dt<=0?path[0]:path.at(-1));
      let x=focus.x*(1-close)+trip.to.x*close;
      let y=(focus.y-height/2)*(1-close)+trip.to.y*close;
      if(trip.cop){
        entering=0;
        if(dt>=walk)patrol(trip,inside);
        const hold=smooth((dt-walk+360)/360);
        zoom+=1.26*hold;
        x+=height*.44*hold;
        y-=height*.22*hold;
      }
      if(trip.guests){
        entering=0;
        if(dt>=walk){
          hidden=path.at(-1);
          const guest=trip.guests.find(g=>inside>=g.start&&inside<g.start+g.span);
          if(guest){
            const t=inside-guest.start;
            const leg=Math.min(t,guest.span-t);
            const move=leg-500;
            const pos=walkPath(guest.path,clamp(move/guest.walk),t>guest.span/2,now*.001);
            const pan=smooth(leg/500);
            x+=(pos.x-x)*pan;
            y+=(pos.y-height/2-y)*pan;
            if(!guest.cop)entering=doorAt(guest.walk-move);
            if(move>=0&&move<guest.walk){
              actor=pos;
              actor.color=guest.color;
              actor.alpha=smooth(move/350);
            }else if(guest.cop&&move>=guest.walk)patrol(guest,t-500-guest.walk);
          }
        }
      }
      camera(x,y,zoom);
    }
    background(1);
    if(hidden){
      const skin=dark[me.color];
      avatar(ctx,skin,hidden.x,hidden.y,height,{time:now*.001,face:skin.peek});
    }
    function house(s){
      const {p}=s;
      const door=p.fallen?2:s===trip?.from?leaving:s===trip?.to?entering:0;
      drawHome(s,1,null,door);
      if(p.fallen||p.exiled)body(s);
    }
    for(const s of seats)if(!actor||s.y+size*.43<=actor.y)house(s);
    if(owner)avatar(ctx,dark[trip.to.p.color],owner.x,owner.y,height,owner.pose);
    if(trip?.attack&&inside>=0&&inside<3400)attack(trip,inside);
    if(actor){
      const skin=dark[actor.color??(trip.from?me.color:palette.length)];
      if(actor.alpha===1)avatar(ctx,skin,actor.x,actor.y,height,actor.pose);
      else{
        const layer=visitor.getContext('2d');
        layer.clearRect(0,0,144,168);
        avatar(layer,skin,72,156,144,actor.pose);
        ctx.globalAlpha=actor.alpha;
        ctx.drawImage(visitor,actor.x-height/2,actor.y-height*156/144,height,height*168/144);
      }
      for(const s of seats)if(s.y+size*.43>actor.y)house(s);
    }
    if(trip?.heal){
      const {x,y}=trip.to;
      for(let i=0;i<11;i++){
        const age=(inside-110-(i%4)*110)/1900;
        if(age<0||age>1)continue;
        const r=size*(.075+.016*(i%3));
        ctx.globalAlpha=Math.min(1,age*8,(1-age)*3);
        ctx.drawImage(cross,x+Math.cos(i*2.4)*size*.49-r/2,y+size*(.27*Math.sin(i*2.4)-age*.77)-r/2,r,r*23/22);
      }
    }
    ctx.globalAlpha=1;
    for(const {p,x,y} of seats)label(p,x,y-size*.52,size*1.25);
    ctx.restore();
  }
  function verdict(id,ms,now){
    const {phase,span}=state;
    const target=seats.find(s=>s.p.id===id);
    const crowd=seats.filter(s=>s!==target&&!s.p.dead);
    const x=w/2,y=center+height/2;
    function walk(s,tx,ty,travel,limit,back){
      const d=Math.hypot(tx-s.cx,ty-s.cy);
      const step=clamp(travel/Math.min(d/(height*.0019),limit));
      const path=[{x:s.cx,y:s.cy,d:0},{x:tx,y:ty,d}];
      return walkPath(path,step,back,now*s.rate+s.delay);
    }
    const actors=[];
    if(phase==='verdict'){
      const victim=walk(target,x,y,ms-180,2100,false);
      actors.push({...victim,p:target.p,step:1});
      for(const s of crowd){
        actors.push({p:s.p,x:s.cx,y:s.cy,tag:s.tag,step:1,pose:{time:now*s.rate+s.delay}});
      }
      return actors;
    }
    const age=Math.min(ms,span)-1960;
    const beats=strikes(crowd.length);
    while(struck+1<beats.length&&age>=beats[struck+1]){
      struck++;
      if(age-beats[struck]<150)punch();
    }
    const doll=age>=0?fall(target,age,beats):null;
    if(doll)actors.push({p:target.p,doll:target,y:center+doll.y*height/107});
    else actors.push({p:target.p,x,y,pose:{time:now*target.rate+target.delay}});
    const half=Math.ceil(crowd.length/2);
    for(const [i,s] of crowd.entries()){
      const right=i<half;
      const count=right?half:crowd.length-half;
      const slot=right?i:crowd.length-1-i;
      const angle=(slot-(count-1)/2)*Math.min(.69,2.25/Math.max(1,count-1))-.24;
      const dx=(right?-1:1)*Math.cos(angle),dy=-Math.sin(angle)*.67;
      const r=height*(.95+count*.088);
      let actor=walk(s,x-r*dx,y-r*dy,Math.min(ms,span-ms),1700,ms>span/2);
      for(let j=right?0:1;j<beats.length;j+=2){
        if((Math.floor(count/2)+(j>>1))%count!==slot)continue;
        const t=age-beats[j];
        if(t< -285||t>285)continue;
        const kick=smooth((t+195)/125)*(1-smooth((t-70)/125));
        const extend=smooth((t+105)/105)*(1-smooth((t-28)/112));
        const point=doll?.contacts?.[j]??doll?.torso.position;
        const tx=point?.x??0,ty=point?.y??-4.5;
        const dir=right?-1:1;
        const ax=x+(tx-dir*65)*height/107;
        const ay=y+(Math.min(0,ty)-dy*15)*height/107;
        const d=Math.hypot(ax-actor.x,ay-actor.y);
        const u=smooth((285-Math.abs(t))/210);
        actor=walkPath([{x:actor.x,y:actor.y,d:0},{x:ax,y:ay,d}],u,t>0,actor.pose.time);
        const toeX=45+dir*55;
        const toeY=111+(center-actor.y)*107/height+ty;
        actor.pose.weight=(actor.pose.weight||0)*(1-kick);
        actor.pose.dx=(actor.pose.dx||0)*(1-kick)+dir*kick;
        Object.assign(actor.pose,{kick,extend,toeX,toeY});
      }
      actors.push({...actor,p:s.p,step:1,tag:s.tag});
    }
    return actors;
  }
  function pursuit(ms,now){
    const dt=Math.min(100,now-lastFrame||16);
    lastFrame=now;
    const unit=height/73;
    const lobby=state.phase==='lobby';
    const self=state.run[me.id];
    const watch=!lobby&&(!self||self.down!=null);
    const blend=lobby?1:smooth(ms/520);
    let zoom=lobby?1.28:1+1.28*blend;
    let x1=Infinity,x2=-Infinity,y1=Infinity,y2=-Infinity;
    const k=1-Math.exp(-dt/38);
    const ahead=Math.min(90,Math.max(0,now-(state.at??now)))/1000;
    const layers=[];
    let cx=0,cy=0;
    for(const s of seats){
      const {p}=s,r=state.run[p.id];
      const house=state.places[s.index];
      const base=center+house.y*unit;
      layers.push({s,x:w/2+house.x*unit,y:base,depth:base+size*.43});
      if(!r)continue;
      const vx=r.down==null?r.vx||0:0,vy=r.down==null?r.vy||0:0;
      s.rx=(s.rx??r.x)*(1-k)+(r.x+vx*ahead)*k;
      s.ry=(s.ry??r.y)*(1-k)+(r.y+vy*ahead)*k;
      const x=w/2+s.rx*unit,y=center+s.ry*unit;
      if(watch&&r.down==null){
        x1=Math.min(x1,s.rx);
        x2=Math.max(x2,s.rx);
        y1=Math.min(y1,s.ry);
        y2=Math.max(y2,s.ry);
      }
      if(p===me){
        cx=x-w/2;
        cy=y-center;
      }
      const age=r.down==null?-1:ms-r.down-149;
      if(age>=0){
        if(!dolls.has(p.id))stab();
        fall(s,0);
      }
      s.vx=(s.vx||0)*(1-k)+vx*k;
      s.vy=(s.vy||0)*(1-k)+vy*k;
      const d=Math.hypot(s.vx,s.vy);
      s.stride=(s.stride||0)+d*dt/(1000*38);
      const pose={time:now*s.rate+s.delay,weight:clamp(d/140),dx:d?s.vx/d:0,dy:d?s.vy/d:0,phase:s.stride,reach:28};
      pose.voice=speech.get(p.id)||0;
      layers.push({s,x,y,r,pose,age,depth:y+height/2});
    }
    if(lobby)layers.push({x:w/2-103*unit,y:center,depth:center+height*.85*(147/139-.62)});
    else if(dolls.size){
      let advanced=0;
      for(const {s,age} of layers){
        if(!(age>=0))continue;
        const doll=dolls.get(s.p.id);
        const before=doll.steps;
        doll.steps+=advanced;
        simulate(engine,dolls,doll,Math.min(2400,age));
        advanced=doll.steps-before;
      }
    }
    if(watch&&x1<=x2){
      const x=(x1+x2)/2,y=(y1+y2)/2;
      const fit=Math.min(2.28,w*.91/((x2-x1)*unit+size*1.15),h*.84/((y2-y1)*unit+height+font*2));
      view??=self?{x:self.x,y:self.y,zoom:2.28}:{x,y,zoom:fit};
      const pan=1-Math.exp(-dt/125);
      view.x+=(x-view.x)*pan;
      view.y+=(y-view.y)*pan;
      view.zoom+=(fit-view.zoom)*pan;
      cx=view.x*unit;
      cy=view.y*unit;
      zoom=1+(view.zoom-1)*blend;
    }
    const left=w/2+cx*blend,top=center+cy*blend;
    function prop(c,s,x,y,near){
      if(s)c.drawImage(home(s.p,false,near?'white':null,0),x-size/2,y-size/2,size*352/330,size);
      else{
        const a=height*.85;
        c.drawImage(near?canEdge:can,x-a*.5,y-a*.62,a,a*147/139);
      }
    }
    if(lobby){
      nearby.length=0;
      const mx=(backdrop.width-canvas.width)/2,my=(backdrop.height-canvas.height)/2;
      const scale=dpr*zoom;
      if(backdrop.x===undefined||Math.abs(left-backdrop.x)*scale>mx||Math.abs(top-backdrop.y)*scale>my){
        backdrop.x=left;
        backdrop.y=top;
        const b=backdrop.getContext('2d');
        b.setTransform(scale,0,0,scale,backdrop.width/2-left*scale,backdrop.height/2-top*scale);
        background(0,Math.max(0,1500*unit-h*(1-1/zoom)),b);
        for(const o of layers)if(!o.r)prop(b,o.s,o.x,o.y,false);
      }
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(backdrop,(backdrop.x-left)*scale-mx,(backdrop.y-top)*scale-my);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(w/2,center);
    ctx.scale(zoom,zoom);
    ctx.translate(-left,-top);
    if(!lobby){
      const pad=watch?Math.max(0,2*Math.abs(cx)*blend+w/zoom-w,2*Math.abs(cy)*blend+h/zoom-h):0;
      background(0,pad);
    }
    const visible=layers.filter(o=>!o.r&&!lobby||
      Math.abs(o.x-left)<w/(2*zoom)+size&&Math.abs(o.y-top)<h/(2*zoom)+size);
    visible.sort((a,b)=>a.depth-b.depth);
    for(const {s,x,y,r,pose,age,depth} of visible){
      if(lobby&&!r){
        const dx=x-left,dy=y-top;
        const near=Math.hypot(dx,dy)<(s?169:124)*unit;
        if(near)nearby.push({panel:s?'hall':'paintPot',x:w/2+dx*zoom,y:center+dy*zoom,r:Math.max(24,(s?size*.48:height*.39)*zoom)});
        const pad=s?size*.56:height*.55;
        if(near||visible.some(o=>o.r&&o.depth<depth&&Math.abs(o.x-x)<pad+size*.55&&Math.abs(o.y-y)<pad+height)){
          prop(ctx,s,x,y,near);
        }
        continue;
      }
      const {p}=s;
      if(!r){
        ctx.drawImage(home(p,false,null,p.fallen?2:0),x-size/2,y-size/2,size*352/330,size);
        if(p.fallen||p.exiled)body(s);
      }else if(age>=0){
        body(s);
        if(age<730){
          const scale=height*(.4+smooth(age/120));
          ctx.globalAlpha=1-smooth((age-180)/550);
          ctx.drawImage(blood,x-scale/2,y-scale*.45,scale,scale*.83);
          ctx.globalAlpha=1;
        }
      }else{
        if(r.knife){
          const t=ms-r.swing;
          const delta=r.aim-(s.aim??r.aim);
          s.aim=(s.aim??r.aim)+Math.atan2(Math.sin(delta),Math.cos(delta))*k;
          const side=Math.cos(s.aim)<0?-1:1;
          const cut=smooth((t-70)/158);
          const arc=-smooth(t/70)+2*cut-smooth((t-228)/167);
          s.arc=arc+((s.arc??arc)-arc)*Math.exp(-dt/16);
          const angle=s.aim+side*s.arc*1.04;
          const reach=24+6*Math.sin(Math.PI*cut)-4*(smooth(t/70)-cut);
          ctx.save();
          ctx.translate(x,y);
          ctx.scale(-side*height/107,height/107);
          pose.dx=-Math.abs(pose.dx);
          pose.armed=1;
          avatar(ctx,skins[p.color],0,53.5,107,pose);
          const hx=-10-side*Math.cos(angle)*reach,hy=-12+Math.sin(angle)*reach;
          ctx.fillStyle=skins[p.color].color;
          ctx.strokeStyle='#070707';
          ctx.lineWidth=4;
          limb(ctx,-11,-15,(hx-14)/2,hy*.5,hx,hy,6,true);
          ctx.translate(hx,hy);
          ctx.rotate(Math.atan2(-Math.sin(angle),side*Math.cos(angle)));
          ctx.drawImage(knife,-62,-5.7,76,11.4);
          ctx.restore();
        }else avatar(ctx,skins[p.color],x,y+height/2,height,pose);
        label(p,x,y-height*.5-font*.68,size);
      }
    }
    ctx.restore();
  }
  function draw(elapsed,now=elapsed){
    if(!loaded||!state)return;
    if(w!==canvas.clientWidth||h!==canvas.clientHeight)layout();
    if(!w||!h)return;
    const {phase,span,action,votes,result}=state;
    if(state.run){
      duration=undefined;
      if(badge.hidden!==(phase==='lobby'))badge.hidden=phase==='lobby';
      if(phase==='lobby'&&!dirty&&seats.length>=8&&now-lastFrame<32&&seats.every(s=>{
        const r=state.run[s.p.id];
        return !r.vx&&!r.vy&&Math.abs(s.rx-r.x)<.1&&Math.abs(s.ry-r.y)<.1;
      }))return;
      pursuit(elapsed+(result?.at||0),now);
      dirty=false;
      return;
    }
    const victims=result?.victims;
    const length=phase==='dawn'&&victims?.length?span/victims.length:0;
    const index=length?Math.min(victims.length-1,Math.floor(elapsed/length)):0;
    const scene=length?seats.find(s=>s.p.id===victims[index]):null;
    const ms=elapsed-index*length;
    const voted=phase==='reveal';
    const kicking=phase==='kick';
    const out=(phase==='verdict'||kicking)&&result.id;
    const cardMs=scene?ms-3500:elapsed;
    let focus=cardMs>=0?scene:null;
    if(phase==='intro')focus=seats.find(s=>s.p===me);
    if(voted)focus=seats.find(s=>s.p.id===result.id);
    const mayor=phase==='verdict'&&state.day===1&&state.mayor&&seats.find(s=>s.p.id===state.mayor);
    const show=!!scene||!!focus||!!mayor;
    const hide=show||kicking||phase==='out'&&state.day===1;
    if(badge.hidden!==hide)badge.hidden=hide;
    if(dirty){
      if(phase==='visit')duration=trips.length?trips.at(-1).start+trips.at(-1).span:span;
      else if(phase==='in'||phase==='out')duration=300+Math.max(0,...seats.map(s=>s.p.dead?0:s.walk));
      else duration=undefined;
    }
    if(done){
      if(!dirty&&phase!=='out')return;
      elapsed=duration;
    }else if(duration!=null&&elapsed>=duration){
      done=true;
      send({type:'arrived',phase,day:state.day});
    }
    if(phase==='visit'){
      if(dirty||trips.length)visits(elapsed,now);
      dirty=false;
      return;
    }
    const going=phase==='in',leaving=phase==='out',night=phase==='night';
    const moving=going||leaving;
    const still=!night&&!moving&&!out&&!show;
    if(!dirty&&(night||still)){
      if(still)idle(now);
      return;
    }
    const t=clamp(elapsed/(duration||span));
    const shade=night?1:going?t:leaving&&state.day>1?1-t:0;
    if(scene&&ms>=1100)fall(scene,Math.min(2400,ms-1100));
    const actors=out?verdict(out,elapsed,now):[];
    if(voted&&dirty)fall(focus);
    const pull=smooth((cardMs-2650)/350);
    const blend=kicking?smooth(elapsed/500):voted?1-pull:smooth(cardMs/500)*(1-pull);
    if(focus||kicking){
      let x=w/2,y=center;
      if(voted||scene&&focus){
        const {torso,head}=dolls.get(focus.p.id);
        const pan=voted?smooth(elapsed/500):1;
        x+=(torso.position.x*.8+head.position.x*.2)*height/107*pan;
        y+=(torso.position.y*.8+head.position.y*.2)*height/107*pan;
      }else if(focus){
        x=focus.cx;
        y=focus.cy-height*.5;
      }
      const zoom=2.4;
      ctx.save();
      ctx.translate((w/2-x*zoom)*blend,(h/2-y*zoom)*blend);
      ctx.scale(1+(zoom-1)*blend,1+(zoom-1)*blend);
    }
    background(shade);
    let selection;
    hit=null;
    for(const s of seats){
      const {p,x,y}=s;
      const travel=going?s.walk-elapsed:elapsed-300;
      const step=moving&&!done?clamp(travel/s.walk):going?0:1;
      const fallen=p.fallen&&(!victims||victims.indexOf(p.id)<index);
      const door=s===scene?doorAt(Math.min(ms-300,0)):fallen?2:moving&&!p.dead?doorAt(travel):0;
      const chosen=night?action===p.id:state.vote===p.id;
      const edge=target(p)?(chosen?'#ff3e47':state.vote?null:'#4bff4e'):null;
      if(moving){
        actors.push({house:s,y:y+size*.43,door,step,fallen});
        if(step>0&&!p.dead){
          const actor=walkPath(s.path,step,going,now*s.rate+s.delay);
          actors.push({...actor,p,step,tag:s.tag});
        }
        continue;
      }
      drawHome(s,shade,edge,door);
      if(p.dead||p.id===out||night){
        label(p,x,y-size*.52,size*1.25,p.dead?skins[p.color].dead:skins[p.color].face);
      }
      if(p.dead&&p.id!==out){
        if(fallen||p.exiled&&s!==focus)body(s);
        continue;
      }
      if(phase==='vote'||phase==='verdict'){
        ctx.save();
        ctx.translate(x-size*.165,y-size*.235);
        ctx.transform(1,.37,-.5,.88,0,0);
        ctx.font='900 '+size*.24+'px system-ui,"Noto Sans CJK KR",sans-serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#fff';ctx.fillText(Math.floor(votes[p.id]||0),0,0,size*.316);
        ctx.restore();
      }
      if(night){
        if(chosen)ability(x,y-size*.215,Math.max(25,size*.365),state.kill?'impostor':state.role);
      }else if(still){
        label(p,s.tag,s.cy-height-font*.68,nameWidth);
      }else if(!out){
        actors.push({p,x:s.cx,y:s.cy,pose:{time:now*s.rate+s.delay},step,tag:s.tag});
      }
      if(menu===p.id&&target(p))selection=s;
    }
    actors.sort((a,b)=>focus&&(Number(a.p===focus.p)-Number(b.p===focus.p))||a.y-b.y);
    for(const a of actors){
      if(a.house){
        const {p,x,y}=a.house;
        drawHome(a.house,shade,null,a.door);
        if(p.dead||going&&a.step===0)label(p,x,y-size*.52,size*1.25,p.dead?skins[p.color].dead:skins[p.color].face);
        if(a.fallen||p.exiled)body(a.house);
        continue;
      }
      const {x,y,p,step}=a;
      const front=p===focus?.p;
      if(front)reveal(focus,cardMs,1-pull);
      if(a.doll)body(a.doll);
      else avatar(ctx,shade>.5?dark[p.color]:skins[p.color],x,y,height,a.pose);
      if(step>.77&&p.id!==out){
        if(kicking)ctx.globalAlpha=1-smooth(Math.min(elapsed,span-elapsed)/360);
        else if(front)ctx.globalAlpha=1-blend;
        label(p,step===1?a.tag:x,y-height-font*.68,nameWidth);
        ctx.globalAlpha=1;
      }
    }
    if(scene||voted){
      if(focus)reveal(focus,cardMs,1-pull);
      body(scene||focus,scene?ms:3500);
    }
    if(focus||kicking)ctx.restore();
    if(mayor)reveal(mayor,elapsed,smooth((span-elapsed)/300));
    if(selection)panel(selection,night);
    if(still)idle(now);
    dirty=false;
  }
  return {
    async portrait(canvas,color,dead){
      await ready;
      canvas.width=43;
      canvas.height=30;
      canvas.getContext('2d').drawImage(dead?skins[color].dead:skins[color].face,0,0);
    },
    result(face,icon,p,won){
      const skin=skins[p.color];
      face.width=52;
      face.height=39;
      const c=face.getContext('2d');
      c.drawImage(skin.body,-19,-1);
      if(!won)c.drawImage(skin.sad,5,2);
      icon.width=icon.height=76;
      const job=icon.getContext('2d');
      job.translate(38,38);
      jobIcon(job,p.role);
    },
    get duration(){return duration;},
    update(msg,changed){
      if(changed||msg.vote||state?.action!==msg.action){menu=null;hit=null;}
      if(changed){done=false;struck=-1;view=null;}
      const first=!state||changed&&(msg.phase==='lobby'||msg.day===1&&msg.phase==='out');
      state=msg;
      if(first){dolls.clear();engine=null;seats=[];circle=[];nearby.length=0;}
      if(first&&loaded&&msg.phase!=='lobby')drawRoles();
      me=msg.players.find(p=>p.id===msg.id);
      if(first||seats.length!==msg.players.length||changed&&msg.phase==='visit')layout();
      else seats.forEach((s,i)=>s.p=msg.players[i]);
      dirty=true;
    },
    clear(){dolls.clear();engine=null;state=me=menu=hit=null;seats=[];circle=[];trips=[];duration=undefined;done=false;},
    draw
  };
}

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const port = Number(process.env.PORT || 8080);
const rooms = new Map();
let nextPlayerId = 1;
const codeChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function createCode(){let code;do{code=Array.from({length:6},()=>codeChars[crypto.randomInt(codeChars.length)]).join('')}while(rooms.has(code));return code;}
function sendJson(res,status,data){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});res.end(body);}
function freeColor(room,preferred){
  const used=new Set([...room.players.values()].map(p=>p.color));
  if(Number.isInteger(preferred)&&preferred>=0&&preferred<16&&!used.has(preferred))return preferred;
  for(let color=0;color<16;color++)if(!used.has(color))return color;
}
function sendFrame(socket,payload,opcode=1){if(!socket||socket.destroyed)return;const data=Buffer.isBuffer(payload)?payload:Buffer.from(payload);let header;if(data.length<126)header=Buffer.from([0x80|opcode,data.length]);else if(data.length<65536){header=Buffer.alloc(4);header[0]=0x80|opcode;header[1]=126;header.writeUInt16BE(data.length,2);}else{header=Buffer.alloc(10);header[0]=0x80|opcode;header[1]=127;header.writeBigUInt64BE(BigInt(data.length),2);}socket.write(Buffer.concat([header,data]));}
function sendObject(socket,value){sendFrame(socket,JSON.stringify(value));}
function sanitizeNickname(value){const text=String(value||'').replace(/[\r\n\t]/g,' ').replace(/\s+/g,' ').trim().slice(0,12);return text||'이름없음';}

function createRoom(code){
  return {code,phase:'lobby',players:new Map(),ownerId:null,settings:{doctor:1,watcher:0,illusion:0,police:0,rogue:0,spy:0,random:0,impostor:1,seconds:180,night:30}};
}

function enemy(p){
  return p.role==='impostor'||p.role==='spy'||p.role==='rogue';
}

function watching(p){
  return p.role==='watcher'||p.role==='spy';
}

function police(p){
  return p.role==='police'||p.role==='rogue';
}

function nightPeers(p,other){
  return p.dead?other.dead:!other.dead&&enemy(p)&&enemy(other);
}

function living(room){
  return room.seats.filter(p=>!p.dead);
}

function tally(players,field,mayor){
  const counts={};
  for(const p of players){
    if(p[field])counts[p[field]]=(counts[p[field]]||0)+(p.id===mayor?1.5:1);
  }
  return counts;
}

function leader(counts){
  const list=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  return list.length&&list[0][1]!==list[1]?.[1]?list[0][0]:null;
}

function publish(room,only){
  const lobby=room.phase==='lobby';
  const players=(lobby?[...room.players.values()]:room.seats).map(p=>({
    id:p.id,nickname:p.nickname,bot:!!p.bot,mic:p.mic,color:p.color,dead:!!p.dead,fallen:p.fallen,exiled:p.exiled,
    ...(room.phase==='end'?{role:p.role}:{})
  }));
  if(lobby&&room.places?.length!==players.length){
    room.places=places(players.length);
    const old=room.run||{};
    room.run={};
    for(const [i,{id}] of players.entries()){
      const p=room.players.get(id);
      if(old[id])room.run[id]=old[id];
      else{
        p.dx=p.dy=0;
        for(let j=0;j<16;j++){
          const a=(i+j)*5*Math.PI/8;
          const x=i?171*Math.cos(a):0,y=i?171*Math.sin(a):0;
          if(j===15||Object.values(room.run).every(b=>Math.hypot(x-b.x,y-b.y)>55)){
            room.run[id]={x,y};
            break;
          }
        }
      }
    }
    if(!room.botTimer&&Object.keys(old).length){
      room.tick=Date.now();
      room.botTimer=setTimeout(()=>run(room),40);
    }
  }
  const team=room.seats?.filter(p=>enemy(p)).map(p=>p.id);
  const packet={
    type:'village',phase:room.phase,players,places:room.places,run:room.run,ownerId:room.ownerId,settings:room.settings,
    roles:lobby?undefined:room.roles,
    day:room.day,mayor:room.mayor,elapsed:lobby?0:Date.now()-room.start,span:room.span,result:room.result,
    votes:room.phase==='vote'?tally(living(room),'vote',room.mayor):room.votes
  };
  for(const p of only?[only]:room.players.values()){
    if(p.bot)continue;
    const mates=enemy(p)&&!(room.day===1&&(room.phase==='out'||room.phase==='intro'))?team:undefined;
    const fake=p.fake&&!p.dead&&room.phase!=='end';
    const role=fake?p.fake:p.role;
    const slot=fake?p.mask:p.slot;
    sendObject(p.socket,{...packet,id:p.id,role,slot,mates,vote:p.vote,action:p.action,kill:p.kill,lastTarget:room.phase==='night'?p.lastTarget:undefined,visit:p.visit});
  }
}

function places(n){
  const rx=590,ry=310;
  const side=n>14?3:2;
  const top=Math.ceil(n/2)-side,bottom=n-top-side*2;
  const offset=n<6||(n>=11?top:n)%2?0:.5;
  return Array.from({length:n},(_,i)=>{
    const angle=-Math.PI/2+(i+offset)*Math.PI*2/n;
    const a=angle+.135*Math.sin(2*angle);
    const ring=n===10?angle+.18*Math.sin(2*angle):a;
    let x=rx*Math.cos(ring),y=ry*Math.sin(ring);
    if(n>=11){
      const j=(i+Math.floor(top/2))%n;
      if(j<top||j>=top+side&&j<n-side){
        const up=j<top;
        const count=up?top:bottom;
        const t=up?j:n-side-1-j;
        x=rx*((t+1)*2/(count+1)-1);
        y=(up?-1:1)*ry*Math.sqrt(1-(side===3?.78:1.1)*(x/rx)**2);
      }else{
        const right=j<top+side;
        y=((right?j-top:n-1-j)-(side-1)/2)*ry*.73;
        x=(right?1:-1)*rx*(1-(side===3?.01:.045)*(y/ry)**2);
      }
    }
    return {x,y,angle:a};
  });
}

function chase(room){
  room.run={};
  for(const [i,p] of room.seats.entries()){
    if(p.dead)continue;
    const {angle}=room.places[i];
    const x=280*Math.cos(angle),y=146*Math.sin(angle)+10;
    room.run[p.id]={x,y,knife:enemy(p),aim:Math.atan2(-y,-x),swing:-1000};
    p.dx=p.dy=0;
  }
  phase(room,'chase',1000000);
  room.tick=room.start;
  room.botTimer=setTimeout(()=>run(room),40);
}

function swing(room,p,angle){
  const a=room.run[p.id];
  a.swing=Date.now()-room.start;
  a.aim=angle;
  for(const other of living(room)){
    const b=room.run[other.id];
    if(b.knife)continue;
    const x=b.x-a.x,y=b.y-a.y;
    const d=Math.hypot(x,y);
    if(d<=96&&(d<22||x*Math.cos(angle)+y*Math.sin(angle)>=d*.48)){
      other.dead=true;
      b.down=a.swing;
    }
  }
}

function run(room){
  const now=Date.now(),dt=Math.min(100,now-room.tick)/1000;
  room.tick=now;
  const lobby=room.phase==='lobby';
  const alive=lobby?[...room.players.values()]:living(room);
  const updates=lobby?{}:room.run;
  for(const p of alive){
    if(p.dead)continue;
    const a=room.run[p.id];
    if(p.bot&&!lobby){
      let near=Infinity,target;
      for(const q of alive){
        const b=room.run[q.id];
        if(q.dead||a.knife===b.knife)continue;
        const dist=Math.hypot(b.x-a.x,b.y-a.y);
        if(dist<near){near=dist;target=b;}
      }
      if(!target)continue;
      let angle=Math.atan2(target.y-a.y,target.x-a.x);
      if(a.knife&&near<85&&now-room.start-a.swing>520)swing(room,p,angle);
      if(!a.knife){
        angle+=Math.PI;
        if(Math.hypot(a.x,a.y)>685)angle=Math.atan2(-a.y,-a.x)+1.36;
      }
      for(const house of room.places){
        const x=house.x-a.x,y=house.y-a.y;
        if(Math.hypot(x,y)>132||x*Math.cos(angle)+y*Math.sin(angle)<=0)continue;
        const cross=x*Math.sin(angle)-y*Math.cos(angle);
        if(Math.abs(cross)<82)angle=Math.atan2(y,x)+(cross>=0?1:-1)*1.6;
      }
      p.dx=Math.cos(angle);
      p.dy=Math.sin(angle);
    }
    if(a.knife&&(p.dx||p.dy)&&now-room.start-a.swing>395)a.aim=Math.atan2(p.dy,p.dx);
    const step=(a.knife?231:220)*dt;
    const x0=a.x,y0=a.y;
    a.x+=p.dx*step;
    a.y+=p.dy*step;
    for(const house of room.places){
      const x=a.x-house.x,y=a.y-house.y,d=Math.hypot(x,y);
      if(d<78){
        a.x=house.x+(d?78*x/d:78);
        a.y=house.y+(d?78*y/d:0);
      }
    }
    const scale=Math.max(1,Math.hypot(a.x,a.y)/750);
    a.x/=scale;
    a.y/=scale;
    const dx=a.x-x0,dy=a.y-y0;
    if(lobby&&(dx||dy||a.vx||a.vy))updates[p.id]=a;
    const moving=dt&&Math.hypot(dx,dy)<=step+.001;
    a.vx=moving?Math.round(dx/dt):0;
    a.vy=moving?Math.round(dy/dt):0;
  }
  if(!lobby){
    const left=living(room);
    const enemies=left.filter(p=>enemy(p)).length;
    if(!enemies||enemies===left.length)return phase(room,'end',4500,{winner:enemies?'임포스터':'시민'});
  }
  if(!lobby||Object.keys(updates).length){
    const frame=Buffer.from(JSON.stringify({type:'run',run:updates}));
    for(const p of room.players.values())if(!p.bot)sendFrame(p.socket,frame);
  }
  room.botTimer=lobby&&!alive.some(p=>p.dx||p.dy)?null:setTimeout(()=>run(room),40);
}

function finish(room,next){
  const alive=living(room);
  const enemies=alive.filter(p=>enemy(p)).length;
  const citizens=alive.length-enemies;
  if(citizens&&enemies>=citizens){
    if(['dawn','reveal','verdict','vote'].includes(room.phase))return chase(room);
    return next();
  }
  if(!enemies||!citizens){
    phase(room,'end',4500,{winner:enemies?'임포스터':'시민'});
  }else next();
}

function chooseBots(room){
  const alive=living(room);
  const key=room.phase==='vote'?'vote':'action';
  for(const bot of alive){
    if(!bot.bot||bot[key]||key==='action'&&(bot.fake||bot.role)==='citizen')continue;
    if(key==='action'&&enemy(bot))bot.kill=bot.role==='impostor'||crypto.randomInt(2)===1;
    const targets=alive.filter(p=>p!==bot&&(key==='vote'||bot.kill||p.id!==bot.lastTarget)&&
      (key==='action'&&!bot.kill&&watching(bot)||!enemy(bot)||!enemy(p)));
    if(targets.length)bot[key]=targets[crypto.randomInt(targets.length)].id;
  }
}

function phase(room,name,span=0,result){
  clearTimeout(room.timer);
  clearTimeout(room.botTimer);
  room.botTimer=null;
  if(name==='end'&&room.run)result.at=Date.now()-room.start;
  room.phase=name;
  room.start=Date.now();
  room.span=span;
  room.result=result;
  const moving=name==='out'||name==='in'||name==='visit';
  room.waiting=moving?new Set([...room.players.values()].filter(p=>!p.bot)):null;
  if(name!=='verdict')room.votes=null;
  if(name==='lobby'){
    room.seats=null;
    room.mayor=undefined;
    room.places=room.run=undefined;
    room.day=0;
    for(const p of room.players.values())Object.assign(p,{dead:false,fallen:undefined,exiled:undefined,role:null,fake:null,mask:null,slot:null,vote:null,action:null,kill:false,lastTarget:undefined,visit:undefined});
  }
  if(name==='out'){
    room.run=undefined;
    room.day++;
    if(room.day===1)room.places=places(room.seats.length);
  }
  if(name==='vote'||name==='night'){
    for(const p of room.seats){p.vote=null;p.action=null;p.kill=false;}
    room.botTimer=setTimeout(()=>{
      chooseBots(room);
      checkTime(room);
    },4000);
  }
  if(name!=='visit'&&(moving||span))room.timer=setTimeout(()=>advance(room),moving?120000:span);
  publish(room);
}

function checkTime(room,only){
  const vote=room.phase==='vote';
  const elapsed=Date.now()-room.start;
  if(room.span-elapsed>5000&&living(room).every(p=>vote?p.vote:(p.fake||p.role)==='citizen'||p.action)){
    clearTimeout(room.timer);
    room.span=elapsed+5000;
    room.timer=setTimeout(()=>advance(room),5000);
    only=null;
  }
  publish(room,only);
}

function advance(room){
  const alive=living(room);
  const vote=()=>phase(room,'vote',room.settings.seconds*1000);
  switch(room.phase){
    case 'out':{
      if(room.day===1)return phase(room,'intro',3000);
      const count=room.result?.victims.length||0;
      return phase(room,'dawn',count?count*6500:2400,room.result);
    }
    case 'intro':return vote();
    case 'dawn':return finish(room,vote);
    case 'vote':{
      room.votes=tally(alive,'vote',room.mayor);
      const top=leader(room.votes);
      const id=top==='skip'?null:top;
      if(room.day===1)room.mayor=id;
      return phase(room,'verdict',2350,{id:room.day===1?null:id});
    }
    case 'verdict':{
      const out=alive.find(p=>p.id===room.result.id);
      if(!out)return finish(room,()=>phase(room,'in'));
      return phase(room,'kick',6300,{id:out.id});
    }
    case 'kick':{
      const out=room.seats.find(p=>p.id===room.result.id);
      out.dead=true;
      out.exiled=true;
      return phase(room,'reveal',3000,{id:out.id,role:out.role});
    }
    case 'reveal':return finish(room,()=>phase(room,'in'));
    case 'in':return phase(room,'night',room.settings.night*1000);
    case 'night':{
      const cops=alive.filter(p=>p.action&&!p.kill&&police(p));
      const blocks=tally(cops,'action');
      for(const p of alive)if(blocks[p.id]&&(p.kill||!police(p)))p.action=null;
      const killers=alive.filter(p=>p.action&&p.kill);
      const attacks=tally(killers,'action');
      for(const p of alive){
        if(attacks[p.id]&&!police(p)&&!p.kill)p.action=null;
      }
      const doctors=alive.filter(p=>p.action&&p.role==='doctor');
      const heals=new Set(doctors.map(p=>p.action));
      const guests=[...cops,...killers,...doctors,...alive.filter(p=>p.action&&p.role==='illusion')];
      const counts=tally(guests.filter(p=>p.fake!=='watcher'),'action');
      for(const p of alive){
        const job=p.fake||p.role;
        p.lastTarget=!p.kill&&(job==='doctor'||job==='police'||job==='rogue')?p.action:null;
        p.visit={
          count:counts[p.id]||0,
          cops:blocks[p.id]||0,
          attacks:attacks[p.id]||0,
          healed:heals.has(p.id),
          saved:!!p.action&&(p.fake==='doctor'?!!crypto.randomInt(2):p.role==='doctor'&&!!attacks[p.action])
        };
        if(p.fake==='watcher'&&p.action){
          const others=alive.filter(v=>v!==p&&v.id!==p.action&&v.action!==p.action);
          p.visit.colors=others.length?[others[crypto.randomInt(others.length)].color]:[];
        }else if(watching(p)&&!p.kill&&p.action){
          p.visit.colors=guests.filter(v=>v.action===p.action).map(v=>v.color);
          p.visit.patrol=blocks[p.action]||0;
        }
      }
      return phase(room,'visit',alive.some(p=>p.action)?4000:500);
    }
    case 'visit':{
      const victims=[];
      for(const p of alive){
        if(p.visit.attacks&&!p.visit.healed){
          p.dead=true;
          p.fallen=p.role;
          victims.push(p.id);
        }
      }
      for(const p of room.seats){
        p.action=null;
        p.kill=false;
        p.visit=undefined;
      }
      return phase(room,'out',0,{victims});
    }
    case 'chase':return phase(room,'end',4500,{winner:'시민'});
    case 'end':return phase(room,'lobby',0);
  }
}

function removeClient(client){
  if(client.removed)return;
  client.removed=true;
  const room=rooms.get(client.code);
  room.players.delete(client.id);
  const host=[...room.players.values()].find(p=>!p.bot);
  if(!host){
    clearTimeout(room.timer);
    clearTimeout(room.botTimer);
    rooms.delete(client.code);
    return;
  }
  if(room.ownerId===client.id)room.ownerId=host.id;
  if(room.phase==='lobby')return publish(room);
  client.dead=true;
  if(room.phase==='chase'){
    delete room.run[client.id];
    return;
  }
  for(const p of room.seats){
    if(p.action===client.id)p.action=null;
  }
  if(['end','verdict','reveal','kick','dawn'].includes(room.phase))return publish(room);
  room.waiting?.delete(client);
  finish(room,()=>{
    if(room.waiting?.size===0)return advance(room);
    if(room.phase==='vote'||room.phase==='night')return checkTime(room);
    publish(room);
  });
}

function solo(room,p){
  const seats=room.seats||[...room.players.values()];
  return room.ownerId===p.id&&seats.every(v=>v===p||v.bot);
}

function handleMessage(p,text){
  let msg;
  try{msg=JSON.parse(text);}catch{return;}
  const room=rooms.get(p.code);
  if(!room||!msg||p.removed)return;
  const {players,settings}=room;
  if(msg.type==='arrived'){
    if(room.waiting&&msg.phase===room.phase&&msg.day===room.day){
      room.waiting.delete(p);
      if(!room.waiting.size)advance(room);
    }
    return;
  }
  const target=players.get(msg.id);
  if(msg.type==='mic'&&!p.mic){
    p.mic=true;
    return publish(room);
  }
  if(msg.type==='voiceSignal'){
    const peer=players.get(msg.to);
    if(!peer||!!p.dead!==!!peer.dead)return;
    if(room.phase==='night'&&!nightPeers(p,peer))return;
    if(!peer.bot&&peer!==p&&msg.signal)sendObject(peer.socket,{type:'voiceSignal',from:p.id,signal:msg.signal});
    return;
  }
  if(msg.type==='chat'){
    const night=room.phase==='night';
    if(!night&&room.phase!=='lobby'&&room.phase!=='vote')return;
    if(night&&!p.dead&&!enemy(p))return;
    const body=String(msg.body||'').trim().slice(0,120);
    if(!body)return;
    const line={type:'chat',id:p.id,dead:!!p.dead,name:p.nickname,color:p.color,mayor:p.id===room.mayor,body};
    for(const peer of players.values()){
      if(peer.bot||p.dead&&!peer.dead)continue;
      if(night&&!nightPeers(p,peer))continue;
      sendObject(peer.socket,line);
    }
    return;
  }
  if(msg.type==='move'&&(room.phase==='lobby'||room.phase==='chase')&&!p.dead){
    if(!Number.isFinite(msg.x)||!Number.isFinite(msg.y))return;
    const length=Math.max(1,Math.hypot(msg.x,msg.y));
    p.dx=msg.x/length;
    p.dy=msg.y/length;
    if(!room.botTimer){
      room.tick=Date.now();
      room.botTimer=setTimeout(()=>run(room),40);
    }
    return;
  }
  if(room.phase==='end'&&msg.type==='lobby')return phase(room,'lobby');
  if(room.phase!=='lobby'){
    if(msg.type==='testRoles'&&solo(room,p)){
      const jobs=room.seats.filter(v=>v.bot).map(v=>({name:v.nickname,role:v.role}));
      return sendObject(p.socket,{type:'testRoles',jobs});
    }
    if(msg.type==='testSkip'&&solo(room,p)&&msg.day===room.day&&msg.phase===room.phase){
      if(room.phase==='vote'||room.phase==='night'){
        chooseBots(room);
        advance(room);
      }
      return;
    }
    if(room.phase==='chase'){
      if(p.dead||Date.now()>=room.start+room.span)return;
      if(msg.type==='swing'&&enemy(p)&&Number.isFinite(msg.angle))swing(room,p,msg.angle);
      return;
    }
    if(p.dead||Date.now()>=room.start+room.span)return;
    if(room.phase==='vote'&&msg.type==='vote'&&!p.vote){
      if(msg.id!=='skip'&&(!target||target.dead))return;
      p.vote=msg.id;
      checkTime(room);
    }
    if(room.phase==='night'&&msg.type==='action'&&target&&!target.dead&&target!==p&&(p.fake||p.role)!=='citizen'){
      const kill=p.role==='impostor'||msg.kill===true;
      if(kill&&!enemy(p)||!kill&&target.id===p.lastTarget)return;
      p.kill=kill;
      p.action=target.id;
      checkTime(room,p);
    }
    return;
  }
  if(msg.type==='color'){
    if(Number.isInteger(msg.color)&&freeColor(room,msg.color)===msg.color)p.color=msg.color;
    return publish(room,p.color===msg.color?null:p);
  }
  if(room.ownerId!==p.id)return;
  switch(msg.type){
    case 'addBot':{
      if(players.size>=14)return;
      const id='B'+nextPlayerId++;
      let n=1;
      while([...players.values()].some(b=>b.nickname==='봇 '+n))n++;
      players.set(id,{id,bot:true,nickname:'봇 '+n,color:freeColor(room)});
      break;
    }
    case 'removeBot':
      if(target?.bot)players.delete(target.id);
      break;
    case 'adjust':{
      const {key,step}=msg;
      if(!['doctor','watcher','illusion','spy','police','rogue','random','impostor','seconds','night'].includes(key)||![1,-1].includes(step))return;
      const [min,max,delta]=key==='seconds'||key==='night'?[10,300,10]:key==='impostor'||key==='spy'||key==='rogue'?[0,6,1]:[0,13,1];
      settings[key]=Math.max(min,Math.min(max,settings[key]+step*delta));
      break;
    }
    case 'auto':
      settings.watcher=settings.illusion=settings.spy=settings.police=settings.rogue=0;
      settings.doctor=1;
      settings.random=0;
      settings.impostor=Math.max(1,Math.floor(players.size/4));
      break;
    case 'start':{
      const n=players.size;
      const {impostor,doctor,random,watcher,illusion,spy,police,rogue}=settings;
      const red=impostor+spy+rogue;
      const spare=n-doctor-watcher-illusion-police-random-red;
      const error=n<3?'최소 3명':
        !red?'임포스터 최소 1명':
        red*2>=n?'임포스터 인원 초과':
        spare<0?'역할 수 초과':'';
      if(error)return sendObject(p.socket,{type:'notice',body:error});
      room.day=0;
      room.seats=[...players.values()];
      const active=['doctor','watcher','police'];
      const pools={random:[...active,'illusion'],randomImpostor:['spy','rogue']};
      room.roles=[
        ...Array(doctor).fill('doctor'),
        ...Array(illusion).fill('illusion'),
        ...Array(random).fill('random'),
        ...Array(spare).fill('citizen'),
        ...Array(impostor).fill('randomImpostor'),
        ...Array(watcher).fill('watcher'),
        ...Array(spy).fill('spy'),
        ...Array(police).fill('police'),
        ...Array(rogue).fill('rogue')
      ];
      const slots=room.roles.map((_,i)=>i);
      for(const seat of room.seats){
        seat.slot=slots.splice(crypto.randomInt(slots.length),1)[0];
        const job=room.roles[seat.slot],pool=pools[job];
        seat.role=pool?pool[crypto.randomInt(pool.length)]:job;
      }
      const testRole=solo(room,p)&&msg.role;
      if(testRole){
        let other=room.seats.find(v=>v.role===testRole);
        if(!other){
          const pool=testRole==='impostor'||pools.randomImpostor.includes(testRole)?'randomImpostor':'random';
          if(testRole==='impostor'||pools[pool].includes(testRole)){
            other=room.seats.find(v=>room.roles[v.slot]===pool);
            if(other)other.role=testRole;
          }
        }
        if(other&&other!==p){
          [p.slot,other.slot]=[other.slot,p.slot];
          [p.role,other.role]=[other.role,p.role];
        }
      }
      const options=room.seats.filter(p=>active.includes(p.role));
      if(!options.length){
        const seat=room.seats.find(v=>room.roles[v.slot]==='random'&&!(v===p&&testRole==='illusion'));
        if(seat){
          seat.role=active[crypto.randomInt(active.length)];
          options.push(seat);
        }
      }
      const plain=room.seats.find(p=>p.role==='citizen');
      for(const p of room.seats){
        if(p.role!=='illusion')continue;
        const mask=options.length?options[crypto.randomInt(options.length)]:plain;
        p.mask=mask?.slot??-1;
        p.fake=mask?.role||'doctor';
      }
      return phase(room,'out');
    }
    default:return;
  }
  publish(room);
}
function readFrames(client,chunk){client.buffer=Buffer.concat([client.buffer,chunk]);while(client.buffer.length>=2){const b0=client.buffer[0],b1=client.buffer[1],opcode=b0&15,masked=(b1&128)!==0;let length=b1&127,offset=2;if(length===126){if(client.buffer.length<4)return;length=client.buffer.readUInt16BE(2);offset=4;}else if(length===127){if(client.buffer.length<10)return;const n=client.buffer.readBigUInt64BE(2);if(n>1048576n){client.socket.destroy();return;}length=Number(n);offset=10;}if(!masked){client.socket.destroy();return;}if(client.buffer.length<offset+4+length)return;const mask=client.buffer.subarray(offset,offset+4);offset+=4;const payload=Buffer.from(client.buffer.subarray(offset,offset+length));for(let i=0;i<payload.length;i++)payload[i]^=mask[i%4];client.buffer=client.buffer.subarray(offset+length);if(opcode===8){client.socket.end();removeClient(client);return;}if(opcode===9){sendFrame(client.socket,payload,10);continue;}if(opcode===1)handleMessage(client,payload.toString('utf8'));}}
function readBody(req,res,callback){let body='';req.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy();});req.on('end',()=>{try{callback(body?JSON.parse(body):{});}catch{sendJson(res,400,{error:'요청 형식이 올바르지 않습니다.'});}});}
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&['/chase.mp3','/kick1.mp3','/kick2.mp3','/kick3.mp3','/weasel.mp3','/builder.mp3','/crusade.mp3','/snitch.mp3','/stab.mp3','/MAIN.mp3','/Door.mp3','/Pencil.mp3','/Click.mp3','/WalkHard.mp3','/WalkGrass.mp3','/Kill.mp3','/Success.mp3','/Trash.mp3','/ButtonClick.mp3','/gongseubgyeongbo.mp3','/GTADeath.mp3','/Locked.mp3','/Countdown.mp3','/Crush.mp3','/Vote.mp3','/Shocked.mp3','/Mafia.mp3','/MafiaWin.mp3','/InnocentWin.mp3','/Shocked1.mp3','/Conan.mp3','/PageFlip.mp3','/Found.mp3','/Ding.mp3','/Drip.mp3','/Wrong.mp3','/small-water-drop.mp3','/electric-shock.mp3','/wire-connect.mp3'].includes(url.pathname)){const file=path.join(__dirname,url.pathname.slice(1));fs.stat(file,(err,stat)=>{if(err)return sendJson(res,404,{error:'파일을 찾을 수 없습니다.'});const range=req.headers.range;if(range){const match=/bytes=(\d*)-(\d*)/.exec(range);if(match){const start=match[1]?Number(match[1]):0;const end=match[2]?Math.min(Number(match[2]),stat.size-1):stat.size-1;if(start<=end&&end<stat.size){res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${stat.size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res);return;}}}res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':stat.size,'Accept-Ranges':'bytes'});fs.createReadStream(file).pipe(res);});return;}if(req.method==='GET'&&['/matter.min.js','/village.js','/village.css','/square.js','/editor','/editor.html','/editor.js','/editor.css','/editor-missions.js','/missions/blocks.js','/map-data.js','/map-images.js','/mission-data.js','/game.js','/media.js','/mission-art.js','/missions.js','/missions/bin.js','/missions/paint.js','/missions/wire.js','/missions/fountain.js','/missions/mop.js','/world.js','/settings.js','/game.css','/settings.css'].includes(url.pathname)){const name=url.pathname==='/editor'?'editor.html':url.pathname.slice(1);fs.readFile(path.join(__dirname,name),(err,data)=>{if(err)return sendJson(res,404,{error:'파일을 찾을 수 없습니다.'});res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(data);});return;}if(req.method==='GET'&&url.pathname==='/health')return sendJson(res,200,{ok:true,rooms:rooms.size});if(req.method==='POST'&&url.pathname==='/api/rooms/create')return readBody(req,res,()=>{const code=createCode();rooms.set(code,createRoom(code));sendJson(res,201,{code});});if(req.method==='POST'&&url.pathname==='/api/rooms/join')return readBody(req,res,data=>{const code=String(data.code||'').trim().toUpperCase(),room=rooms.get(code);if(!/^[A-Z0-9]{6}$/.test(code)||!room)return sendJson(res,404,{error:'코드에 맞는 방이 없습니다.'});if(room.phase!=='lobby')return sendJson(res,409,{error:'이미 게임이 시작되었습니다.'});if(room.players.size>=14)return sendJson(res,409,{error:'방 인원이 가득 찼습니다.'});sendJson(res,200,{code});});
  if(req.method==='GET'&&['/hourglass.webp','/knife.webp','/blood.webp','/field.webp','/roles.webp','/options.webp','/houses.webp','/villager.webp','/action.webp'].includes(url.pathname)){
    res.writeHead(200,{'Content-Type':'image/webp'});
    fs.createReadStream(path.join(__dirname,url.pathname.slice(1))).pipe(res);
    return;
  }
  if(req.method==='GET'&&['/baton.png','/illusion.png','/watcher.png','/watch-face.png','/paint-can.png','/mayor.png','/crown.png','/clue.png','/clue-shirt.png','/clue-glass.png','/clue-items.png','/clue-board.png','/clue-page.png','/clue-close.png','/clue-blood.png','/blood-kit.png','/clue-marker.png','/clue-wallet.png','/clue-screw.png','/clue-pin.png','/clue-footprint.png','/clue-shoes.png','/mission-paintings.png','/mission-board.png','/mission-easel.png','/mission-canvas.png','/mission-fountain-effects.png','/mission-wiring.png','/mission-electric-panel.png','/mission-mop-kit.png','/mission-mop-station.png','/electro-skeleton.png','/electro-ash.png'].includes(url.pathname)){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,url.pathname.slice(1))).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/rich-decor.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,'rich-decor.png')).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/medical-decor.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,'medical-decor.png')).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/vote-scene.jpg'){
    res.writeHead(200,{'Content-Type':'image/jpeg'});
    fs.createReadStream(path.join(__dirname,'vote-scene.jpg')).pipe(res);return;
  }
  if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){fs.readFile(path.join(__dirname,'index.html'),(err,data)=>{if(err)return sendJson(res,500,{error:'게임 파일을 열지 못했습니다.'});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);});return;}sendJson(res,404,{error:'요청한 경로를 찾을 수 없습니다.'});});

server.on('upgrade',(req,socket)=>{const url=new URL(req.url,'http://localhost'),code=String(url.searchParams.get('code')||'').toUpperCase(),room=rooms.get(code),key=req.headers['sec-websocket-key'];if(url.pathname!=='/ws'||!room||room.phase!=='lobby'||room.players.size>=14||!key){socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');return;}const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');socket.setNoDelay(true);const id='P'+String(nextPlayerId++).padStart(3,'0');
  const nickname=sanitizeNickname(url.searchParams.get('nickname'));
  const color=freeColor(room,Number(url.searchParams.get('color')));
  const client={id,code,socket,nickname,color,buffer:Buffer.alloc(0)};
  room.players.set(id,client);
  if(!room.ownerId)room.ownerId=id;
  publish(room);
  socket.on('data',chunk=>readFrames(client,chunk));
  socket.on('close',()=>removeClient(client));
  socket.on('end',()=>removeClient(client));
  socket.on('error',()=>removeClient(client));
});
server.listen(port,'0.0.0.0',()=>{console.log('Among Us host is running. Keep this window open.');console.log(`On this computer: http://localhost:${port}`);for(const group of Object.values(os.networkInterfaces()))for(const info of group||[])if(info.family==='IPv4'&&!info.internal)console.log(`On the same Wi-Fi/LAN: http://${info.address}:${port}`);console.log('For internet players, forward TCP port '+port+' on your router.');});

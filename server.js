'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const mapData = require('./map-data.js');
const PORT = Number(process.env.PORT || 8080);
const rooms = new Map();
const bins=mapData.props.filter(obj=>obj.bin!==undefined).sort((a,b)=>a.bin-b.bin).map(obj=>({x:obj.x,y:obj.y}));
const paintings=mapData.props.filter(obj=>obj.painting!==undefined).sort((a,b)=>a.painting-b.painting).map(obj=>({x:obj.x,y:obj.mount.y+14}));
const easel=mapData.props.find(obj=>obj.paintingStation);
const fountains=mapData.props.filter(obj=>obj.fountain!==undefined).map(obj=>({x:obj.x,y:obj.y}));
const wiring=mapData.edges.flatMap(edge=>edge.decor||[]).filter(obj=>obj.wiring!==undefined).map(obj=>({x:obj.x,y:obj.y+obj.h/2}));
const wiringBase=bins.length+paintings.length+2;
const mopStation=mapData.props.find(obj=>obj.mopStation);
const missions=[...bins,easel,...paintings,{...fountains[0],sites:fountains},...wiring,mopStation];
let nextPlayerId = 1;
const SPAWNS = [{"x":330,"y":245},{"x":470,"y":245},{"x":610,"y":245},{"x":750,"y":245},{"x":330,"y":315},{"x":470,"y":315},{"x":610,"y":315},{"x":750,"y":315},{"x":330,"y":485},{"x":470,"y":485},{"x":610,"y":485},{"x":750,"y":485},{"x":330,"y":570},{"x":470,"y":570},{"x":610,"y":570},{"x":750,"y":570}];
const matchSpawns = [{"x":2043,"y":1535},{"x":2193,"y":1535},{"x":2343,"y":1535},{"x":2493,"y":1535},{"x":2043,"y":1625},{"x":2193,"y":1625},{"x":2343,"y":1625},{"x":2493,"y":1625},{"x":2043,"y":1975},{"x":2193,"y":1975},{"x":2343,"y":1975},{"x":2493,"y":1975},{"x":2043,"y":2065},{"x":2193,"y":2065},{"x":2343,"y":2065},{"x":2493,"y":2065}];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function createCode(){let code;do{code=Array.from({length:6},()=>CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('')}while(rooms.has(code));return code;}
function sendJson(res,status,data){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});res.end(body);}
function freeColor(room,preferred){
  const used=new Set([...room.players.values()].map(p=>p.state.color));
  if(Number.isInteger(preferred)&&preferred>=0&&preferred<16&&!used.has(preferred))return preferred;
  for(let color=0;color<16;color++)if(!used.has(color))return color;
}
function playerList(room,reveal=false){return [...room.players.values()].map(client=>({...client.state,...(reveal?{role:client.role,job:client.job}:{})}));}
function roomPacket(room){return {type:'players',phase:room.phase,players:playerList(room),settings:{...room.settings},ownerId:room.ownerId};}
function sendFrame(socket,payload,opcode=1){if(!socket||socket.destroyed)return;const data=Buffer.isBuffer(payload)?payload:Buffer.from(payload);let header;if(data.length<126)header=Buffer.from([0x80|opcode,data.length]);else if(data.length<65536){header=Buffer.alloc(4);header[0]=0x80|opcode;header[1]=126;header.writeUInt16BE(data.length,2);}else{header=Buffer.alloc(10);header[0]=0x80|opcode;header[1]=127;header.writeBigUInt64BE(BigInt(data.length),2);}socket.write(Buffer.concat([header,data]));}
function sendObject(socket,value){sendFrame(socket,JSON.stringify(value));}
function broadcast(room){
  if(!room||!room.players.size)return;
  const packet=roomPacket(room);
  const all=JSON.stringify({...packet,players:playerList(room,true)});
  const alive=packet.players.some(p=>p.dead)?JSON.stringify({...packet,players:packet.players.filter(p=>!p.dead)}):JSON.stringify(packet);
  for(const client of room.players.values())sendFrame(client.socket,client.state.dead?all:alive);
}
function removeClient(client){
  if(client.removed)return;
  client.removed=true;
  const room=rooms.get(client.code);
  if(!room)return;
  room.players.delete(client.id);
  const humans=[...room.players.values()].filter(p=>!p.bot);
  if(!humans.length){
    room.meeting=null;room.winner=null;
    clearInterval(room.botTimer);
    rooms.delete(client.code);return;
  }
  if(room.ownerId===client.id)room.ownerId=humans[0].id;
  broadcast(room);
  checkWinner(room);
}
function clamp(value,min,max,fallback){const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;}
function sanitizeNickname(value){const text=String(value||'').replace(/[\r\n\t]/g,' ').replace(/\s+/g,' ').trim().slice(0,12);return text||'이름없음';}
const walls=mapData.edges.map(({x,y,side})=>side==='north'?[x,y,x+mapData.tile,y]:side==='south'?[x,y+mapData.tile,x+mapData.tile,y+mapData.tile]:side==='west'?[x,y,x,y+mapData.tile]:[x+mapData.tile,y,x+mapData.tile,y+mapData.tile]);
function wallCross(ax,ay,bx,by,[x,y,endX,endY]){
  if(x===endX){
    if((ax<x)===(bx<x))return false;
    const point=ay+(by-ay)*(x-ax)/(bx-ax);
    return point>=y&&point<=endY;
  }
  if((ay<y)===(by<y))return false;
  const point=ax+(bx-ax)*(y-ay)/(by-ay);
  return point>=x&&point<=endX;
}
function wallBetween(ax,ay,bx,by){
  return walls.some(line=>wallCross(ax,ay,bx,by,line));
}
const botMap=mapData.grid.flatMap((row,y)=>row.map((tile,x)=>{
  if(!tile)return '0';
  let mask=0;
  for(const [i,dx,dy] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]]){
    if(mapData.grid[y+dy]?.[x+dx]&&!wallBetween((x+.5)*mapData.tile,(y+.5)*mapData.tile,(x+dx+.5)*mapData.tile,(y+dy+.5)*mapData.tile))mask|=1<<i;
  }
  return mask.toString(16);
})).join('');
const voteCenter={x:2268,y:1820};
const revealMs=1000;
function tellRoom(room,packet){
  for(const p of room.players.values())if(!p.bot)sendObject(p.socket,packet);
}
function resetRound(room){
  clearInterval(room.botTimer);
  room.botTimer=null;room.meeting=null;room.winner=null;
  room.phase='lobby';room.emergencyUntil=0;room.tasks=0;room.completed=0;room.bodies=null;
  for(const p of room.players.values()){
    Object.assign(p.state,p.lobbySpawn,{dead:false,ready:!!p.bot,frame:0,facing:1});
    p.role=null;p.job=null;p.tasks=[];p.done.clear();p.mission=null;p.killAt=0;p.step=0;p.path=null;p.work=0;p.evidence=null;
  }
  const players=playerList(room);
  for(const p of room.players.values()){
    if(!p.bot)sendObject(p.socket,{type:'roundEnded',spawn:p.lobbySpawn,players,ownerId:room.ownerId});
  }
}
function checkWinner(room,delay=0){
  if(room.phase!=='match'||room.meeting||room.winner)return;
  const live=[...room.players.values()].filter(p=>!p.state.dead);
  const mafia=live.filter(p=>p.role==='mafia').length;
  if(mafia&&mafia<live.length-mafia)return;
  const winner=mafia?'mafia':'citizen';
  room.winner=winner;
  setTimeout(()=>{
    if(room.winner!==winner)return;
    const players=[...room.players.values()].map(p=>({...p.state,role:p.role}));
    for(const p of room.players.values()){
      if(!p.bot)sendObject(p.socket,{type:'winner',winner,players,award:winner==='mafia'&&p.role==='mafia'?1:0});
    }
    setTimeout(()=>{if(room.winner===winner)resetRound(room);},7800);
  },delay);
}
function randomSpawns(){
  const spawns=matchSpawns.slice();
  for(let i=spawns.length-1;i>0;i--){
    const j=crypto.randomInt(i+1);
    [spawns[i],spawns[j]]=[spawns[j],spawns[i]];
  }
  return spawns;
}
function startMeeting(room){
  const living=[...room.players.values()].filter(p=>!p.state.dead);
  const reporter=room.meeting?.reporter||null;
  const discussMs=room.settings.mafia.discussionTime*1000;
  const voteMs=room.settings.mafia.voteTime*1000;
  const meeting={stage:'discussion',reporter,voters:living.map(p=>p.id),votes:new Map(),end:Date.now()+discussMs+voteMs};
  room.meeting=meeting;
  const rx=Math.max(153,living.length*12),ry=Math.max(139,living.length*10);
  living.forEach((p,i)=>{
    const angle=-Math.PI/2+i*2*Math.PI/living.length;
    Object.assign(p.state,{x:Math.round(voteCenter.x+rx*Math.cos(angle)),y:Math.round(voteCenter.y+ry*Math.sin(angle)),frame:0,facing:Math.cos(angle)>=0?1:-1});
  });
  for(const p of room.players.values()){p.mission=null;p.path=null;p.work=0;}
  const players=living.map(p=>({...p.state}));
  tellRoom(room,{type:'meetingStart',players,discussMs,voteMs,reporter});
  setTimeout(()=>{
    if(room.meeting!==meeting)return;
    meeting.stage='vote';
    tellRoom(room,{type:'meetingVote',remaining:Math.max(0,meeting.end-Date.now())});
    meeting.timer=setTimeout(()=>revealVotes(room,meeting),Math.max(0,meeting.end-Date.now()));
    for(const bot of living.filter(p=>p.bot)){
      setTimeout(()=>{
        if(room.meeting!==meeting||meeting.stage!=='vote')return;
        const targets=meeting.voters.filter(id=>id!==bot.id&&room.players.has(id));
        if(targets.length)castVote(room,bot,targets[crypto.randomInt(targets.length)]);
      },950+crypto.randomInt(2600));
    }
  },discussMs);
}
function castVote(room,client,id){
  const m=room.meeting,target=room.players.get(id);
  const validTarget=id==='skip'||target&&!target.state.dead&&m?.voters.includes(id);
  if(!m||m.stage!=='vote'||Date.now()>=m.end||client.state.dead||
    !m.voters.includes(client.id)||m.votes.has(client.id)||client.id===id||!validTarget)return;
  m.votes.set(client.id,id);
  tellRoom(room,{type:'meetingVoted',id:client.id});
  if(m.end-Date.now()>5000&&m.voters.every(id=>!room.players.has(id)||m.votes.has(id))){
    clearTimeout(m.timer);
    m.end=Date.now()+5000;
    tellRoom(room,{type:'meetingShort',remaining:5000});
    m.timer=setTimeout(()=>revealVotes(room,m),5000);
  }
}
function revealVotes(room,m){
  if(room.meeting!==m||m.stage!=='vote')return;
  m.stage='reveal';
  const votes=m.voters.filter(id=>m.votes.has(id)&&room.players.has(id)&&(m.votes.get(id)==='skip'||room.players.has(m.votes.get(id)))).map(id=>[id,m.votes.get(id)]);
  const counts=new Map();
  for(const [,id] of votes)counts.set(id,(counts.get(id)||0)+1);
  const top=Math.max(0,...counts.values());
  const tied=[...counts].filter(p=>p[1]===top);
  const winner=tied.length===1?tied[0][0]:null;
  const target=winner&&winner!=='skip'?room.players.get(winner):null;
  tellRoom(room,{type:'meetingReveal',votes,interval:revealMs});
  setTimeout(()=>{
    if(room.meeting!==m)return;
    const victim=target&&room.players.has(target.id)?target:null;
    if(victim){victim.state.dead=true;victim.mission=null;}
    const out=victim?{...victim.state,mafia:victim.role==='mafia'}:null;
    tellRoom(room,{type:'meetingResult',out});
    setTimeout(()=>{
      if(room.meeting!==m)return;
      const spawns=randomSpawns();
      let n=0;
      const cooldown=room.settings.mafia.cooldown*500,readyAt=Date.now()+cooldown;
      for(const p of room.players.values()){
        Object.assign(p.state,spawns[n++],{frame:0});
        p.path=null;p.work=0;
        if(p.role==='mafia'&&!p.state.dead)p.killAt=readyAt;
      }
      room.meeting=null;
      const players=playerList(room),alive=players.filter(p=>!p.dead);
      for(const p of room.players.values()){
        if(!p.bot)sendObject(p.socket,{type:'meetingResume',spawn:{x:p.state.x,y:p.state.y},players:p.state.dead?playerList(room,true):alive,cooldown:p.role==='mafia'&&!p.state.dead?cooldown:0});
      }
      checkWinner(room,520);
    },out?7500:5350);
  },votes.length*revealMs+3000);
}
function electrocute(room,client){
  const {x,y,color,facing,frame,hatIndex,pet}=client.state;
  client.state.dead=true;client.mission=null;
  room.bodies.set(client.id,{x,y,color});
  tellRoom(room,{type:'electro',id:client.id,x,y,color,facing,frame,hatIndex,pet});
  broadcast(room);checkWinner(room,1600);
}
function botRoute(s,target){
  const cell=(x,y)=>Math.floor(y/mapData.tile)*mapData.grid[0].length+Math.floor(x/mapData.tile);
  const start=cell(s.x,s.y),end=cell(target.x,target.y),queue=[start],seen=new Map([[start,-1]]);
  const dirs=[-mapData.grid[0].length,1,mapData.grid[0].length,-1];
  for(let i=0;i<queue.length&&!seen.has(end);i++){
    const key=queue[i],mask=parseInt(botMap[key],16);
    for(let d=0;d<4;d++){
      const next=key+dirs[d];
      if(!(mask&(1<<d))||seen.has(next))continue;
      seen.set(next,key);queue.push(next);
    }
  }
  if(!seen.has(end))return [];
  const path=[];
  for(let key=end;key!==start;key=seen.get(key))path.push({x:key%mapData.grid[0].length*mapData.tile+mapData.tile/2,y:Math.floor(key/mapData.grid[0].length)*mapData.tile+mapData.tile/2});
  return path.reverse();
}
function tickBots(room){
  if(room.phase!=='match'||room.meeting||room.winner||Date.now()<room.botsAt)return;
  let changed=false;
  for(const bot of room.players.values()){
    if(!bot.bot||bot.state.dead)continue;
    const s=bot.state;
    const id=bot.tasks.find(id=>!bot.done.has(id));
    const bin=missions[id];
    if(bin&&Math.hypot(s.x-bin.x,s.y-bin.y)<106&&!wallBetween(s.x,s.y,bin.x,bin.y)){
      changed=changed||s.frame!==0;s.frame=0;
      if(++bot.work===8){
        bot.work=0;bot.path=null;
        bot.done.add(id);room.completed++;
        tellRoom(room,{type:'missionProgress',id,player:bot.id,value:room.completed/room.tasks});
        if(id>=wiringBase&&id<wiringBase+wiring.length&&crypto.randomInt(10)===0)electrocute(room,bot);
      }
      continue;
    }
    bot.work=0;
    if(!bot.path?.length)bot.path=botRoute(s,bin||matchSpawns[crypto.randomInt(matchSpawns.length)]);
    const next=bot.path[0];
    if(!next)continue;
    const dx=next.x-s.x,dy=next.y-s.y,dist=Math.hypot(dx,dy);
    const share=Math.min(1,35/(dist||1));
    s.x+=dx*share;s.y+=dy*share;
    if(dx)s.facing=dx<0?1:-1;
    s.frame=(s.frame+1)%4;
    if(share===1)bot.path.shift();
    changed=true;
  }
  if(changed)broadcast(room);
}
function handleMessage(client,text){let msg;try{msg=JSON.parse(text);}catch{return;}const room=rooms.get(client.code);if(!room)return;
  if(msg.type==='color'){
    const {color}=msg;
    if(room.phase!=='lobby'||!Number.isInteger(color)||color<0||color>=16)return;
    if([...room.players.values()].some(p=>p!==client&&p.state.color===color))return;
    client.state.color=color;
    broadcast(room);
    return;
  }
  if(msg.type==='addBot'){
    if(room.phase!=='lobby'||room.ownerId!==client.id||room.players.size>=16)return;
    const spawn=SPAWNS[room.nextSpawn++%SPAWNS.length],id='B'+nextPlayerId++;
    const n=[...room.players.values()].filter(p=>p.bot).length+1;
    const bot={id,bot:true,lobbySpawn:spawn,state:{id,nickname:'봇 '+n,...spawn,facing:1,frame:0,hatIndex:-1,pet:-1,color:freeColor(room),ready:true}};
    room.players.set(id,bot);
    broadcast(room);
    return;
  }
  if(msg.type==='endRound'){
    if(room.phase==='match'&&room.ownerId===client.id)resetRound(room);
    return;
  }
  if(msg.type==='vote'){castVote(room,client,msg.id);return;}
  if(msg.type==='voiceSignal'){
    const target=room.players.get(msg.to);
    if(target&&!target.bot&&target.id!==client.id&&msg.signal&&typeof msg.signal==='object')sendObject(target.socket,{type:'voiceSignal',from:client.id,signal:msg.signal});
    return;
  }
  if(room.meeting||room.winner)return;
  if(msg.type==='investigate'){
    const target=room.players.get(msg.id);
    if(room.phase!=='match'||client.job!=='detective'||client.state.dead||!target||target===client||!Number.isInteger(msg.clue)||client.evidence.has(msg.clue))return;
    const count=Math.min(4,(client.evidence.get(target.id)||0)+1);
    client.evidence.set(msg.clue,true);client.evidence.set(target.id,count);
    sendObject(client.socket,{type:'investigationResult',id:target.id,count,role:count===4?target.role:null,job:count===4?target.job:null});
    return;
  }
  if(msg.type==='ready'){if(room.phase!=='lobby'||room.ownerId===client.id)return;client.state.ready=msg.ready===true;broadcast(room);return;}if(msg.type==='start'){if(room.players.size<4||room.phase!=='lobby'||room.ownerId!==client.id||room.settings.mode!=='mafia'||[...room.players.values()].some(p=>p.id!==room.ownerId&&!p.state.ready))return;room.phase='match';room.bodies=new Map();let i=0;for(const p of room.players.values()){const spawn=matchSpawns[i++];Object.assign(p.state,spawn,{frame:0});}
  const pool=[...room.players.values()];
  for(const p of pool){p.role='citizen';p.job='citizen';p.evidence=new Map();}
  const count=Math.min(room.settings.mafia.count,Math.floor((pool.length-1)/2));
  for(let n=0;n<count;n++){
    const index=crypto.randomInt(pool.length);
    pool.splice(index,1)[0].role='mafia';
  }
  const citizenPool=pool.filter(p=>p.role==='citizen');
  for(const job of ['doctor','detective','sheriff'])if(room.settings.mafia.roles[job]&&citizenPool.length)citizenPool.splice(crypto.randomInt(citizenPool.length),1)[0].job=job;
  room.tasks=0;
  room.completed=0;
  for(const p of room.players.values()){
    p.tasks=p.role==='citizen'?missions.slice(0,Math.min(room.settings.mafia.missions,missions.length)).map((_,id)=>id):[];
    p.done=new Set();
    room.tasks+=p.tasks.length;
  }
  const cooldown=room.settings.mafia.cooldown*500,readyAt=Date.now()+cooldown+2800;
  for(const p of room.players.values())if(p.role==='mafia')p.killAt=readyAt;
  const players=playerList(room);
  const allies=[...room.players.values()].filter(p=>p.role==='mafia').map(p=>p.id);
  for(const p of room.players.values()){
    sendObject(p.socket,{type:'started',role:p.role,job:p.job||'citizen',mafiaCount:count,tasks:p.tasks,allies:p.role==='mafia'?allies:undefined,phase:room.phase,spawn:{x:p.state.x,y:p.state.y},players,cooldown:p.role==='mafia'?cooldown+2800:0});
  }
  if([...room.players.values()].some(p=>p.bot)){
    room.botsAt=Date.now()+3450;
    room.botTimer=setInterval(()=>tickBots(room),250);
  }
  return;}if(msg.type==='settings'){if(room.phase!=='lobby'||room.ownerId!==client.id)return;const settings=room.settings;if(msg.speed!==undefined)settings.speed=clamp(msg.speed,87.5,350,settings.speed);if(msg.vision!==undefined)settings.vision=clamp(msg.vision,50,125,settings.vision);if(msg.interaction!==undefined)settings.interaction=clamp(msg.interaction,.5,2,settings.interaction);if(['mafia','zombie'].includes(msg.mode))settings.mode=msg.mode;if(msg.mafia&&typeof msg.mafia==='object'){const m=msg.mafia;if(m.count!==undefined)settings.mafia.count=Math.round(clamp(m.count,1,15,settings.mafia.count));if(m.missions!==undefined)settings.mafia.missions=Math.round(clamp(m.missions,1,15,settings.mafia.missions));if(m.cooldown!==undefined)settings.mafia.cooldown=Math.round(clamp(m.cooldown,5,120,settings.mafia.cooldown));if(m.discussionTime!==undefined)settings.mafia.discussionTime=Math.round(clamp(m.discussionTime,5,120,settings.mafia.discussionTime)*10)/10;if(m.voteTime!==undefined)settings.mafia.voteTime=Math.round(clamp(m.voteTime,15,120,settings.mafia.voteTime));for(const key of Object.keys(settings.mafia.roles))if(typeof m.roles?.[key]==='boolean')settings.mafia.roles[key]=m.roles[key];}for(const player of room.players.values())sendObject(player.socket,{type:'settings',settings:{...room.settings}});return;}
  if(msg.type==='missionOpen'||msg.type==='missionDrop'||msg.type==='missionClose'){
    if(room.phase!=='match'||client.role!=='citizen')return;
    if(msg.type==='missionClose'){client.mission=null;return;}
    const bin=missions[msg.id];
    const inRange=bin&&(bin.sites||[bin]).some(site=>Math.hypot(client.state.x-site.x,client.state.y-site.y)<=116*room.settings.interaction&&
      (client.state.dead||!wallBetween(client.state.x,client.state.y,site.x,site.y)));
    if(msg.type==='missionOpen'){
      const id=inRange&&client.tasks.includes(msg.id)&&!client.done.has(msg.id)?msg.id:null;
      client.mission=id===null?null:{id,count:0};
      sendObject(client.socket,{type:'missionOpen',id});
      return;
    }
    if(!inRange||client.mission?.id!==msg.id){
      client.mission=null;
      sendObject(client.socket,{type:'missionDrop',id:msg.id,count:null});
      return;
    }
    const count=++client.mission.count;
    sendObject(client.socket,{type:'missionDrop',id:msg.id,count});
      if(count===(msg.id<bins.length?5:1)){
      client.done.add(msg.id);
      client.mission=null;
      room.completed++;
      const value=room.completed/room.tasks;
      for(const p of room.players.values())sendObject(p.socket,{type:'missionProgress',id:msg.id,player:client.id,value});
      if(msg.id>=wiringBase&&msg.id<wiringBase+wiring.length&&crypto.randomInt(10)===0)electrocute(room,client);
    }
    return;
  }
  if(msg.type==='emergency'){
    const {x,y}=client.state,now=Date.now();
    if(room.phase!=='match'||client.state.dead||now<room.emergencyUntil||
      Math.hypot(x-2268,y-1847)>116*room.settings.interaction||wallBetween(x,y,2268,1847)){
      sendObject(client.socket,{type:'emergencyRejected'});
      return;
    }
    room.emergencyUntil=now+1500;
    room.bodies.clear();
    room.meeting={stage:'alert',reporter:client.id};
    const meeting=room.meeting;
    tellRoom(room,{type:'emergency',id:client.id});
    setTimeout(()=>{if(room.meeting===meeting)startMeeting(room);},2500);
    return;
  }
  if(msg.type==='report'){
    const body=room.bodies?.get(msg.id),now=Date.now();
    if(room.phase!=='match'||client.state.dead||!body||
      Math.hypot(client.state.x-body.x,client.state.y-body.y)>116*room.settings.interaction||
      wallBetween(client.state.x,client.state.y,body.x,body.y))return;
    room.emergencyUntil=now+1500;
    room.bodies.clear();
    room.meeting={stage:'alert',reporter:client.id};
    const meeting=room.meeting;
    tellRoom(room,{type:'reported',id:client.id,color:body.color});
    setTimeout(()=>{if(room.meeting===meeting)startMeeting(room);},2500);
    return;
  }
  if(msg.type==='kill'){
    const victim=room.players.get(msg.id),now=Date.now(),sheriff=client.job==='sheriff';
    if(room.phase!=='match'||(client.role!=='mafia'&&!sheriff)||client.state.dead||now<client.killAt||now<room.emergencyUntil)return;
    if(!victim||victim.state.dead||(!sheriff&&victim.role!=='citizen'))return;
    const {x,y}=victim.state,killerX=client.state.x,killerY=client.state.y;
    if(Math.hypot(killerX-x,killerY-y)>116*room.settings.interaction||wallBetween(killerX,killerY,x,y))return;
    const cooldown=room.settings.mafia.cooldown*1000;
    client.killAt=now+cooldown;
    client.step=(client.step||0)+1;
    const shotFailed=sheriff&&victim.role!=='mafia';
    if(!shotFailed)Object.assign(client.state,{x,y,frame:0});
    victim.state.dead=true;
    victim.mission=null;
    room.bodies.set(victim.id,{x,y,color:victim.state.color});
    for(const p of room.players.values()){
      sendObject(p.socket,{type:'killed',id:victim.id,killer:client.id,x,y,killerX,killerY,color:victim.state.color,pet:victim.state.pet,step:client.step,cooldown,job:sheriff?'sheriff':'mafia',shotFailed});
    }
    if(shotFailed){
      client.state.dead=true;
      client.mission=null;
      room.bodies.set(client.id,{x:killerX,y:killerY,color:client.state.color});
      for(const p of room.players.values())sendObject(p.socket,{type:'killed',id:client.id,killer:client.id,x:killerX,y:killerY,killerX,killerY,color:client.state.color,pet:client.state.pet,step:client.step,cooldown,job:'sheriff',shotFailed:true,sound:false});
    }
    broadcast(room);
    checkWinner(room);
    return;
  }
  if(msg.type!=='state'||msg.phase!==room.phase||(client.step||0)!==(msg.step||0))return;
  const s=client.state;
  const match=room.phase==='match';
  const x=clamp(msg.x,match?0:86,match?mapData.grid[0].length*mapData.tile:994,s.x);
  const y=clamp(msg.y,match?0:86,match?mapData.grid.length*mapData.tile:747,s.y);
  const facing=msg.facing===-1?-1:1;
  const frame=Number.isInteger(msg.frame)?Math.max(0,Math.min(3,msg.frame)):0;
  const hatIndex=Number.isInteger(msg.hatIndex)?Math.max(-1,Math.min(5,msg.hatIndex)):-1;
  const pet=msg.pet===0||msg.pet===1?msg.pet:-1;
  if(s.x===x&&s.y===y&&s.facing===facing&&s.frame===frame&&s.hatIndex===hatIndex&&s.pet===pet)return;
  Object.assign(s,{x,y,facing,frame,hatIndex,pet});
  if(!room.update)room.update=setTimeout(()=>{
    room.update=null;
    broadcast(room);
  },50);
}
function readFrames(client,chunk){client.buffer=Buffer.concat([client.buffer,chunk]);while(client.buffer.length>=2){const b0=client.buffer[0],b1=client.buffer[1],opcode=b0&15,masked=(b1&128)!==0;let length=b1&127,offset=2;if(length===126){if(client.buffer.length<4)return;length=client.buffer.readUInt16BE(2);offset=4;}else if(length===127){if(client.buffer.length<10)return;const n=client.buffer.readBigUInt64BE(2);if(n>1048576n){client.socket.destroy();return;}length=Number(n);offset=10;}if(!masked){client.socket.destroy();return;}if(client.buffer.length<offset+4+length)return;const mask=client.buffer.subarray(offset,offset+4);offset+=4;const payload=Buffer.from(client.buffer.subarray(offset,offset+length));for(let i=0;i<payload.length;i++)payload[i]^=mask[i%4];client.buffer=client.buffer.subarray(offset+length);if(opcode===8){client.socket.end();removeClient(client);return;}if(opcode===9){sendFrame(client.socket,payload,10);continue;}if(opcode===1)handleMessage(client,payload.toString('utf8'));}}
function readBody(req,res,callback){let body='';req.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy();});req.on('end',()=>{try{callback(body?JSON.parse(body):{});}catch{sendJson(res,400,{error:'요청 형식이 올바르지 않습니다.'});}});}
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&['/MAIN.mp3','/Door.mp3','/Pencil.mp3','/Click.mp3','/WalkHard.mp3','/WalkGrass.mp3','/Kill.mp3','/Success.mp3','/Trash.mp3','/ButtonClick.mp3','/gongseubgyeongbo.mp3','/GTADeath.mp3','/Locked.mp3','/Countdown.mp3','/Crush.mp3','/Vote.mp3','/Shocked.mp3','/Mafia.mp3','/MafiaWin.mp3','/InnocentWin.mp3','/Shocked1.mp3','/Conan.mp3','/PageFlip.mp3','/Found.mp3','/Ding.mp3','/Drip.mp3','/Wrong.mp3','/small-water-drop.mp3','/electric-shock.mp3'].includes(url.pathname)){const file=path.join(__dirname,url.pathname.slice(1));fs.stat(file,(err,stat)=>{if(err)return sendJson(res,404,{error:'파일을 찾을 수 없습니다.'});const range=req.headers.range;if(range){const match=/bytes=(\d*)-(\d*)/.exec(range);if(match){const start=match[1]?Number(match[1]):0;const end=match[2]?Math.min(Number(match[2]),stat.size-1):stat.size-1;if(start<=end&&end<stat.size){res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${stat.size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res);return;}}}res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':stat.size,'Accept-Ranges':'bytes'});fs.createReadStream(file).pipe(res);});return;}if(req.method==='GET'&&['/editor','/editor.html','/editor.js','/map-data.js','/map-images.js'].includes(url.pathname)){const name=url.pathname==='/editor'?'editor.html':url.pathname.slice(1);fs.readFile(path.join(__dirname,name),(err,data)=>{if(err)return sendJson(res,404,{error:'파일을 찾을 수 없습니다.'});res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(data);});return;}if(req.method==='GET'&&url.pathname==='/health')return sendJson(res,200,{ok:true,rooms:rooms.size});if(req.method==='POST'&&url.pathname==='/api/rooms/create')return readBody(req,res,()=>{const code=createCode();rooms.set(code,{code,phase:'lobby',players:new Map(),nextSpawn:0,createdAt:Date.now(),settings:{"speed":175,"vision":100,"interaction":1,"mode":"mafia","mafia":{"count":1,"cooldown":30,"discussionTime":14.8,"voteTime":60,"missions":11,"roles":{"doctor":false,"sheriff":false,"detective":false,"elder":false,"child":false}}},ownerId:null});sendJson(res,201,{code});});if(req.method==='POST'&&url.pathname==='/api/rooms/join')return readBody(req,res,data=>{const code=String(data.code||'').trim().toUpperCase(),room=rooms.get(code);if(!/^[A-Z0-9]{6}$/.test(code)||!room)return sendJson(res,404,{error:'코드에 맞는 방이 없습니다.'});if(room.phase!=='lobby')return sendJson(res,409,{error:'이미 게임이 시작되었습니다.'});if(room.players.size>=16)return sendJson(res,409,{error:'방 인원이 가득 찼습니다.'});sendJson(res,200,{code});});if(req.method==='GET'&&['/clue.png','/clue-shirt.png','/clue-glass.png','/clue-items.png','/clue-board.png','/clue-page.png','/clue-close.png','/clue-blood.png','/blood-kit.png','/clue-marker.png','/clue-wallet.png','/clue-screw.png','/clue-pin.png','/clue-footprint.png','/clue-shoes.png','/mission-paintings.png','/mission-board.png','/mission-easel.png','/mission-canvas.png','/mission-fountain-effects.png','/mission-wiring.png','/mission-electric-panel.png','/mission-mop-kit.png','/mission-mop-station.png','/electro-skeleton.png','/electro-ash.png'].includes(url.pathname)){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,url.pathname.slice(1))).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/rich-decor.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,'rich-decor.png')).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/medical-decor.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,'medical-decor.png')).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/vote-scene.jpg'){
    res.writeHead(200,{'Content-Type':'image/jpeg'});
    fs.createReadStream(path.join(__dirname,'vote-scene.jpg')).pipe(res);return;
  }
  if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){fs.readFile(path.join(__dirname,'index.html'),(err,data)=>{if(err)return sendJson(res,500,{error:'게임 파일을 열지 못했습니다.'});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);});return;}sendJson(res,404,{error:'요청한 경로를 찾을 수 없습니다.'});});
server.on('upgrade',(req,socket)=>{const url=new URL(req.url,'http://localhost'),code=String(url.searchParams.get('code')||'').toUpperCase(),room=rooms.get(code),key=req.headers['sec-websocket-key'];if(url.pathname!=='/ws'||!room||room.phase!=='lobby'||room.players.size>=16||!key){socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');return;}const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');socket.setNoDelay(true);const id='P'+String(nextPlayerId++).padStart(3,'0'),spawn=SPAWNS[room.nextSpawn++%SPAWNS.length],nickname=sanitizeNickname(url.searchParams.get('nickname')||''),client={id,code,socket,lobbySpawn:spawn,buffer:Buffer.alloc(0),removed:false,state:{id,nickname,x:spawn.x,y:spawn.y,facing:1,frame:0,hatIndex:-1,pet:-1,color:freeColor(room,url.searchParams.has('color')?Number(url.searchParams.get('color')):null),ready:false}},existing=playerList(room);room.players.set(id,client);if(!room.ownerId)room.ownerId=id;sendObject(socket,{type:'welcome',phase:room.phase,id,code,spawn,color:client.state.color,players:existing,settings:{...room.settings},ownerId:room.ownerId});broadcast(room);socket.on('data',chunk=>readFrames(client,chunk));socket.on('close',()=>removeClient(client));socket.on('end',()=>removeClient(client));socket.on('error',()=>removeClient(client));});
server.listen(PORT,'0.0.0.0',()=>{console.log('Among Us host is running. Keep this window open.');console.log(`On this computer: http://localhost:${PORT}`);for(const group of Object.values(os.networkInterfaces()))for(const info of group||[])if(info.family==='IPv4'&&!info.internal)console.log(`On the same Wi-Fi/LAN: http://${info.address}:${PORT}`);console.log('For internet players, forward TCP port '+PORT+' on your router.');});

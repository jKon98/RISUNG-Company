'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const PORT = Number(process.env.PORT || 8080);
const rooms = new Map();
const bins=[{"x":1333,"y":981},{"x":3083,"y":2201.04},{"x":923,"y":2273.76}];
let nextPlayerId = 1;
const SPAWNS = [{"x":330,"y":245},{"x":470,"y":245},{"x":610,"y":245},{"x":750,"y":245},{"x":330,"y":315},{"x":470,"y":315},{"x":610,"y":315},{"x":750,"y":315},{"x":330,"y":485},{"x":470,"y":485},{"x":610,"y":485},{"x":750,"y":485},{"x":330,"y":570},{"x":470,"y":570},{"x":610,"y":570},{"x":750,"y":570}];
const matchSpawns = [{"x":2043,"y":1535},{"x":2193,"y":1535},{"x":2343,"y":1535},{"x":2493,"y":1535},{"x":2043,"y":1625},{"x":2193,"y":1625},{"x":2343,"y":1625},{"x":2493,"y":1625},{"x":2043,"y":1975},{"x":2193,"y":1975},{"x":2343,"y":1975},{"x":2493,"y":1975},{"x":2043,"y":2065},{"x":2193,"y":2065},{"x":2343,"y":2065},{"x":2493,"y":2065}];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function createCode(){let code;do{code=Array.from({length:6},()=>CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('')}while(rooms.has(code));return code;}
function sendJson(res,status,data){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});res.end(body);}
function playerList(room){return [...room.players.values()].map(client=>({...client.state}));}
function roomPacket(room){return {type:'players',phase:room.phase,players:playerList(room),settings:{...room.settings},ownerId:room.ownerId};}
function sendFrame(socket,payload,opcode=1){if(socket.destroyed)return;const data=Buffer.isBuffer(payload)?payload:Buffer.from(payload);let header;if(data.length<126)header=Buffer.from([0x80|opcode,data.length]);else if(data.length<65536){header=Buffer.alloc(4);header[0]=0x80|opcode;header[1]=126;header.writeUInt16BE(data.length,2);}else{header=Buffer.alloc(10);header[0]=0x80|opcode;header[1]=127;header.writeBigUInt64BE(BigInt(data.length),2);}socket.write(Buffer.concat([header,data]));}
function sendObject(socket,value){sendFrame(socket,JSON.stringify(value));}
function broadcast(room){if(!room)return;const packet=JSON.stringify(roomPacket(room));for(const client of room.players.values())sendFrame(client.socket,packet);}
function removeClient(client){if(client.removed)return;client.removed=true;const room=rooms.get(client.code);if(!room)return;room.players.delete(client.id);if(room.players.size===0)rooms.delete(client.code);else{if(room.ownerId===client.id)room.ownerId=room.players.keys().next().value||null;broadcast(room);}}
function clamp(value,min,max,fallback){const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;}
function sanitizeNickname(value){const text=String(value||'').replace(/[\r\n\t]/g,' ').replace(/\s+/g,' ').trim().slice(0,12);return text||'이름없음';}
function handleMessage(client,text){let msg;try{msg=JSON.parse(text);}catch{return;}const room=rooms.get(client.code);if(!room)return;if(msg.type==='ready'){if(room.phase!=='lobby'||room.ownerId===client.id)return;client.state.ready=msg.ready===true;broadcast(room);return;}if(msg.type==='start'){if(room.phase!=='lobby'||room.ownerId!==client.id||room.settings.mode!=='mafia'||[...room.players.values()].some(p=>p.id!==room.ownerId&&!p.state.ready))return;room.phase='match';let i=0;for(const p of room.players.values()){const spawn=matchSpawns[i++];Object.assign(p.state,spawn,{frame:0});}
  const pool=[...room.players.values()];
  for(const p of pool)p.role='citizen';
  const count=Math.min(room.settings.mafia.count,pool.length);
  for(let n=0;n<count;n++){
    const index=crypto.randomInt(pool.length);
    pool.splice(index,1)[0].role='mafia';
  }
  room.tasks=0;
  room.completed=0;
  for(const p of room.players.values()){
    p.tasks=p.role==='citizen'?bins.slice(0,Math.min(room.settings.mafia.missions,bins.length)).map((_,id)=>id):[];
    p.done=new Set();
    room.tasks+=p.tasks.length;
  }
  const players=playerList(room);
  const allies=[...room.players.values()].filter(p=>p.role==='mafia').map(p=>p.id);
  for(const p of room.players.values()){
    sendObject(p.socket,{type:'started',role:p.role,tasks:p.tasks,allies:p.role==='mafia'?allies:undefined,phase:room.phase,spawn:{x:p.state.x,y:p.state.y},players});
  }
  return;}if(msg.type==='settings'){if(room.phase!=='lobby'||room.ownerId!==client.id)return;const settings=room.settings;if(msg.speed!==undefined)settings.speed=clamp(msg.speed,87.5,350,settings.speed);if(msg.vision!==undefined)settings.vision=clamp(msg.vision,50,125,settings.vision);if(msg.interaction!==undefined)settings.interaction=clamp(msg.interaction,.5,2,settings.interaction);if(['mafia','zombie'].includes(msg.mode))settings.mode=msg.mode;if(msg.mafia&&typeof msg.mafia==='object'){const m=msg.mafia;if(m.count!==undefined)settings.mafia.count=Math.round(clamp(m.count,1,15,settings.mafia.count));if(m.missions!==undefined)settings.mafia.missions=Math.round(clamp(m.missions,1,15,settings.mafia.missions));if(m.cooldown!==undefined)settings.mafia.cooldown=Math.round(clamp(m.cooldown,5,120,settings.mafia.cooldown));for(const key of Object.keys(settings.mafia.roles))if(typeof m.roles?.[key]==='boolean')settings.mafia.roles[key]=m.roles[key];}for(const player of room.players.values())sendObject(player.socket,{type:'settings',settings:{...room.settings}});return;}
  if(msg.type==='missionOpen'||msg.type==='missionDrop'||msg.type==='missionClose'){
    if(room.phase!=='match'||client.role!=='citizen'||client.state.dead)return;
    if(msg.type==='missionClose'){client.mission=null;return;}
    const bin=bins[msg.id];
    const inRange=bin&&Math.hypot(client.state.x-bin.x,client.state.y-bin.y)<=170*room.settings.interaction;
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
    if(count===5){
      client.done.add(msg.id);
      client.mission=null;
      room.completed++;
      const value=room.completed/room.tasks;
      for(const p of room.players.values())sendObject(p.socket,{type:'missionProgress',id:msg.id,player:client.id,value});
    }
    return;
  }
  if(msg.type==='kill'){
    const victim=room.players.get(msg.id),now=Date.now();
    if(room.phase!=='match'||client.role!=='mafia'||client.state.dead||now<client.killAt)return;
    if(!victim||victim.role!=='citizen'||victim.state.dead)return;
    const {x,y}=victim.state;
    if(Math.hypot(client.state.x-x,client.state.y-y)>170*room.settings.interaction)return;
    const cooldown=room.settings.mafia.cooldown*1000;
    client.killAt=now+cooldown;
    client.step=(client.step||0)+1;
    Object.assign(client.state,{x,y,frame:0});
    victim.state.dead=true;
    victim.mission=null;
    for(const p of room.players.values()){
      sendObject(p.socket,{type:'killed',id:victim.id,killer:client.id,x,y,step:client.step,cooldown});
    }
    broadcast(room);
    return;
  }
  if(msg.type!=='state'||msg.phase!==room.phase||client.state.dead||(client.step||0)!==(msg.step||0))return;
  const s=client.state;
  const match=room.phase==='match';
  const x=clamp(msg.x,match?0:86,match?4752:994,s.x);
  const y=clamp(msg.y,match?0:86,match?4176:747,s.y);
  const facing=msg.facing===-1?-1:1;
  const frame=Number.isInteger(msg.frame)?Math.max(0,Math.min(3,msg.frame)):0;
  const hatIndex=Number.isInteger(msg.hatIndex)?Math.max(-1,Math.min(5,msg.hatIndex)):-1;
  if(s.x===x&&s.y===y&&s.facing===facing&&s.frame===frame&&s.hatIndex===hatIndex)return;
  Object.assign(s,{x,y,facing,frame,hatIndex});
  if(!room.update)room.update=setTimeout(()=>{
    room.update=null;
    broadcast(room);
  },50);
}
function readFrames(client,chunk){client.buffer=Buffer.concat([client.buffer,chunk]);while(client.buffer.length>=2){const b0=client.buffer[0],b1=client.buffer[1],opcode=b0&15,masked=(b1&128)!==0;let length=b1&127,offset=2;if(length===126){if(client.buffer.length<4)return;length=client.buffer.readUInt16BE(2);offset=4;}else if(length===127){if(client.buffer.length<10)return;const n=client.buffer.readBigUInt64BE(2);if(n>1048576n){client.socket.destroy();return;}length=Number(n);offset=10;}if(!masked){client.socket.destroy();return;}if(client.buffer.length<offset+4+length)return;const mask=client.buffer.subarray(offset,offset+4);offset+=4;const payload=Buffer.from(client.buffer.subarray(offset,offset+length));for(let i=0;i<payload.length;i++)payload[i]^=mask[i%4];client.buffer=client.buffer.subarray(offset+length);if(opcode===8){client.socket.end();removeClient(client);return;}if(opcode===9){sendFrame(client.socket,payload,10);continue;}if(opcode===1)handleMessage(client,payload.toString('utf8'));}}
function readBody(req,res,callback){let body='';req.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy();});req.on('end',()=>{try{callback(body?JSON.parse(body):{});}catch{sendJson(res,400,{error:'요청 형식이 올바르지 않습니다.'});}});}
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&['/MAIN.mp3','/Pencil.mp3','/Click.mp3','/WalkHard.mp3','/WalkGrass.mp3'].includes(url.pathname)){const file=path.join(__dirname,url.pathname.slice(1));fs.stat(file,(err,stat)=>{if(err)return sendJson(res,404,{error:'파일을 찾을 수 없습니다.'});const range=req.headers.range;if(range){const match=/bytes=(\d*)-(\d*)/.exec(range);if(match){const start=match[1]?Number(match[1]):0;const end=match[2]?Math.min(Number(match[2]),stat.size-1):stat.size-1;if(start<=end&&end<stat.size){res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${stat.size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res);return;}}}res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':stat.size,'Accept-Ranges':'bytes'});fs.createReadStream(file).pipe(res);});return;}if(req.method==='GET'&&url.pathname==='/health')return sendJson(res,200,{ok:true,rooms:rooms.size});if(req.method==='POST'&&url.pathname==='/api/rooms/create')return readBody(req,res,()=>{const code=createCode();rooms.set(code,{code,phase:'lobby',players:new Map(),nextSpawn:0,createdAt:Date.now(),settings:{"speed":175,"vision":100,"interaction":1,"mode":"mafia","mafia":{"count":1,"cooldown":30,"missions":6,"roles":{"doctor":false,"sheriff":false,"detective":false,"elder":false,"child":false}}},ownerId:null});sendJson(res,201,{code});});if(req.method==='POST'&&url.pathname==='/api/rooms/join')return readBody(req,res,data=>{const code=String(data.code||'').trim().toUpperCase(),room=rooms.get(code);if(!/^[A-Z0-9]{6}$/.test(code)||!room)return sendJson(res,404,{error:'코드에 맞는 방이 없습니다.'});if(room.phase!=='lobby')return sendJson(res,409,{error:'이미 게임이 시작되었습니다.'});if(room.players.size>=16)return sendJson(res,409,{error:'방 인원이 가득 찼습니다.'});sendJson(res,200,{code});});if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){fs.readFile(path.join(__dirname,'index.html'),(err,data)=>{if(err)return sendJson(res,500,{error:'게임 파일을 열지 못했습니다.'});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);});return;}sendJson(res,404,{error:'요청한 경로를 찾을 수 없습니다.'});});
server.on('upgrade',(req,socket)=>{const url=new URL(req.url,'http://localhost'),code=String(url.searchParams.get('code')||'').toUpperCase(),room=rooms.get(code),key=req.headers['sec-websocket-key'];if(url.pathname!=='/ws'||!room||room.phase!=='lobby'||room.players.size>=16||!key){socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');return;}const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');socket.setNoDelay(true);const id='P'+String(nextPlayerId++).padStart(3,'0'),spawn=SPAWNS[room.nextSpawn++%SPAWNS.length],nickname=sanitizeNickname(url.searchParams.get('nickname')||''),client={id,code,socket,buffer:Buffer.alloc(0),removed:false,state:{id,nickname,x:spawn.x,y:spawn.y,facing:1,frame:0,hatIndex:-1,ready:false}},existing=playerList(room);room.players.set(id,client);if(!room.ownerId)room.ownerId=id;sendObject(socket,{type:'welcome',phase:room.phase,id,code,spawn,players:existing,settings:{...room.settings},ownerId:room.ownerId});broadcast(room);socket.on('data',chunk=>readFrames(client,chunk));socket.on('close',()=>removeClient(client));socket.on('end',()=>removeClient(client));socket.on('error',()=>removeClient(client));});
server.listen(PORT,'0.0.0.0',()=>{console.log('Among Us host is running. Keep this window open.');console.log(`On this computer: http://localhost:${PORT}`);for(const group of Object.values(os.networkInterfaces()))for(const info of group||[])if(info.family==='IPv4'&&!info.internal)console.log(`On the same Wi-Fi/LAN: http://${info.address}:${PORT}`);console.log('For internet players, forward TCP port '+PORT+' on your router.');});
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
const walls=[[2016,144,2088,144],[2016,144,2016,216],[2088,144,2160,144],[2160,144,2232,144],[2232,144,2304,144],[2304,144,2376,144],[2376,144,2448,144],[2448,144,2520,144],[2520,144,2592,144],[2592,144,2664,144],[2664,144,2736,144],[2736,144,2808,144],[2808,144,2880,144],[2880,144,2952,144],[2952,144,3024,144],[3024,144,3024,216],[144,216,216,216],[144,216,144,288],[216,216,288,216],[288,216,360,216],[360,216,432,216],[432,216,504,216],[504,216,576,216],[576,216,648,216],[648,216,720,216],[720,216,792,216],[792,216,864,216],[864,216,864,288],[2016,216,2016,288],[3024,216,3024,288],[3456,216,3528,216],[3456,216,3456,288],[3528,216,3600,216],[3600,216,3672,216],[3672,216,3744,216],[3744,216,3816,216],[3816,216,3888,216],[3888,216,3960,216],[3960,216,4032,216],[4032,216,4104,216],[4104,216,4176,216],[4176,216,4248,216],[4248,216,4248,288],[144,288,144,360],[864,288,864,360],[1872,288,1944,288],[1872,288,1872,360],[1944,288,2016,288],[3024,288,3024,360],[3456,288,3456,360],[4248,288,4248,360],[144,360,144,432],[864,360,936,360],[936,360,1008,360],[1008,360,1008,432],[1872,360,1872,432],[3024,360,3024,432],[3456,360,3456,432],[4248,360,4248,432],[144,432,144,504],[1008,432,1008,504],[1872,432,1872,504],[3024,432,3024,504],[3456,432,3456,504],[4248,432,4320,432],[4320,432,4392,432],[4392,432,4464,432],[4464,432,4536,432],[4536,432,4536,504],[144,504,144,576],[1008,504,1008,576],[1872,504,1872,576],[3024,504,3024,576],[3456,504,3456,576],[4536,504,4536,576],[144,576,144,648],[1008,576,1008,648],[1008,576,1080,576],[1080,576,1152,576],[1152,576,1224,576],[1224,576,1296,576],[1296,576,1296,648],[1728,576,1800,576],[1728,576,1728,648],[1800,576,1872,576],[3024,576,3024,648],[3456,648,3528,648],[3456,576,3456,648],[3528,648,3600,648],[4392,648,4464,648],[4464,648,4536,648],[4536,576,4536,648],[144,648,144,720],[1008,648,1008,720],[1296,648,1296,720],[1728,648,1728,720],[2808,720,2880,720],[2880,720,2952,720],[2952,720,3024,720],[3024,648,3024,720],[3600,648,3600,720],[4392,648,4392,720],[144,792,216,792],[144,720,144,792],[216,792,288,792],[1296,720,1296,792],[1728,792,1800,792],[1728,720,1728,792],[1800,792,1872,792],[2808,720,2808,792],[3600,720,3600,792],[4392,720,4392,792],[288,792,288,864],[1008,792,1008,864],[1296,792,1296,864],[1872,864,1944,864],[1872,792,1872,864],[1944,864,2016,864],[2016,864,2088,864],[2088,864,2160,864],[2160,864,2232,864],[2232,864,2304,864],[2304,864,2376,864],[2448,864,2520,864],[2520,864,2592,864],[2592,864,2664,864],[2664,864,2736,864],[2736,864,2808,864],[2808,792,2808,864],[3600,864,3672,864],[3600,792,3600,864],[3672,864,3744,864],[3744,864,3816,864],[3816,864,3888,864],[3960,864,4032,864],[4032,864,4104,864],[4104,864,4176,864],[4176,864,4248,864],[4248,864,4320,864],[4320,864,4392,864],[4392,792,4392,864],[288,936,360,936],[288,864,288,936],[360,936,432,936],[432,936,504,936],[648,936,720,936],[720,936,792,936],[792,936,864,936],[864,936,936,936],[936,936,1008,936],[1008,864,1008,936],[1296,864,1296,936],[1656,864,1728,864],[1656,864,1656,936],[1728,864,1800,864],[1800,864,1872,864],[2808,864,2880,864],[2880,864,2952,864],[2952,864,3024,864],[3024,864,3096,864],[3096,864,3096,936],[3384,864,3456,864],[3384,864,3384,936],[3456,864,3528,864],[3528,864,3600,864],[4392,864,4464,864],[4464,864,4536,864],[4536,864,4608,864],[4608,864,4680,864],[4680,864,4680,936],[504,936,504,1008],[648,936,648,1008],[1008,936,1008,1008],[1296,936,1368,936],[1368,936,1440,936],[1440,936,1512,936],[1512,936,1584,936],[1584,936,1656,936],[3096,936,3168,936],[3168,936,3240,936],[3240,936,3312,936],[3312,936,3384,936],[4680,936,4680,1008],[504,1008,504,1080],[648,1008,648,1080],[1008,1008,1008,1080],[2448,1080,2520,1080],[2520,1080,2592,1080],[2592,1080,2664,1080],[2664,1080,2736,1080],[2736,1080,2808,1080],[4680,1008,4680,1080],[504,1080,504,1152],[648,1080,648,1152],[1008,1080,1008,1152],[1296,1152,1368,1152],[1368,1152,1440,1152],[1440,1152,1512,1152],[1728,1152,1800,1152],[1800,1152,1872,1152],[1872,1152,1944,1152],[1944,1152,2016,1152],[2016,1152,2088,1152],[2088,1152,2160,1152],[2448,1080,2448,1152],[2808,1152,2880,1152],[2808,1080,2808,1152],[3096,1152,3168,1152],[3456,1152,3528,1152],[3528,1152,3600,1152],[3600,1152,3672,1152],[3672,1152,3744,1152],[3744,1152,3816,1152],[3816,1152,3888,1152],[3888,1152,3960,1152],[3960,1152,4032,1152],[4032,1152,4104,1152],[4104,1152,4176,1152],[4176,1152,4248,1152],[4248,1152,4320,1152],[4320,1152,4392,1152],[4392,1152,4464,1152],[4680,1080,4680,1152],[504,1152,504,1224],[648,1152,648,1224],[1008,1152,1008,1224],[1296,1152,1296,1224],[1512,1152,1512,1224],[1584,1152,1656,1152],[1656,1152,1656,1224],[1728,1152,1728,1224],[2160,1152,2160,1224],[2448,1152,2448,1224],[2880,1152,2880,1224],[3096,1152,3096,1224],[3168,1152,3168,1224],[3456,1152,3456,1224],[4464,1152,4464,1224],[4536,1224,4608,1224],[4608,1224,4680,1224],[4680,1152,4680,1224],[144,1224,216,1224],[144,1224,144,1296],[216,1224,288,1224],[288,1224,360,1224],[360,1224,432,1224],[432,1224,504,1224],[648,1224,720,1224],[720,1224,720,1296],[1008,1224,1008,1296],[1296,1224,1296,1296],[1512,1224,1512,1296],[1656,1224,1728,1224],[1728,1224,1800,1224],[1800,1224,1800,1296],[2160,1224,2160,1296],[2448,1224,2448,1296],[2880,1224,2880,1296],[3096,1224,3096,1296],[3168,1224,3168,1296],[3456,1224,3456,1296],[4464,1224,4464,1296],[4536,1224,4536,1296],[144,1296,144,1368],[720,1296,720,1368],[1008,1296,1008,1368],[1296,1296,1296,1368],[1512,1296,1512,1368],[1800,1296,1800,1368],[2160,1296,2160,1368],[2448,1296,2448,1368],[2736,1296,2808,1296],[2736,1296,2736,1368],[2808,1296,2880,1296],[2880,1296,2952,1296],[3024,1296,3096,1296],[3096,1296,3168,1296],[3168,1296,3168,1368],[3456,1296,3456,1368],[3744,1296,3816,1296],[3744,1296,3744,1368],[3816,1296,3888,1296],[3888,1296,3960,1296],[3960,1296,4032,1296],[4032,1296,4104,1296],[4104,1296,4176,1296],[4176,1296,4248,1296],[4248,1296,4320,1296],[4320,1296,4392,1296],[4392,1296,4464,1296],[4464,1296,4464,1368],[4536,1296,4536,1368],[144,1368,144,1440],[720,1368,792,1368],[792,1368,864,1368],[864,1368,864,1440],[1008,1368,1008,1440],[1296,1368,1296,1440],[1368,1368,1440,1368],[1368,1368,1368,1440],[1440,1368,1512,1368],[1800,1368,1800,1440],[1944,1368,2016,1368],[1944,1368,1944,1440],[2016,1368,2088,1368],[2088,1368,2160,1368],[2160,1368,2232,1368],[2376,1368,2448,1368],[2448,1368,2520,1368],[2520,1368,2592,1368],[2592,1368,2664,1368],[2664,1368,2736,1368],[2736,1368,2736,1440],[3168,1368,3168,1440],[3456,1368,3456,1440],[3744,1368,3744,1440],[4464,1368,4464,1440],[4536,1368,4536,1440],[144,1440,144,1512],[864,1440,864,1512],[864,1440,936,1440],[936,1440,1008,1440],[1296,1440,1296,1512],[1368,1440,1368,1512],[1800,1440,1800,1512],[1944,1440,1944,1512],[2736,1440,2736,1512],[3168,1440,3168,1512],[3456,1440,3456,1512],[3600,1440,3672,1440],[3600,1440,3600,1512],[3672,1440,3744,1440],[4464,1440,4464,1512],[4536,1440,4608,1440],[4608,1440,4680,1440],[4680,1440,4680,1512],[144,1512,144,1584],[864,1512,936,1512],[936,1512,1008,1512],[1296,1512,1296,1584],[1368,1512,1368,1584],[1800,1512,1872,1512],[1800,1512,1800,1584],[1872,1512,1944,1512],[2736,1512,2736,1584],[3168,1512,3168,1584],[3456,1512,3456,1584],[3600,1512,3600,1584],[4464,1512,4464,1584],[4680,1512,4680,1584],[144,1584,144,1656],[864,1656,936,1656],[936,1656,1008,1656],[1008,1584,1008,1656],[1008,1656,1080,1656],[1080,1656,1152,1656],[1152,1656,1224,1656],[1224,1656,1296,1656],[1296,1584,1296,1656],[1368,1656,1440,1656],[1368,1584,1368,1656],[1440,1656,1512,1656],[1512,1656,1584,1656],[1656,1656,1728,1656],[1728,1656,1800,1656],[1800,1584,1800,1656],[2736,1584,2736,1656],[2880,1656,2952,1656],[3024,1656,3096,1656],[3096,1656,3168,1656],[3168,1584,3168,1656],[3456,1584,3456,1656],[3600,1584,3600,1656],[4680,1584,4680,1656],[144,1728,216,1728],[144,1656,144,1728],[216,1728,288,1728],[864,1656,864,1728],[1296,1656,1368,1656],[1296,1656,1296,1728],[1800,1656,1800,1728],[2736,1656,2808,1656],[2808,1656,2880,1656],[2880,1656,2880,1728],[3456,1656,3456,1728],[3600,1656,3600,1728],[4464,1656,4464,1728],[4680,1656,4680,1728],[288,1728,288,1800],[864,1728,864,1800],[1296,1728,1296,1800],[1656,1728,1728,1728],[1656,1728,1656,1800],[1728,1728,1800,1728],[2736,1800,2808,1800],[2808,1800,2880,1800],[2880,1728,2880,1800],[3456,1728,3456,1800],[3600,1728,3600,1800],[4464,1728,4464,1800],[4680,1728,4680,1800],[288,1872,360,1872],[288,1800,288,1872],[360,1872,432,1872],[432,1872,504,1872],[504,1872,576,1872],[576,1872,648,1872],[648,1872,720,1872],[720,1872,792,1872],[792,1872,864,1872],[864,1800,864,1872],[1296,1800,1296,1872],[1656,1872,1728,1872],[1656,1800,1656,1872],[1728,1872,1800,1872],[3456,1800,3456,1872],[3600,1872,3672,1872],[3600,1800,3600,1872],[3672,1872,3744,1872],[3744,1872,3816,1872],[3816,1872,3888,1872],[3888,1872,3960,1872],[3960,1872,4032,1872],[4032,1872,4104,1872],[4104,1872,4176,1872],[4176,1872,4248,1872],[4248,1872,4320,1872],[4320,1872,4392,1872],[4392,1872,4464,1872],[4464,1800,4464,1872],[4680,1800,4680,1872],[1296,1944,1368,1944],[1296,1872,1296,1944],[1800,1872,1800,1944],[2736,1872,2736,1944],[3456,1872,3456,1944],[4464,1872,4464,1944],[4680,1872,4680,1944],[1368,1944,1440,1944],[1368,1944,1368,2016],[1440,1944,1512,1944],[1512,1944,1584,1944],[1656,1944,1728,1944],[1728,1944,1800,1944],[1800,1944,1800,2016],[2592,2016,2664,2016],[2664,2016,2736,2016],[2736,1944,2736,2016],[2736,1944,2808,1944],[2808,1944,2880,1944],[2880,1944,2952,1944],[2952,1944,3024,1944],[3024,1944,3096,1944],[3096,1944,3168,1944],[3168,1944,3168,2016],[3456,1944,3456,2016],[3600,1944,3672,1944],[3600,1944,3600,2016],[3672,1944,3744,1944],[3744,1944,3816,1944],[3816,1944,3888,1944],[3888,1944,3960,1944],[3960,1944,4032,1944],[4032,1944,4104,1944],[4104,1944,4176,1944],[4176,1944,4248,1944],[4248,1944,4320,1944],[4320,1944,4392,1944],[4392,1944,4464,1944],[4464,1944,4536,1944],[4536,1944,4536,2016],[4680,1944,4680,2016],[360,2016,432,2016],[360,2016,360,2088],[432,2016,504,2016],[504,2016,576,2016],[576,2016,648,2016],[648,2016,720,2016],[720,2016,792,2016],[792,2016,864,2016],[864,2016,936,2016],[936,2016,1008,2016],[1008,2016,1008,2088],[1368,2016,1368,2088],[1800,2016,1800,2088],[2592,2016,2592,2088],[2736,2016,2736,2088],[3168,2016,3168,2088],[3456,2016,3456,2088],[3600,2016,3600,2088],[4464,2088,4536,2088],[4536,2016,4536,2088],[4680,2016,4680,2088],[360,2088,360,2160],[1008,2088,1008,2160],[1368,2088,1368,2160],[2592,2088,2592,2160],[2736,2088,2736,2160],[3168,2088,3168,2160],[3456,2088,3528,2088],[3456,2088,3456,2160],[3528,2088,3600,2088],[4464,2088,4464,2160],[4680,2088,4680,2160],[216,2160,288,2160],[216,2160,216,2232],[288,2160,360,2160],[1008,2160,1008,2232],[1368,2160,1368,2232],[1800,2160,1800,2232],[1800,2232,1872,2232],[1872,2232,1944,2232],[1944,2232,2016,2232],[2016,2232,2088,2232],[2088,2232,2160,2232],[2160,2232,2232,2232],[2376,2232,2448,2232],[2448,2232,2520,2232],[2520,2232,2592,2232],[2592,2160,2592,2232],[2736,2160,2736,2232],[3168,2160,3168,2232],[4464,2160,4464,2232],[4680,2160,4680,2232],[216,2232,216,2304],[1008,2232,1008,2304],[1368,2232,1368,2304],[1800,2232,1800,2304],[2160,2232,2160,2304],[2448,2232,2448,2304],[2736,2232,2736,2304],[3168,2232,3168,2304],[3456,2232,3456,2304],[4248,2304,4320,2304],[4320,2304,4392,2304],[4392,2304,4464,2304],[4464,2232,4464,2304],[4680,2232,4680,2304],[216,2304,216,2376],[1008,2304,1008,2376],[1368,2304,1368,2376],[1800,2304,1800,2376],[2160,2304,2160,2376],[2448,2304,2448,2376],[2736,2304,2736,2376],[3168,2304,3168,2376],[3456,2304,3456,2376],[4248,2304,4248,2376],[4464,2304,4464,2376],[4680,2304,4680,2376],[216,2376,216,2448],[864,2448,936,2448],[936,2448,1008,2448],[1008,2376,1008,2448],[1368,2448,1440,2448],[1368,2376,1368,2448],[1440,2448,1512,2448],[1512,2448,1584,2448],[1584,2448,1656,2448],[1656,2448,1728,2448],[1728,2448,1800,2448],[1800,2376,1800,2448],[2160,2376,2160,2448],[2448,2376,2448,2448],[2736,2448,2808,2448],[2736,2376,2736,2448],[2808,2448,2880,2448],[2880,2448,2952,2448],[3024,2448,3096,2448],[3096,2448,3168,2448],[3168,2376,3168,2448],[3456,2448,3528,2448],[3456,2376,3456,2448],[3528,2448,3600,2448],[3600,2448,3672,2448],[3672,2448,3744,2448],[3744,2448,3816,2448],[3816,2448,3888,2448],[3888,2448,3960,2448],[3960,2448,4032,2448],[4032,2448,4104,2448],[4104,2448,4176,2448],[4176,2448,4248,2448],[4248,2376,4248,2448],[4464,2376,4464,2448],[4680,2376,4680,2448],[216,2448,216,2520],[864,2448,864,2520],[1296,2448,1368,2448],[1296,2448,1296,2520],[1800,2448,1800,2520],[2088,2448,2160,2448],[2088,2448,2088,2520],[2448,2448,2448,2520],[2736,2448,2736,2520],[4248,2448,4320,2448],[4320,2448,4392,2448],[4392,2448,4464,2448],[4680,2448,4680,2520],[216,2592,288,2592],[216,2520,216,2592],[288,2592,360,2592],[360,2592,432,2592],[432,2592,504,2592],[504,2592,576,2592],[576,2592,648,2592],[648,2592,720,2592],[720,2592,792,2592],[792,2592,864,2592],[864,2520,936,2520],[864,2592,936,2592],[936,2520,1008,2520],[936,2592,1008,2592],[1008,2520,1080,2520],[1080,2520,1152,2520],[1152,2520,1224,2520],[1224,2520,1296,2520],[1800,2520,1872,2520],[1872,2520,1944,2520],[1944,2520,2016,2520],[2016,2520,2088,2520],[2448,2520,2520,2520],[2520,2520,2592,2520],[2592,2520,2664,2520],[2664,2520,2736,2520],[3096,2592,3168,2592],[3168,2592,3240,2592],[3240,2592,3312,2592],[3312,2592,3384,2592],[3384,2592,3456,2592],[3456,2592,3528,2592],[3528,2592,3600,2592],[3600,2592,3672,2592],[3672,2592,3744,2592],[3744,2592,3816,2592],[3816,2592,3888,2592],[3888,2592,3960,2592],[3960,2592,4032,2592],[4032,2592,4104,2592],[4104,2592,4176,2592],[4176,2592,4248,2592],[4248,2592,4320,2592],[4320,2592,4392,2592],[4392,2592,4464,2592],[4464,2592,4536,2592],[4536,2592,4608,2592],[4608,2592,4680,2592],[4680,2520,4680,2592],[1008,2592,1008,2664],[3096,2592,3096,2664],[1008,2664,1008,2736],[1296,2736,1368,2736],[1368,2736,1440,2736],[1728,2736,1800,2736],[1800,2736,1872,2736],[1872,2736,1944,2736],[1944,2736,2016,2736],[2016,2736,2088,2736],[2376,2736,2448,2736],[2448,2736,2520,2736],[2520,2736,2592,2736],[2592,2736,2664,2736],[2664,2736,2736,2736],[2736,2736,2808,2736],[2808,2736,2880,2736],[2880,2736,2952,2736],[2952,2736,3024,2736],[3096,2664,3096,2736],[1008,2736,1008,2808],[1296,2736,1296,2808],[1440,2736,1440,2808],[1728,2736,1728,2808],[2088,2736,2088,2808],[2376,2736,2376,2808],[3024,2736,3024,2808],[3096,2736,3096,2808],[288,2808,360,2808],[288,2808,288,2880],[360,2808,432,2808],[432,2808,504,2808],[504,2808,576,2808],[576,2808,648,2808],[648,2808,720,2808],[720,2808,792,2808],[792,2808,864,2808],[792,2880,864,2880],[864,2808,936,2808],[864,2880,936,2880],[936,2808,1008,2808],[936,2880,1008,2880],[1008,2808,1008,2880],[1296,2808,1296,2880],[1440,2808,1440,2880],[1728,2808,1728,2880],[1872,2808,1944,2808],[1872,2808,1872,2880],[1944,2808,2016,2808],[2016,2808,2088,2808],[2088,2808,2160,2808],[2304,2808,2376,2808],[2376,2808,2448,2808],[2448,2808,2520,2808],[2520,2808,2592,2808],[2592,2808,2664,2808],[2664,2808,2736,2808],[2736,2808,2808,2808],[2808,2808,2880,2808],[2880,2808,2952,2808],[2952,2808,3024,2808],[3024,2808,3096,2808],[3096,2808,3096,2880],[288,2880,288,2952],[792,2880,792,2952],[1008,2880,1008,2952],[1296,2880,1296,2952],[1440,2880,1440,2952],[1728,2880,1728,2952],[1872,2880,1872,2952],[3024,2952,3096,2952],[3096,2880,3096,2952],[144,2952,216,2952],[144,2952,144,3024],[216,2952,288,2952],[792,2952,792,3024],[1008,2952,1008,3024],[1296,2952,1296,3024],[1440,2952,1440,3024],[1728,2952,1800,2952],[1728,2952,1728,3024],[1800,2952,1872,2952],[3024,2952,3024,3024],[3096,2952,3096,3024],[144,3024,144,3096],[792,3024,864,3024],[864,3024,936,3024],[936,3024,1008,3024],[1296,3024,1296,3096],[1440,3024,1440,3096],[1728,3024,1728,3096],[3024,3024,3024,3096],[3096,3024,3096,3096],[144,3096,144,3168],[1008,3096,1008,3168],[1296,3096,1296,3168],[1440,3096,1440,3168],[3024,3096,3024,3168],[3096,3096,3096,3168],[144,3168,144,3240],[1008,3168,1008,3240],[1296,3168,1296,3240],[1440,3168,1440,3240],[3024,3168,3024,3240],[3096,3168,3096,3240],[144,3240,144,3312],[1008,3240,1008,3312],[1296,3240,1296,3312],[1440,3240,1440,3312],[1728,3240,1728,3312],[3024,3240,3024,3312],[3096,3240,3096,3312],[144,3384,216,3384],[144,3312,144,3384],[216,3384,288,3384],[288,3384,360,3384],[360,3384,432,3384],[432,3384,504,3384],[504,3384,576,3384],[576,3384,648,3384],[648,3384,720,3384],[720,3384,792,3384],[792,3384,864,3384],[864,3384,936,3384],[936,3384,1008,3384],[1008,3312,1008,3384],[1296,3312,1296,3384],[1440,3312,1440,3384],[1728,3312,1728,3384],[3024,3312,3024,3384],[3096,3312,3096,3384],[1008,3384,1008,3456],[1296,3384,1296,3456],[1440,3384,1440,3456],[1728,3384,1728,3456],[3024,3384,3024,3456],[3096,3384,3096,3456],[1008,3456,1008,3528],[1296,3456,1296,3528],[1440,3456,1440,3528],[1728,3456,1728,3528],[2880,3528,2952,3528],[2952,3528,3024,3528],[3024,3456,3024,3528],[3096,3456,3096,3528],[360,3528,432,3528],[360,3528,360,3600],[432,3528,504,3528],[504,3528,576,3528],[576,3528,648,3528],[648,3528,720,3528],[720,3528,792,3528],[792,3528,792,3600],[1008,3528,1008,3600],[1296,3528,1296,3600],[1440,3528,1440,3600],[1728,3528,1728,3600],[2880,3528,2880,3600],[3024,3528,3024,3600],[3096,3528,3096,3600],[360,3600,360,3672],[792,3600,792,3672],[1008,3600,1008,3672],[1296,3600,1296,3672],[1440,3600,1440,3672],[1728,3672,1800,3672],[1728,3600,1728,3672],[1800,3672,1872,3672],[1872,3672,1944,3672],[1944,3672,2016,3672],[2016,3672,2088,3672],[2088,3672,2160,3672],[2160,3672,2232,3672],[2232,3672,2304,3672],[2304,3672,2376,3672],[2376,3672,2448,3672],[2448,3672,2520,3672],[2520,3672,2592,3672],[2592,3672,2664,3672],[2664,3672,2736,3672],[2736,3672,2808,3672],[2808,3672,2880,3672],[2880,3600,2880,3672],[3024,3600,3024,3672],[3096,3600,3096,3672],[144,3672,216,3672],[144,3672,144,3744],[216,3672,288,3672],[288,3672,360,3672],[792,3672,864,3672],[864,3672,936,3672],[936,3672,1008,3672],[1008,3672,1008,3744],[1296,3672,1296,3744],[1440,3672,1440,3744],[2880,3672,2952,3672],[2952,3672,3024,3672],[3096,3672,3096,3744],[144,3744,144,3816],[1296,3744,1368,3744],[1368,3744,1440,3744],[3096,3744,3096,3816],[144,3816,144,3888],[1008,3816,1008,3888],[3096,3816,3096,3888],[144,3888,144,3960],[1008,3888,1008,3960],[1008,3960,1080,3960],[1080,3960,1152,3960],[1152,3960,1224,3960],[1224,3960,1296,3960],[1296,3960,1368,3960],[1368,3960,1440,3960],[1440,3960,1512,3960],[1512,3960,1584,3960],[1584,3960,1656,3960],[1656,3960,1728,3960],[1728,3960,1800,3960],[1800,3960,1872,3960],[1872,3960,1944,3960],[1944,3960,2016,3960],[2016,3960,2088,3960],[2088,3960,2160,3960],[2160,3960,2232,3960],[2232,3960,2304,3960],[2304,3960,2376,3960],[2376,3960,2448,3960],[2448,3960,2520,3960],[2520,3960,2592,3960],[2592,3960,2664,3960],[2664,3960,2736,3960],[2736,3960,2808,3960],[2808,3960,2880,3960],[2880,3960,2952,3960],[2952,3960,3024,3960],[3024,3960,3096,3960],[3096,3888,3096,3960],[144,4032,216,4032],[144,3960,144,4032],[216,4032,288,4032],[288,4032,360,4032],[360,4032,432,4032],[432,4032,504,4032],[504,4032,576,4032],[576,4032,648,4032],[648,4032,720,4032],[720,4032,792,4032],[792,4032,864,4032],[864,4032,936,4032],[936,4032,1008,4032],[1008,3960,1008,4032]];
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
const botMap='00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000006eeeeeeeeeeeec000000000000000000000000006eeeeeeeec00000000000000007ffffffffffffd0000006eeeeeeeeec0000000007ffffffffd000000000000006efffffffffffffd0000007fffffffffd0000000007fffffffffec0000000000007ffffffffffffffd0000007fffffffffd0000000007ffffffffffd0000000000007ffffffffffffffd0000007ffffffffffeeec000007ffffffffffd0000000000007ffffffffffffffd0000007fffffffffffffd000007ffffffffffd6eec0000006efffffffffffffffd0000003bfffffffffffb9000007ffffffffffd7ffd0000007ffffffffffffffbb9000000007fffffffffd00000003bfffffffffffffd0000003bffffffffffffd000000000007fffffffffd0000000007ffffffffd7ffd000000003bbbbbbfbbbb9000000000003bbbfbbbbb90000000003bbffbbbb97ffd000006eeeeeeeeefeeeeeeeec00006eeeeeefeeeeeeeeec000000007d000007fffeeeeeffffffffffffffffffffeeeefffffffffffffffffd000000007d000007fffffffffffffffffffbbbbbfffffffffffffffffffffffffd000000007d000007fffbbbfbfbbbbbbfffd000003fffbffffbbbbbbbbbbbbbbffd000000007d000007ffd0007c10000007ffd0000007fd07ffd000000000000007b90006eeeeffc00007ffd0007fec000007ffd0000003f907ffd000000000000005000007ffffffd00007ffd0007ffd000003ff900006eefec7ffd00006eeeeeeeec5000007fffffffec007ffd06efffd006eeeffeeeec7ffffd7ffd00007ffffffffd5000007ffffffffd2afffd07ffffd007fffffffffd7ffffd7ffd006efffffffffd7ec0007fffffffffeefffd07ffffd6effffffffffd7ffffd7ffd007ffffffffffd7fd0007fffffffffb93bb903bbfb97fffffffffffd3bbfb97ffd007fffffffffffffd0003bfffffffd0000006eeefa87ffffffffffffec6feefffd007ffffffffffd7fd000007ffffffd0000007fffd6efffffffffffffb97ffffffd007ffffffffffd7fd000003bbbbbb90000007fffd3bfffffffffffffeefffffffd003bbbbbbbbbb97fd00000000000000000003bbbfa87fffffffffffd3bbbbbfffd000000000000003fd000000000000000000006eefec7ffffffffffb96eeeec7ffd006eeeeeeeeeeec7d0000006eeeeeeec000007ffffd7fffffffffd007ffffd7ffd007fffffffffff97d0000007fffffffd000007fffffffffffffffd007ffffd7ffd6efffffffffffd6fd00006effffffffd000007ffffd3bbbbbffbb9007ffffd7ffffffffffffffffd7fd00007fffffffffd000007ffffd000006ffc00007ffffd7ffd7ffffffffffbb97fd00007fffffffffd000007ffffd000007ffd00007ffffd7ffd7fffffffffd0007fd00007ffffffffb9000003bbbb9000007ffd00003bbfb97ffd3bbbbbbbbb90007fd00007fffffffd0000006eeeeec00006fffd00006eefeeffffeeeeeeeeeeeeeeffd00003bbbbbbbbaaeeeefffffffeeeefffffeeeefffffbbbbbbbbbbbbbbbbbbbbb90000000000000007fffffffffffffffffffffffffffd00000000000000000000000000000000000007fffbbffffbbbbbffffbbbbbbbbbd00000000000000000000000000000000000007ffd007ffd000003ff900000000010000000000000000000000000006eeeeeeaa87ffd007ffd006eeeffeeeeeeeeeec0000000000000000000000000007fffffd0007ffd007ffd007fffffffffffffff900000000000000000000000006effffffd0007ffd007ffd6efffffffffffffffd400000000000000000000000007ffffffffeeefffd007ffd7ffffffffffffffffd500000000000000000000000007ffffffffffd7ffd007ffffffffffffffffffffd500000000000000000000000007ffffffffffd7ffd007ffffffffffffffffffffd500000000000000000000000007ffffffffffd7ffd007ffd7ffffffffffffffffd500000000000000000000000003bbbbbbbbbb97ffd007ffd7ffffffffffffffffd500000000000000000000000000000000000007ffd007ffd7ffffffffffffffffd500000000000000000000000000000000000007ffd007ffd7fffffffffffffffb9500000000000000000000000000006eeeec0007ffd007ffd7ffffffffffffffd00500000000000000000000000000007ffffd0007ffd007ffd3bbbbbbbbbbbbbb900500000000000000000000000006eeffffffeec7ffd007fffeeeeeeeeeeeeeeeeeed00000000000000000000000007fffffffffffffffeeffffffffffffffffffffffd00000000000000000000000007ffffffffffd7fffffffffffffffffffffffffffd00000000000000000000000007ffffffffffd3bbbbbbbbbbbbbbbbbbbbbbbbbbb900000000000000000000000003bbbbbbbbbb90000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';
const voteCenter={x:2268,y:1820};
const discussMs=7400,revealMs=1000;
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
      for(const p of room.players.values()){
        Object.assign(p.state,spawns[n++],{frame:0});
        p.path=null;p.work=0;
      }
      room.meeting=null;
      const players=playerList(room),alive=players.filter(p=>!p.dead);
      for(const p of room.players.values()){
        if(!p.bot)sendObject(p.socket,{type:'meetingResume',spawn:{x:p.state.x,y:p.state.y},players:p.state.dead?playerList(room,true):alive});
      }
      checkWinner(room,520);
    },out?7500:5350);
  },votes.length*revealMs+3000);
}
function botRoute(s,target){
  const cell=(x,y)=>Math.floor(y/72)*66+Math.floor(x/72);
  const start=cell(s.x,s.y),end=cell(target.x,target.y),queue=[start],seen=new Map([[start,-1]]);
  const dirs=[-66,1,66,-1];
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
  for(let key=end;key!==start;key=seen.get(key))path.push({x:key%66*72+36,y:Math.floor(key/66)*72+36});
  return path.reverse();
}
function tickBots(room){
  if(room.phase!=='match'||room.meeting||room.winner||Date.now()<room.botsAt)return;
  let changed=false;
  for(const bot of room.players.values()){
    if(!bot.bot||bot.state.dead)continue;
    const s=bot.state;
    const id=bot.tasks.find(id=>!bot.done.has(id));
    const bin=bins[id];
    if(bin&&Math.hypot(s.x-bin.x,s.y-bin.y)<106&&!wallBetween(s.x,s.y,bin.x,bin.y)){
      changed=changed||s.frame!==0;s.frame=0;
      if(++bot.work===8){
        bot.work=0;bot.path=null;
        bot.done.add(id);room.completed++;
        tellRoom(room,{type:'missionProgress',id,player:bot.id,value:room.completed/room.tasks});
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
    sendObject(client.socket,{type:'investigationResult',id:target.id,count,role:count===4?target.role:null});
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
    p.tasks=p.role==='citizen'?bins.slice(0,Math.min(room.settings.mafia.missions,bins.length)).map((_,id)=>id):[];
    p.done=new Set();
    room.tasks+=p.tasks.length;
  }
  const players=playerList(room);
  const allies=[...room.players.values()].filter(p=>p.role==='mafia').map(p=>p.id);
  for(const p of room.players.values()){
    sendObject(p.socket,{type:'started',role:p.role,job:p.job||'citizen',mafiaCount:count,tasks:p.tasks,allies:p.role==='mafia'?allies:undefined,phase:room.phase,spawn:{x:p.state.x,y:p.state.y},players});
  }
  if([...room.players.values()].some(p=>p.bot)){
    room.botsAt=Date.now()+3450;
    room.botTimer=setInterval(()=>tickBots(room),250);
  }
  return;}if(msg.type==='settings'){if(room.phase!=='lobby'||room.ownerId!==client.id)return;const settings=room.settings;if(msg.speed!==undefined)settings.speed=clamp(msg.speed,87.5,350,settings.speed);if(msg.vision!==undefined)settings.vision=clamp(msg.vision,50,125,settings.vision);if(msg.interaction!==undefined)settings.interaction=clamp(msg.interaction,.5,2,settings.interaction);if(['mafia','zombie'].includes(msg.mode))settings.mode=msg.mode;if(msg.mafia&&typeof msg.mafia==='object'){const m=msg.mafia;if(m.count!==undefined)settings.mafia.count=Math.round(clamp(m.count,1,15,settings.mafia.count));if(m.missions!==undefined)settings.mafia.missions=Math.round(clamp(m.missions,1,15,settings.mafia.missions));if(m.cooldown!==undefined)settings.mafia.cooldown=Math.round(clamp(m.cooldown,5,120,settings.mafia.cooldown));if(m.voteTime!==undefined)settings.mafia.voteTime=Math.round(clamp(m.voteTime,15,120,settings.mafia.voteTime));for(const key of Object.keys(settings.mafia.roles))if(typeof m.roles?.[key]==='boolean')settings.mafia.roles[key]=m.roles[key];}for(const player of room.players.values())sendObject(player.socket,{type:'settings',settings:{...room.settings}});return;}
  if(msg.type==='missionOpen'||msg.type==='missionDrop'||msg.type==='missionClose'){
    if(room.phase!=='match'||client.role!=='citizen')return;
    if(msg.type==='missionClose'){client.mission=null;return;}
    const bin=bins[msg.id];
    const inRange=bin&&Math.hypot(client.state.x-bin.x,client.state.y-bin.y)<=116*room.settings.interaction&&
      (client.state.dead||!wallBetween(client.state.x,client.state.y,bin.x,bin.y));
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
  const x=clamp(msg.x,match?0:86,match?4752:994,s.x);
  const y=clamp(msg.y,match?0:86,match?4176:747,s.y);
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
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&['/MAIN.mp3','/Pencil.mp3','/Click.mp3','/WalkHard.mp3','/WalkGrass.mp3','/Kill.mp3','/Success.mp3','/Trash.mp3','/ButtonClick.mp3','/gongseubgyeongbo.mp3','/GTADeath.mp3','/Locked.mp3','/Countdown.mp3','/Crush.mp3','/Vote.mp3','/Shocked.mp3','/Mafia.mp3','/MafiaWin.mp3','/InnocentWin.mp3','/Shocked1.mp3','/Conan.mp3','/PageFlip.mp3','/Found.mp3','/Ding.mp3','/Drip.mp3','/Wrong.mp3'].includes(url.pathname)){const file=path.join(__dirname,url.pathname.slice(1));fs.stat(file,(err,stat)=>{if(err)return sendJson(res,404,{error:'파일을 찾을 수 없습니다.'});const range=req.headers.range;if(range){const match=/bytes=(\d*)-(\d*)/.exec(range);if(match){const start=match[1]?Number(match[1]):0;const end=match[2]?Math.min(Number(match[2]),stat.size-1):stat.size-1;if(start<=end&&end<stat.size){res.writeHead(206,{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${stat.size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res);return;}}}res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':stat.size,'Accept-Ranges':'bytes'});fs.createReadStream(file).pipe(res);});return;}if(req.method==='GET'&&url.pathname==='/health')return sendJson(res,200,{ok:true,rooms:rooms.size});if(req.method==='POST'&&url.pathname==='/api/rooms/create')return readBody(req,res,()=>{const code=createCode();rooms.set(code,{code,phase:'lobby',players:new Map(),nextSpawn:0,createdAt:Date.now(),settings:{"speed":175,"vision":100,"interaction":1,"mode":"mafia","mafia":{"count":1,"cooldown":30,"voteTime":60,"missions":6,"roles":{"doctor":false,"sheriff":false,"detective":false,"elder":false,"child":false}}},ownerId:null});sendJson(res,201,{code});});if(req.method==='POST'&&url.pathname==='/api/rooms/join')return readBody(req,res,data=>{const code=String(data.code||'').trim().toUpperCase(),room=rooms.get(code);if(!/^[A-Z0-9]{6}$/.test(code)||!room)return sendJson(res,404,{error:'코드에 맞는 방이 없습니다.'});if(room.phase!=='lobby')return sendJson(res,409,{error:'이미 게임이 시작되었습니다.'});if(room.players.size>=16)return sendJson(res,409,{error:'방 인원이 가득 찼습니다.'});sendJson(res,200,{code});});if(req.method==='GET'&&['/clue.png','/clue-shirt.png','/clue-glass.png','/clue-items.png','/clue-board.png','/clue-page.png','/clue-close.png','/clue-blood.png','/blood-kit.png','/clue-marker.png','/clue-wallet.png','/clue-screw.png','/clue-pin.png','/clue-footprint.png','/clue-shoes.png'].includes(url.pathname)){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,url.pathname.slice(1))).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/rich-decor.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,'rich-decor.png')).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/medical-decor.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public,max-age=31536000'});fs.createReadStream(path.join(__dirname,'medical-decor.png')).pipe(res);return;}if(req.method==='GET'&&url.pathname==='/vote-scene.jpg'){
    res.writeHead(200,{'Content-Type':'image/jpeg'});
    fs.createReadStream(path.join(__dirname,'vote-scene.jpg')).pipe(res);return;
  }
  if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){fs.readFile(path.join(__dirname,'index.html'),(err,data)=>{if(err)return sendJson(res,500,{error:'게임 파일을 열지 못했습니다.'});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);});return;}sendJson(res,404,{error:'요청한 경로를 찾을 수 없습니다.'});});
server.on('upgrade',(req,socket)=>{const url=new URL(req.url,'http://localhost'),code=String(url.searchParams.get('code')||'').toUpperCase(),room=rooms.get(code),key=req.headers['sec-websocket-key'];if(url.pathname!=='/ws'||!room||room.phase!=='lobby'||room.players.size>=16||!key){socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');return;}const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');socket.setNoDelay(true);const id='P'+String(nextPlayerId++).padStart(3,'0'),spawn=SPAWNS[room.nextSpawn++%SPAWNS.length],nickname=sanitizeNickname(url.searchParams.get('nickname')||''),client={id,code,socket,lobbySpawn:spawn,buffer:Buffer.alloc(0),removed:false,state:{id,nickname,x:spawn.x,y:spawn.y,facing:1,frame:0,hatIndex:-1,pet:-1,color:freeColor(room,url.searchParams.has('color')?Number(url.searchParams.get('color')):null),ready:false}},existing=playerList(room);room.players.set(id,client);if(!room.ownerId)room.ownerId=id;sendObject(socket,{type:'welcome',phase:room.phase,id,code,spawn,color:client.state.color,players:existing,settings:{...room.settings},ownerId:room.ownerId});broadcast(room);socket.on('data',chunk=>readFrames(client,chunk));socket.on('close',()=>removeClient(client));socket.on('end',()=>removeClient(client));socket.on('error',()=>removeClient(client));});
server.listen(PORT,'0.0.0.0',()=>{console.log('Among Us host is running. Keep this window open.');console.log(`On this computer: http://localhost:${PORT}`);for(const group of Object.values(os.networkInterfaces()))for(const info of group||[])if(info.family==='IPv4'&&!info.internal)console.log(`On the same Wi-Fi/LAN: http://${info.address}:${PORT}`);console.log('For internet players, forward TCP port '+PORT+' on your router.');});

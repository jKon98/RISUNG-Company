const crypto=require('crypto');
const data=require('./mission-data.js');
function finishMission(room,client,id,env){
  client.done.add(id);client.mission=null;room.completed++;
  env.tellRoom(room,{type:'missionProgress',id,player:client.id,value:room.completed/room.tasks});
  if(!client.state.dead&&data.shock(id,crypto.randomInt(10)/10))env.electrocute(room,client);
}
function handleMission(room,client,msg,env){
  if(room.phase!=='match'||client.role!=='citizen')return;
  if(msg.type==='missionClose'){client.mission=null;return;}
  const item=data.list[msg.id];
  const inRange=item&&item.sites.some(site=>Math.hypot(client.state.x-site.x,client.state.y-site.y)<=116*room.settings.interaction&&(client.state.dead||!env.wallBetween(client.state.x,client.state.y,site.x,site.y)));
  if(msg.type==='missionOpen'){
    const id=inRange&&client.tasks.includes(msg.id)&&!client.done.has(msg.id)?msg.id:null;
    client.mission=id===null?null:{id,count:0};env.sendObject(client.socket,{type:'missionOpen',id});return;
  }
  if(!inRange||client.mission?.id!==msg.id){client.mission=null;env.sendObject(client.socket,{type:'missionDrop',id:msg.id,count:null});return;}
  const count=++client.mission.count;
  env.sendObject(client.socket,{type:'missionDrop',id:msg.id,count});
  if(count===item.steps)finishMission(room,client,msg.id,env);
}
module.exports={handleMission,finishMission};

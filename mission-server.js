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
  const item=data.list[msg.id],custom=item?.type==='blocks';
  const active=client.mission;
  const entry=msg.type==='missionOpen'?msg.entry:active?.entry;
  const sites=custom?[item.sites[entry]].filter(Boolean):item?.sites;
  const inRange=sites?.some(site=>Math.hypot(client.state.x-site.x,client.state.y-site.y)<=(site.range??116)*room.settings.interaction&&(client.state.dead||!env.wallBetween(client.state.x,client.state.y,site.x,site.y)));
  if(msg.type==='missionOpen'){
    const stage=custom&&(client.missionStages.get(msg.id)??item.def.stages[0].id);
    const id=inRange&&client.tasks.includes(msg.id)&&!client.done.has(msg.id)&&(!custom||sites[0].stage===stage)?msg.id:null;
    client.mission=id===null?null:{id,count:0,entry};env.sendObject(client.socket,{type:'missionOpen',id});return;
  }
  if(msg.type==='missionStage'){
    if(custom&&inRange&&active?.id===msg.id&&item.def.stages.some(stage=>stage.id===msg.stage))client.missionStages.set(msg.id,msg.stage);
    return;
  }
  if(!inRange||active?.id!==msg.id){client.mission=null;env.sendObject(client.socket,{type:'missionDrop',id:msg.id,count:null});return;}
  const count=++client.mission.count;
  env.sendObject(client.socket,{type:'missionDrop',id:msg.id,count});
  if(count===item.steps)finishMission(room,client,msg.id,env);
}
module.exports={handleMission,finishMission};

var missionData=(()=>{
  const map=typeof module==='undefined'?mapData:require('./map-data.js');
  const types={
    bin:{name:'재활용 쓰레기 버리기',steps:5},
    draw:{name:'가짜 그림 그리기',steps:1},
    swap:{name:'그림 바꿔치기',steps:1},
    fountain:{name:'분수대에 동전 던지기',steps:1},
    wire:{name:'배선 연결하기',steps:1},
    mop:{name:'걸레로 바닥 청소하기',steps:1}
  };
  const bins=map.props.filter(obj=>obj.bin!==undefined).sort((a,b)=>a.bin-b.bin);
  const paintings=map.props.filter(obj=>obj.painting!==undefined).sort((a,b)=>a.painting-b.painting);
  const wires=map.edges.flatMap(edge=>edge.decor||[]).filter(obj=>obj.wiring!==undefined).sort((a,b)=>a.wiring-b.wiring);
  const draw=(bins.at(-1)?.bin??-1)+1,swap=draw+1,fountain=swap+(paintings.at(-1)?.painting??-1)+1,wire=fountain+1;
  const ids={draw,swap,fountain,wire,mop:wire+(wires.at(-1)?.wiring??-1)+1};
  const sites=[];
  function add(obj,id,type,y=obj?.y){if(obj)sites.push({id,type,name:types[type].name,obj,x:obj.x,y});}
  for(const obj of bins)add(obj,obj.bin,'bin');
  add(map.props.find(obj=>obj.paintingStation),ids.draw,'draw');
  for(const obj of paintings)add(obj,ids.swap+obj.painting,'swap',(obj.mount?.y??obj.y)+14);
  for(const obj of map.props.filter(obj=>obj.fountain!==undefined))add(obj,ids.fountain,'fountain');
  for(const obj of wires)add(obj,ids.wire+obj.wiring,'wire',obj.y+obj.h/2);
  add(map.props.find(obj=>obj.mopStation),ids.mop,'mop');
  const list=[];
  for(const site of sites){
    if(!list[site.id])list[site.id]={id:site.id,type:site.type,name:site.name,steps:types[site.type].steps,sites:[]};
    list[site.id].sites.push(site);
  }
  let nextId=ids.mop+1;
  for(const [key,def] of Object.entries(map.missions||{})){
    const entries=map.props.flatMap(obj=>{
      const stage=obj.mission?.id===key&&def.stages.find(step=>step.id===obj.mission.stage);
      return stage?[{obj,stage:stage.id,range:obj.mission.range,x:obj.x,y:obj.y+(obj.mount?14:0)}]:[];
    });
    if(!entries.some(site=>site.stage===def.stages[0].id))continue;
    entries.sort((a,b)=>def.stages.findIndex(stage=>stage.id===a.stage)-def.stages.findIndex(stage=>stage.id===b.stage));
    const id=nextId++;
    entries.forEach((site,entry)=>Object.assign(site,{id,name:def.name,type:'blocks',entry}));
    list[id]={id,type:'blocks',name:def.name,steps:1,def,sites:entries};sites.push(...entries);
  }
  const practice=Object.keys(types).map(type=>sites.find(site=>site.type===type)).filter(Boolean);
  for(const item of list.filter(item=>item?.type==='blocks')){
    for(const stage of item.def.stages){
      const site=item.sites.find(site=>site.stage===stage.id);
      if(site)practice.push(site);
    }
  }
  const testSites=practice.map((site,i)=>{
    const x=220+i%3*280,y=200+Math.floor(i/3)*225;
    return {...site,x,y,obj:{...site.obj,x,y}};
  });
  const testHeight=Math.max(650,Math.ceil(testSites.length/3)*225+200);
  function shock(id,roll){return list[id]?.type==='wire'&&roll<.1;}
  return {types,ids,sites,list,testSites,testHeight,shock};
})();
if(typeof module!=='undefined')module.exports=missionData;

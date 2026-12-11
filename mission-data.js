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
  const ids={draw:bins.length,swap:bins.length+1,fountain:bins.length+1+paintings.length,wire:bins.length+2+paintings.length,mop:bins.length+2+paintings.length+wires.length};
  const sites=[];
  function add(obj,id,type,y=obj.y){sites.push({id,type,name:types[type].name,obj,x:obj.x,y});}
  for(const obj of bins)add(obj,obj.bin,'bin');
  add(map.props.find(obj=>obj.paintingStation),ids.draw,'draw');
  for(const obj of paintings)add(obj,ids.swap+obj.painting,'swap',obj.mount.y+14);
  for(const obj of map.props.filter(obj=>obj.fountain!==undefined))add(obj,ids.fountain,'fountain');
  for(const obj of wires)add(obj,ids.wire+obj.wiring,'wire',obj.y+obj.h/2);
  add(map.props.find(obj=>obj.mopStation),ids.mop,'mop');
  const list=[];
  for(const site of sites){
    if(!list[site.id])list[site.id]={id:site.id,type:site.type,name:site.name,steps:types[site.type].steps,sites:[]};
    list[site.id].sites.push(site);
  }
  const testSites=Object.keys(types).map((type,i)=>{
    const site=sites.find(site=>site.type===type),x=220+i%3*280,y=200+Math.floor(i/3)*225;
    return {...site,x,y,obj:{...site.obj,x,y}};
  });
  function shock(id,roll){return list[id]?.type==='wire'&&roll<.1;}
  return {types,ids,sites,list,testSites,shock};
})();
if(typeof module!=='undefined')module.exports=missionData;

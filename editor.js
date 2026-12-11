import {missionEditor} from './editor-missions.js';
import {stockImages} from './missions/blocks.js';

(() => {
  const canvas=document.getElementById('mapCanvas'),ctx=canvas.getContext('2d'),view=document.getElementById('view');
  const status=document.getElementById('status'),fields=document.querySelectorAll('[data-field]');
  const start=JSON.parse(JSON.stringify(mapData));
  const saved=localStorage.getItem('risungMapDraft');
  let data=saved?{...start,...JSON.parse(saved)}:JSON.parse(JSON.stringify(start));
  data.props=data.props.filter(p=>typeof p.door!=='string');
  data.images={...start.images,...data.images};
  let edited=false;
  const draft=indexedDB.open('risungMapEditor',1);
  draft.onupgradeneeded=()=>draft.result.createObjectStore('maps');
  draft.onsuccess=()=>{
    const read=draft.result.transaction('maps').objectStore('maps').get('map');
    read.onsuccess=()=>{
      if(read.result&&!edited){
        data={...start,...read.result};selected=-1;selectedWall=-1;
        const oldDoors=data.props.some(p=>typeof p.door==='string');
        const legacy=data.edges.some(edge=>edge.name==='glass'||edge.glass)||!!data.walls.glass;
        syncAssets();placed();fieldsUpdate();fit();studio.render();
        if(legacy||oldDoors)save();
      }else if(edited||saved)draft.result.transaction('maps','readwrite').objectStore('maps').put(data,'map');
    };
  };
  draft.onerror=()=>status.textContent='임시 저장을 사용할 수 없습니다 · 맵 저장으로 파일을 내려받아 주세요';
  let tool='select',tile='hall',sprite=null,selected=-1,selectedWall=-1,drag=null,space=false,pinch=null;
  let zoom=1,camX=data.grid[0].length*data.tile/2,camY=data.grid.length*data.tile/2;
  const pointers=new Map(),undoStack=[],redoStack=[],assets={};
  const paths={...mapImages,...stockImages,RichDecor:'/rich-decor.png',MedicalDecor:'/medical-decor.png',...data.images};
  const wallTypes=Object.keys(data.walls).filter((key,i,all)=>all.findIndex(other=>data.walls[other]===data.walls[key])===i);
  const wallLabels={concreteWall:'콘크리트',WallHouse1:'실내 벽',BricksWall:'벽돌',WhiteFence:'울타리'};
  const names=[...new Set([...Object.keys(paths).filter(name=>name!=='LobbyWindowMask'),...data.props.map(p=>p.image)])];
  const examples=new Map();
  for(const p of start.props){
    const key=[p.image,p.sx??'',p.sy??'',p.sw??'',p.sh??''].join(':');
    if(!examples.has(key))examples.set(key,p);
  }
  for(const name of names)if(!examples.has(name+'::::'))examples.set(name+'::::',{image:name});
  const templates=[...examples.values()];
  let scheduled=false,animTimer=null;
  function redraw(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;draw();});
  }
  function loadAsset(name,src){
    const img=new Image();
    img.addEventListener('load',()=>{redraw();studio.schedule();});
    img.src=src;
    assets[name]=img;
  }
  for(const [name,src] of Object.entries(paths))loadAsset(name,src);
  function downloadPng(p){
    const img=assets[p.image];
    if(!img?.naturalWidth){status.textContent='그림을 불러온 뒤 다시 눌러 주세요';return;}
    const canvas=document.createElement('canvas'),w=Math.max(1,Math.round(p.sw||img.naturalWidth)),h=Math.max(1,Math.round(p.sh||img.naturalHeight));
    canvas.width=w;canvas.height=h;
    const paint=canvas.getContext('2d');paint.imageSmoothingEnabled=false;
    if(p.sw)paint.drawImage(img,p.sx||0,p.sy||0,p.sw,p.sh,0,0,w,h);
    else paint.drawImage(img,0,0);
    canvas.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      const name=p.image.replace(/\.[^.]+$/,'').replace(/[^\w가-힣-]/g,'_');
      link.href=url;link.download=name+(p.sw?`_${p.sx}_${p.sy}_${p.sw}_${p.sh}`:'')+'.png';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    },'image/png');
  }
  function targets(){
    const p=data.props[selected],model=p.model||p.image;
    return document.getElementById('allModel').checked?data.props.filter(obj=>(obj.model||obj.image)===model):[p];
  }
  function setFrames(frames){
    for(const obj of targets()){
      if(frames.length>1)obj.frames=[obj.image,...frames.slice(1)];
      else delete obj.frames;
    }
  }
  function snapshot(){
    return {body:JSON.stringify({grid:data.grid,props:data.props,edges:data.edges,tiles:data.tiles,walls:data.walls,missions:data.missions||{}}),images:data.images};
  }
  async function readImages(files){
    return Promise.all(files.map(async file=>{
      const src=await new Promise((resolve,reject)=>{
        const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
      });
      const img=new Image();img.src=src;await img.decode();
      return {file,src,img};
    }));
  }
  function addImages(images){
    return images.map(({file,src,img})=>{
      const base=file.name.replace(/\.[^.]+$/,'').replace(/[^\w가-힣-]+/g,'_').slice(0,35)||'image';
      let name=`custom_${base}`,n=2;
      while(paths[name])name=`custom_${base}_${n++}`;
      data.images={...data.images,[name]:src};paths[name]=src;assets[name]=img;
      templates.push({image:name});
      return name;
    });
  }
  async function addFiles(files){return addImages(await readImages(files));}
  function syncAssets(){
    data.images={...start.images,...data.images};
    data.props=data.props.filter(p=>typeof p.door!=='string');
    data.tiles={...start.tiles,...data.tiles};
    data.walls={...start.walls,...data.walls};
    for(const edge of data.edges)if(edge.name==='glass'||edge.glass){
      if(edge.name==='glass')edge.name=data.grid[edge.y/data.tile]?.[edge.x/data.tile]||'hall';
      if(!data.props.some(p=>p.image==='LobbyWindow'&&p.mount?.x===edge.x&&p.mount.y===edge.y&&p.mount.side===edge.side)){
        const horizontal=edge.side==='north'||edge.side==='south';
        data.props.push({image:'LobbyWindow',x:edge.x+(horizontal?data.tile/2:edge.side==='east'?data.tile:0),y:edge.y+(edge.side==='south'?data.tile:horizontal?0:data.tile/2),w:66,h:52.8,mount:{x:edge.x,y:edge.y,side:edge.side}});
      }
      delete edge.glass;
    }
    delete data.walls.glass;
    for(const p of data.props)if(p.image==='LobbyWindow'&&!p.mount){
      const wall=wallAt(p.x,p.y-p.h/2,data.tile*2);
      if(wall){p.mount={x:wall.edge.x,y:wall.edge.y,side:wall.edge.side};p.ground=false;}
    }
    for(const name of Object.keys(paths))if(!(name in mapImages)&&!(name in stockImages)&&!['RichDecor','MedicalDecor'].includes(name)&&!data.images[name]){delete paths[name];delete assets[name];}
    for(const [name,src] of Object.entries(data.images)){
      if(paths[name]!==src){paths[name]=src;loadAsset(name,src);}
      if(!templates.some(obj=>obj.image===name))templates.push({image:name});
    }
    wallTypes.splice(0,wallTypes.length,...Object.keys(data.walls).filter((key,i,all)=>all.findIndex(other=>data.walls[other]===data.walls[key])===i));
    for(const id of ['wallBrush','wallKind']){
      const input=document.getElementById(id),value=input.value;
      input.replaceChildren(...wallTypes.map(key=>new Option(wallLabels[data.walls[key]]||data.walls[key],key)));
      if(wallTypes.includes(value))input.value=value;
    }
    if(!data.tiles[tile])tile=Object.keys(data.tiles)[0];
    tiles();sprites();
  }
  function size(){return {w:view.clientWidth,h:view.clientHeight};}
  function point(event){
    const rect=view.getBoundingClientRect(),{w,h}=size();
    return {x:camX+(event.clientX-rect.left-w/2)/zoom,y:camY+(event.clientY-rect.top-h/2)/zoom};
  }
  function zoomAt(x,y,value){
    const before=point({clientX:x,clientY:y});
    zoom=Math.max(.03,Math.min(4,value));
    const after=point({clientX:x,clientY:y});
    camX+=before.x-after.x;camY+=before.y-after.y;
    redraw();
  }
  function fit(){
    const {w,h}=size();
    zoom=Math.min((w-50)/(data.grid[0].length*data.tile),(h-50)/(data.grid.length*data.tile));
    zoom=Math.max(.03,Math.min(4,zoom));
    camX=data.grid[0].length*data.tile/2;camY=data.grid.length*data.tile/2;
    redraw();
  }
  function resize(){
    const ratio=window.devicePixelRatio||1;
    canvas.width=Math.round(view.clientWidth*ratio);
    canvas.height=Math.round(view.clientHeight*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    redraw();
  }
  function image(obj){
    const frame=obj.frames?.length>1?obj.frames[Math.floor(performance.now()*(obj.fps||4)/1000)%obj.frames.length]:obj.image;
    const img=assets[frame];
    if(!img?.naturalWidth)return;
    ctx.save();
    if(obj.doorSide==='v'){
      const turn=obj.flipX?-1:1;
      ctx.translate(obj.x,obj.y-obj.h/2-turn*obj.w/2);
      ctx.transform(0,turn*obj.w/img.naturalWidth,Math.max(4,4/zoom)/img.naturalHeight,0,0,0);
      ctx.drawImage(img,0,0);
      ctx.restore();return;
    }
    if(obj.flipX){ctx.translate(obj.x,obj.y);ctx.scale(-1,1);}
    const x=obj.flipX?-obj.w/2:obj.x-obj.w/2,y=obj.flipX?-obj.h:obj.y-obj.h;
    if(obj.sw&&frame===obj.image)ctx.drawImage(img,obj.sx,obj.sy,obj.sw,obj.sh,x,y,obj.w,obj.h);
    else ctx.drawImage(img,x,y,obj.w,obj.h);
    ctx.restore();
  }
  function ordered(){
    const groups=new Map();
    data.props.forEach((p,i)=>{if(p.group&&!groups.has(p.group))groups.set(p.group,{y:p.y,i});});
    return data.props.map((p,i)=>({p,i,y:p.group?groups.get(p.group).y:p.y,anchor:p.group?groups.get(p.group).i:i})).sort((a,b)=>(a.p.ground?0:1)-(b.p.ground?0:1)||(a.p.ground?a.anchor-b.anchor:a.y-b.y)||(a.p.group?a.p.layer||0:0)-(b.p.group?b.p.layer||0:0)||a.i-b.i);
  }
  function drawWall(edge,bounds,neighbors,mounts,windowLines){
    const {x,y,side,name}=edge,t=data.tile,kind=data.walls[name],img=assets[kind],fence=kind==='WhiteFence';
    const horizontal=side==='north'||side==='south',base=y+(side==='south'?t:0);
    const box=horizontal?{x,y:base-(fence?52:64),w:t,h:fence?52:64}:!fence&&!['concreteWall','WallHouse1','BricksWall'].includes(kind)?{x:bounds.x-5,y:bounds.y,w:12,h:bounds.h}:bounds;
    const line=horizontal?`h:${base}`:`v:${x+(side==='east'?t:0)}`;
    const windows=(windowLines.get(line)||[]).filter(p=>p.x+p.w/2>box.x&&p.x-p.w/2<box.x+box.w&&p.y>box.y&&p.y-p.h<box.y+box.h);
    const layer=windows.length?document.createElement('canvas'):null;
    if(layer){layer.width=Math.ceil(box.w);layer.height=Math.ceil(box.h);}
    const paint=layer?layer.getContext('2d'):ctx;
    if(layer)paint.translate(-box.x,-box.y);
    paint.save();paint.imageSmoothingEnabled=false;
    const h=fence?52:64;
    if(horizontal){
      const wy=base-h,left=neighbors.get(`${x-t}:${base}`)||[],right=neighbors.get(`${x+t}:${base}`)||[];
      if(fence){
        const l=left.some(e=>data.walls[e.name]==='WhiteFence')?0:2,r=right.some(e=>data.walls[e.name]==='WhiteFence')?0:1;
        if(img?.naturalWidth){const w=img.naturalWidth;paint.drawImage(img,l,0,w-l-r,img.naturalHeight,x+l*t/w,wy,(w-l-r)*t/w,h);}
      }else{
        if(img?.naturalWidth)paint.drawImage(img,x,wy,t,h);
        else{paint.fillStyle='#655347';paint.fillRect(x,wy,t,h);}
        paint.fillStyle='#342d29';paint.fillRect(x,wy,t,3);paint.fillRect(x,wy+h-3,t,3);
        if(!left.some(e=>data.walls[e.name]!=='WhiteFence'))paint.fillRect(x,wy,3,h);
        if(!right.some(e=>data.walls[e.name]!=='WhiteFence'))paint.fillRect(x+t-3,wy,3,h);
      }
    }else if(fence){
      const sideImg=assets.WhiteFenceSide;
      if(sideImg?.naturalWidth){
        const end=bounds.y+bounds.h;
        for(let pos=bounds.y;pos<end;){
          const offset=(pos%18+18)%18,size=Math.min(18-offset,end-pos);
          paint.drawImage(sideImg,29,1+offset,14,size,bounds.x,pos,bounds.w,size);pos+=size;
        }
      }
    }else if(!['concreteWall','WallHouse1','BricksWall'].includes(kind)&&img?.naturalWidth)paint.drawImage(img,bounds.x-5,bounds.y,12,bounds.h);
    else{paint.fillStyle='#342d29';paint.fillRect(bounds.x,bounds.y,bounds.w,bounds.h);}
    if(layer&&assets.LobbyWindowMask?.naturalWidth){
      paint.globalCompositeOperation='destination-out';
      for(const p of windows)paint.drawImage(assets.LobbyWindowMask,p.x-p.w/2,p.y-p.h,p.w,p.h);
    }
    paint.restore();
    if(layer)ctx.drawImage(layer,box.x,box.y);
    for(const obj of edge.decor||[])image(obj);
    for(const obj of mounts.get(`${x}:${y}:${side}`)||[])if(obj.image!=='LobbyWindow')image(obj);
  }
  function draw(){
    const {w,h}=size(),tileSize=data.tile,cols=data.grid[0].length,rows=data.grid.length;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#0c131b';ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.translate(w/2-camX*zoom,h/2-camY*zoom);ctx.scale(zoom,zoom);
    ctx.fillStyle='#15212b';ctx.fillRect(0,0,cols*tileSize,rows*tileSize);
    const x0=Math.max(0,Math.floor((camX-w/(2*zoom))/tileSize)),x1=Math.min(cols,Math.ceil((camX+w/(2*zoom))/tileSize));
    const y0=Math.max(0,Math.floor((camY-h/(2*zoom))/tileSize)),y1=Math.min(rows,Math.ceil((camY+h/(2*zoom))/tileSize));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const name=data.grid[y][x];
      if(!name)continue;
      const img=assets[data.tiles[name]];
      if(img?.naturalWidth)ctx.drawImage(img,x*tileSize,y*tileSize,tileSize,tileSize);
      else{ctx.fillStyle='#4c5556';ctx.fillRect(x*tileSize,y*tileSize,tileSize,tileSize);}
    }
    if(zoom>.22){
      ctx.strokeStyle='#ffffff25';ctx.lineWidth=1/zoom;ctx.beginPath();
      for(let x=x0;x<=x1;x++){ctx.moveTo(x*tileSize,y0*tileSize);ctx.lineTo(x*tileSize,y1*tileSize);}
      for(let y=y0;y<=y1;y++){ctx.moveTo(x0*tileSize,y*tileSize);ctx.lineTo(x1*tileSize,y*tileSize);}
      ctx.stroke();
    }
    const props=ordered(),neighbors=new Map(),vertical=new Set(),mounts=new Map(),windowLines=new Map();
    for(const {p} of props)if(p.ground&&!p.mount)image(p);
    for(const {p} of props)if(p.mount){
      const key=`${p.mount.x}:${p.mount.y}:${p.mount.side}`;
      if(!mounts.has(key))mounts.set(key,[]);
      mounts.get(key).push(p);
      if(p.image==='LobbyWindow'){
        const side=p.mount.side;
        const line=side==='north'||side==='south'?`h:${p.mount.y+(side==='south'?tileSize:0)}`:`v:${p.mount.x+(side==='east'?tileSize:0)}`;
        if(!windowLines.has(line))windowLines.set(line,[]);
        windowLines.get(line).push(p);
      }
    }
    for(const edge of data.edges){
      const {x,y,side}=edge;
      if(side==='north'||side==='south'){
        const key=`${x}:${y+(side==='south'?tileSize:0)}`;
        if(!neighbors.has(key))neighbors.set(key,[]);
        neighbors.get(key).push(edge);
      }else vertical.add(`${x+(side==='east'?tileSize:0)}:${y}`);
    }
    const wallItems=data.edges.map((edge,i)=>{
      const {x,y,side}=edge,horizontal=side==='north'||side==='south',base=y+(side==='north'?0:tileSize);
      let bounds={x,y:base-64,w:tileSize,h:64};
      if(!horizontal){
        const wx=x+(side==='east'?tileSize:0),end=y+tileSize;
        const top=[...(neighbors.get(`${wx-tileSize}:${y}`)||[]),...(neighbors.get(`${wx}:${y}`)||[])];
        const bottom=[...(neighbors.get(`${wx-tileSize}:${end}`)||[]),...(neighbors.get(`${wx}:${end}`)||[])];
        const same=e=>data.walls[e.name]===data.walls[edge.name];
        if(data.walls[edge.name]==='WhiteFence'){
          const a=top.some(same)&&!vertical.has(`${wx}:${y-tileSize}`)?y-17:y;
          const b=bottom.some(same)&&!vertical.has(`${wx}:${end}`)?end-17:end;
          bounds={x:wx-7,y:a,w:14,h:b-a};
        }else{
          const a=!vertical.has(`${wx}:${y-tileSize}`)&&top.some(same)?y-64:y;
          const b=!vertical.has(`${wx}:${end}`)&&bottom.some(same)?end-64+3:end;
          bounds={x:wx-1,y:a,w:3,h:Math.max(3,b-a)};
        }
      }
      return {edge,i,y:base,order:side==='south'?2:side==='north'?1:1.5,bounds};
    });
    if(document.getElementById('wallPreview').checked){
      const items=[...props.filter(item=>!item.p.ground&&!item.p.mount).map(item=>({...item,order:item.p.group?item.p.layer||0:0})),...wallItems,...props.filter(item=>item.p.image==='LobbyWindow'&&item.p.mount).map(item=>({...item,y:item.p.mount.y+(item.p.mount.side==='north'?0:tileSize),order:2.5}))];
      items.sort((a,b)=>a.y-b.y||(a.order||0)-(b.order||0));
      for(const item of items){
        if(item.p)image(item.p);
        else drawWall(item.edge,item.bounds,neighbors,mounts,windowLines);
      }
    }else for(const {p} of props)if(!p.ground)image(p);
    if(tool==='wall'||!document.getElementById('wallPreview').checked){
      ctx.strokeStyle='#b7d5df';ctx.lineWidth=Math.max(2,3/zoom);ctx.beginPath();
      for(const edge of data.edges){
        const x=edge.x+(edge.side==='east'?tileSize:0),y=edge.y+(edge.side==='south'?tileSize:0);
        if(x<camX-w/(2*zoom)-tileSize||x>camX+w/(2*zoom)+tileSize||y<camY-h/(2*zoom)-tileSize||y>camY+h/(2*zoom)+tileSize)continue;
        ctx.moveTo(x,y);
        if(edge.side==='north'||edge.side==='south')ctx.lineTo(x+tileSize,y);
        else ctx.lineTo(x,y+tileSize);
      }
      ctx.stroke();
    }
    if(selectedWall>=0){
      const edge=data.edges[selectedWall],x=edge.x+(edge.side==='east'?tileSize:0),y=edge.y+(edge.side==='south'?tileSize:0);
      ctx.strokeStyle='#60e3ec';ctx.lineWidth=5/zoom;ctx.beginPath();ctx.moveTo(x,y);
      if(edge.side==='north'||edge.side==='south')ctx.lineTo(x+tileSize,y);
      else ctx.lineTo(x,y+tileSize);
      ctx.stroke();
    }
    if(selected>=0){
      const p=data.props[selected],radius=7/zoom;
      ctx.lineWidth=2/zoom;ctx.strokeStyle='#60e3ec';
      if(p.doorSide==='v')ctx.strokeRect(p.x-p.h/2,p.y-p.h/2-p.w/2,p.h,p.w);
      else ctx.strokeRect(p.x-p.w/2,p.y-p.h,p.w,p.h);
      ctx.strokeStyle='#ffb65a';
      if(p.shape==='pond'){
        ctx.beginPath();
        data.pond.forEach(([x,y],i)=>{if(i)ctx.lineTo(p.x-p.w/2+x*p.w,p.y-p.h+y*p.h);else ctx.moveTo(p.x-p.w/2+x*p.w,p.y-p.h+y*p.h);});
        ctx.closePath();ctx.stroke();
      }else if(p.solid&&p.depth){
        if(p.shape==='ellipse'){
          ctx.beginPath();ctx.ellipse(p.x,p.y-p.depth/2,p.solid/2,p.depth/2,0,0,Math.PI*2);ctx.stroke();
        }else ctx.strokeRect(p.x-p.solid/2,p.y-p.depth,p.solid,p.depth);
      }
      const handles=tool==='hitbox'?[[p.x+Math.max((p.solid||0)/2,12/zoom),p.y-(p.depth||0)/2],[p.x,p.y-Math.max(p.depth||0,12/zoom)]]:p.doorSide==='v'?[[p.x,p.y-p.h/2+p.w/2],[p.x+p.h/2,p.y-p.h/2]]:[[p.x+p.w/2,p.y-p.h/2],[p.x,p.y-p.h]];
      ctx.fillStyle=tool==='hitbox'?'#ffb65a':'#60e3ec';
      for(const [x,y] of handles){ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();}
    }
    ctx.restore();
    if(data.props.some(p=>p.frames?.length>1)&&!animTimer)animTimer=setTimeout(()=>{animTimer=null;redraw();},33);
  }
  function history(){
    edited=true;
    document.getElementById('groupTarget').dataset.index='';
    undoStack.push(snapshot());
    if(undoStack.length>50)undoStack.shift();
    redoStack.length=0;
    buttons();
  }
  function buttons(){
    document.getElementById('undo').disabled=!undoStack.length;
    document.getElementById('redo').disabled=!redoStack.length;
  }
  function save(){
    edited=true;
    for(let i=data.props.length-1;i>=0;i--){
      const p=data.props[i];
      if(!p.mount||data.edges.some(e=>e.x===p.mount.x&&e.y===p.mount.y&&e.side===p.mount.side))continue;
      if(p.image==='LobbyWindow'){
        data.props.splice(i,1);
        if(selected===i)selected=-1;
        else if(selected>i)selected--;
      }else delete p.mount;
    }
    const failed=draft.readyState==='done'&&draft.error;
    if(draft.readyState==='done'&&!failed){
      const write=draft.result.transaction('maps','readwrite');
      write.objectStore('maps').put(data,'map');
      write.onabort=()=>status.textContent='임시 저장 실패 · 맵 저장으로 파일을 내려받아 주세요';
    }
    status.textContent=failed?'임시 저장 실패 · 맵 내보내기로 저장하세요':'이 브라우저에 저장됨';
    placed();fieldsUpdate();redraw();
  }
  function restore(stack,other){
    if(!stack.length)return;
    other.push(snapshot());
    const item=stack.pop();
    Object.assign(data,JSON.parse(item.body),{images:item.images});
    syncAssets();
    selected=Math.min(selected,data.props.length-1);
    selectedWall=Math.min(selectedWall,data.edges.length-1);
    document.getElementById('groupTarget').dataset.index='';
    buttons();save();
  }
  function fieldsUpdate(){
    const p=data.props[selected];
    const edge=data.edges[selectedWall];
    document.getElementById('empty').hidden=!!p||!!edge;
    document.getElementById('propPanel').hidden=!p;
    document.getElementById('wallPanel').hidden=!edge;
    if(edge){
      document.getElementById('wallName').textContent=`벽 · ${edge.x}, ${edge.y} · ${edge.side}`;
      document.getElementById('wallKind').value=wallTypes.find(key=>data.walls[key]===data.walls[edge.name]);
    }
    studio.syncLink();
    if(!p)return;
    document.getElementById('propName').textContent=p.image+' · '+(selected+1);
    for(const input of fields)input.value=p[input.dataset.field]??0;
    document.getElementById('ground').checked=!!p.ground;
    document.getElementById('flipX').checked=!!p.flipX;
    document.getElementById('shape').value=p.shape||'rect';
    const model=p.model||p.image;
    document.getElementById('modelName').value=model;
    document.getElementById('modelCount').textContent=`(${data.props.filter(obj=>(obj.model||obj.image)===model).length}개)`;
    document.getElementById('mount').checked=!!p.mount;
    document.getElementById('mount').disabled=p.image==='LobbyWindow'&&!!p.mount;
    document.getElementById('fps').value=p.fps||4;
    const appearance=document.getElementById('appearance');
    const imageNames=Object.keys(paths).filter(name=>name!=='LobbyWindowMask').join('|');
    if(appearance.dataset.names!==imageNames){appearance.replaceChildren(...imageNames.split('|').map(name=>new Option(name,name)));appearance.dataset.names=imageNames;}
    appearance.value=p.image;
    const frames=p.frames?.length>1?p.frames:[p.image],frameList=document.getElementById('frameList'),part=document.createDocumentFragment();
    frames.forEach((name,i)=>{
      const row=document.createElement('div'),img=document.createElement('img'),label=document.createElement('span');
      row.className='line';img.src=paths[name]||'';label.textContent=`${i+1}. ${name}`;row.append(img,label);
      if(i>1){const up=document.createElement('button');up.textContent='↑';up.addEventListener('click',()=>{const next=[...frames];[next[i-1],next[i]]=[next[i],next[i-1]];history();setFrames(next);save();});row.append(up);}
      if(i>0&&i<frames.length-1){const down=document.createElement('button');down.textContent='↓';down.addEventListener('click',()=>{const next=[...frames];[next[i+1],next[i]]=[next[i],next[i+1]];history();setFrames(next);save();});row.append(down);}
      if(i>0){const remove=document.createElement('button');remove.textContent='×';remove.addEventListener('click',()=>{const next=frames.filter((_,n)=>n!==i);history();setFrames(next);save();});row.append(remove);}
      part.append(row);
    });
    frameList.replaceChildren(part);
    const target=document.getElementById('groupTarget');
    if(target.dataset.index!==String(selected)){
      const options=[new Option('그룹 없음','')],groups=new Set();
      if(p.group){options.push(new Option(p.group,`g:${p.group}`));groups.add(p.group);}
      data.props.forEach((obj,i)=>{
        if(i===selected||obj.ground!==p.ground)return;
        if(obj.group){
          if(!groups.has(obj.group)){options.push(new Option(obj.group,`g:${obj.group}`));groups.add(obj.group);}
        }else options.push(new Option(`${i+1}. ${obj.image}와 새 그룹`,`p:${i}`));
      });
      target.replaceChildren(...options);target.dataset.index=String(selected);
    }
    target.value=p.group?`g:${p.group}`:'';
    document.getElementById('groupLayer').value=p.layer??0;
    document.getElementById('groupLayer').disabled=!p.group;
    document.getElementById('layerDown').disabled=!p.group;
    document.getElementById('layerUp').disabled=!p.group;
  }
  function placed(){
    const list=document.getElementById('placedList'),q=document.getElementById('placedSearch').value.trim().toLowerCase();
    const part=document.createDocumentFragment(),scroll=list.scrollTop;
    for(const {p,i} of ordered()){
      if(q&&!p.image.toLowerCase().includes(q))continue;
      const button=document.createElement('button');
      button.type='button';button.textContent=(i+1)+'. '+p.image+(p.group?` · ${p.group} / ${p.layer??0}`:'');
      button.classList.toggle('active',i===selected);
      button.addEventListener('click',()=>{selected=i;selectedWall=-1;camX=p.x;camY=p.y;setTool('select');fieldsUpdate();placed();redraw();document.body.classList.remove('left-open');});
      part.append(button);
    }
    list.replaceChildren(part);list.scrollTop=scroll;
  }
  function setTool(next){
    tool=next;
    for(const button of document.querySelectorAll('#tools button'))button.classList.toggle('active',button.dataset.tool===tool);
    document.getElementById('tilePane').hidden=tool!=='tile';
    document.getElementById('spritePane').hidden=tool!=='sprite';
    document.getElementById('doorPane').hidden=tool!=='door';
    document.getElementById('wallPane').hidden=tool!=='wall';
    document.getElementById('placedFolder').open=tool==='select'||tool==='pan';
    view.style.cursor=tool==='pan'?'grab':tool==='sprite'||tool==='door'||tool==='tile'||tool==='wall'?'crosshair':'default';
    redraw();
  }
  function tiles(){
    const list=document.getElementById('tileList'),part=document.createDocumentFragment();
    for(const name of ['',...Object.keys(data.tiles)]){
      const button=document.createElement('button');
      button.type='button';button.textContent=name||'지우기';button.classList.toggle('active',tile===name);
      button.addEventListener('click',()=>{tile=name;tiles();setTool('tile');});
      part.append(button);
    }
    list.replaceChildren(part);
  }
  function sprites(){
    const list=document.getElementById('spriteList'),q=document.getElementById('spriteSearch').value.trim().toLowerCase(),part=document.createDocumentFragment(),scroll=list.scrollTop;
    for(const p of templates){
      if(!paths[p.image])continue;
      if(q&&!p.image.toLowerCase().includes(q))continue;
      const item=document.createElement('div'),button=document.createElement('button'),download=document.createElement('button'),preview=document.createElement('canvas'),label=document.createElement('span');
      item.className='spriteItem';button.className='pick';download.className='download';
      button.type='button';download.type='button';download.textContent='PNG';download.setAttribute('aria-label',`${p.image} PNG 추출`);preview.width=80;preview.height=54;label.textContent=p.image;
      button.classList.toggle('active',sprite===p);
      const paint=()=>{
        const img=assets[p.image];
        if(!img?.naturalWidth)return;
        const sw=p.sw||img.naturalWidth,sh=p.sh||img.naturalHeight,scale=Math.min(76/sw,50/sh);
        const c=preview.getContext('2d');c.clearRect(0,0,80,54);
        c.drawImage(img,p.sx||0,p.sy||0,sw,sh,(80-sw*scale)/2,(54-sh*scale)/2,sw*scale,sh*scale);
      };
      paint();assets[p.image]?.addEventListener('load',paint,{once:true});
      button.append(preview,label);
      button.addEventListener('click',()=>{
        sprite=p;
        const attach=document.getElementById('wallAttach');
        attach.disabled=p.image==='LobbyWindow';
        if(attach.disabled)attach.checked=true;
        sprites();setTool('sprite');document.body.classList.remove('left-open');
      });
      download.addEventListener('click',()=>downloadPng(p));
      item.append(button,download);part.append(item);
    }
    list.replaceChildren(part);list.scrollTop=scroll;
  }
  function selectAt(x,y){
    const items=ordered();
    for(let i=items.length-1;i>=0;i--){
      const {p,i:idx}=items[i];
      if(p.doorSide==='v'){
        if(Math.abs(x-p.x)<Math.max(8/zoom,3)&&y>=p.y-p.h/2-p.w/2&&y<=p.y-p.h/2+p.w/2)return idx;
      }else if(x>=p.x-p.w/2&&x<=p.x+p.w/2&&y>=p.y-p.h&&y<=p.y)return idx;
    }
    return -1;
  }
  function paintTile(x,y){
    const t=data.tile,col=Math.floor(x/t),row=Math.floor(y/t);
    if(!data.grid[row]||col<0||col>=data.grid[row].length)return false;
    const old=data.grid[row][col];
    if(old===tile)return false;
    data.grid[row][col]=tile;
    for(const [dx,dy,side,opposite] of [[0,-1,'north','south'],[1,0,'east','west'],[0,1,'south','north'],[-1,0,'west','east']]){
      const nx=col+dx,ny=row+dy,next=data.grid[ny]?.[nx]||'';
      const own=data.edges.findIndex(e=>e.x===col*t&&e.y===row*t&&e.side===side);
      const other=data.edges.findIndex(e=>e.x===nx*t&&e.y===ny*t&&e.side===opposite);
      if(!tile){
        if(own>=0)data.edges.splice(own,1);
        if(next&&other<0)data.edges.push({x:nx*t,y:ny*t,side:opposite,name:next});
      }else if(!next){
        if(own<0)data.edges.push({x:col*t,y:row*t,side,name:tile});
        else data.edges[own].name=tile;
      }else{
        if(!old&&other>=0)data.edges.splice(other,1);
        if(own>=0)data.edges[own].name=tile;
      }
    }
    return true;
  }
  function chooseWall(x,y){
    const t=data.tile,col=Math.floor(x/t),row=Math.floor(y/t);
    if(!data.grid[row]?.[col])return;
    const ox=x/t-col,oy=y/t-row;
    const distances=[oy,1-ox,1-oy,ox],side=['north','east','south','west'][distances.indexOf(Math.min(...distances))];
    let i=data.edges.findIndex(e=>e.x===col*t&&e.y===row*t&&e.side===side);
    if(i<0){
      const [dx,dy,other]=side==='north'?[0,-1,'south']:side==='east'?[1,0,'west']:side==='south'?[0,1,'north']:[-1,0,'east'];
      i=data.edges.findIndex(e=>e.x===(col+dx)*t&&e.y===(row+dy)*t&&e.side===other);
    }
    selected=-1;
    if(i>=0)selectedWall=i;
    else{
      history();data.edges.push({x:col*t,y:row*t,side,name:document.getElementById('wallBrush').value});
      selectedWall=data.edges.length-1;save();
    }
    fieldsUpdate();placed();redraw();
  }
  function doorSnap(x,y){
    const t=data.tile,col=Math.floor(x/t),row=Math.floor(y/t);
    if(!data.grid[row]?.[col])return null;
    const ox=x/t-col,oy=y/t-row,dist=[oy,1-ox,1-oy,ox];
    const side=['north','east','south','west'][dist.indexOf(Math.min(...dist))];
    return side==='north'||side==='south'?{x:(col+.5)*t,y:(row+(side==='south'?1:0))*t,doorSide:'h'}:{x:(col+(side==='east'?1:0))*t,y:(row+1)*t,doorSide:'v'};
  }
  function clearDoorWall(door){
    const t=data.tile;
    data.edges=data.edges.filter(e=>door.doorSide==='h'?!(e.x===door.x-t/2&&e.y+(e.side==='south'?t:0)===door.y&&(e.side==='north'||e.side==='south')):!(e.x+(e.side==='east'?t:0)===door.x&&e.y===door.y-t&&(e.side==='west'||e.side==='east')));
  }
  function wallAt(x,y,limit){
    let found=null,dist=limit;
    for(const edge of data.edges){
      const horizontal=edge.side==='north'||edge.side==='south',wx=edge.x+(edge.side==='east'?data.tile:0),wy=edge.y+(edge.side==='south'?data.tile:0);
      const left=horizontal?edge.x:wx-7,right=horizontal?edge.x+data.tile:wx+7;
      const top=horizontal?wy-64:edge.y,bottom=horizontal?wy:edge.y+data.tile;
      const dx=Math.max(left,Math.min(right,x)),dy=Math.max(top,Math.min(bottom,y));
      const next=Math.hypot(x-dx,y-dy)+Math.hypot(x-(left+right)/2,y-(top+bottom)/2)*.0001;
      if(next<dist){dist=next;found={edge};}
    }
    return found;
  }
  function remove(){
    if(selectedWall>=0){history();data.edges.splice(selectedWall,1);selectedWall=-1;save();return;}
    if(selected<0)return;
    history();data.props.splice(selected,1);selected=-1;save();
  }
  function scaleProp(p,factor){
    for(const key of ['w','h','solid','depth'])if(p[key]!==undefined)p[key]=Math.round(p[key]*factor*100)/100;
  }
  function down(event){
    event.preventDefault();
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    canvas.setPointerCapture(event.pointerId);
    if(pointers.size===2){
      const [a,b]=[...pointers.values()];
      pinch={dist:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};drag=null;return;
    }
    if(pointers.size>2)return;
    const p=point(event);
    if(tool==='pan'||space||event.button===1||event.button===2){drag={kind:'pan',x:event.clientX,y:event.clientY};return;}
    if(tool==='tile'){
      if(data.grid[Math.floor(p.y/data.tile)]?.[Math.floor(p.x/data.tile)]===tile)return;
      history();selectedWall=-1;paintTile(p.x,p.y);drag={kind:'tile'};save();return;
    }
    if(tool==='wall'){chooseWall(p.x,p.y);return;}
    if(tool==='door'){
      const spot=doorSnap(p.x,p.y),h=data.tile;
      if(!spot){status.textContent='타일 안쪽의 벽 칸을 눌러 주세요';return;}
      const existing=data.props.findIndex(obj=>obj.door&&obj.x===spot.x&&obj.y===spot.y&&obj.doorSide===spot.doorSide);
      if(existing>=0){selected=existing;selectedWall=-1;fieldsUpdate();placed();redraw();return;}
      history();clearDoorWall(spot);
      data.props.push({image:'Door',...spot,w:h,h,solid:0,depth:0,door:true,flipX:document.getElementById('doorFlip').checked});
      selected=data.props.length-1;selectedWall=-1;save();return;
    }
    if(tool==='sprite'){
      if(!sprite)return;
      const attach=document.getElementById('wallAttach').checked||sprite.image==='LobbyWindow';
      const wall=attach?wallAt(p.x,p.y,Math.max(30,15/zoom)):null;
      if(attach&&!wall){status.textContent='벽 근처를 눌러 배치해 주세요';return;}
      const img=assets[sprite.image],base=sprite.w||(sprite.image==='LobbyWindow'?66:Math.min(120,img?.naturalWidth||72)),height=sprite.h||(sprite.image==='LobbyWindow'?52.8:Math.min(120,img?.naturalHeight||72));
      const prop={image:sprite.image,x:Math.round(p.x),y:Math.round(p.y+(wall?height/2:0)),w:base,h:height,solid:sprite.solid||0,depth:sprite.depth||0};
      for(const key of ['sx','sy','sw','sh','shape','ground','flipX'])if(sprite[key]!==undefined)prop[key]=sprite[key];
      if(wall){prop.mount={x:wall.edge.x,y:wall.edge.y,side:wall.edge.side};prop.ground=false;}
      history();data.props.push(prop);selected=data.props.length-1;selectedWall=-1;setTool('select');save();fieldsUpdate();return;
    }
    if(selected>=0){
      const obj=data.props[selected],handles=tool==='hitbox'?[[obj.x+Math.max((obj.solid||0)/2,12/zoom),obj.y-(obj.depth||0)/2,'solid'],[obj.x,obj.y-Math.max(obj.depth||0,12/zoom),'depth']]:obj.doorSide==='v'?[[obj.x,obj.y-obj.h/2+obj.w/2,'w'],[obj.x+obj.h/2,obj.y-obj.h/2,'h']]:[[obj.x+obj.w/2,obj.y-obj.h/2,'w'],[obj.x,obj.y-obj.h,'h']];
      const handle=handles.find(([x,y])=>Math.hypot((p.x-x)*zoom,(p.y-y)*zoom)<12);
      if(handle){drag={kind:handle[2],index:selected,changed:false};return;}
    }
    selected=selectAt(p.x,p.y);selectedWall=-1;fieldsUpdate();placed();redraw();
    if(selected>=0&&tool==='select'){const obj=data.props[selected];drag={kind:'move',index:selected,dx:p.x-obj.x,dy:p.y-obj.y,changed:false};}
  }
  function move(event){
    if(!pointers.has(event.pointerId))return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pinch&&pointers.size>=2){
      const [a,b]=[...pointers.values()],dist=Math.hypot(a.x-b.x,a.y-b.y),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
      camX-=(x-pinch.x)/zoom;camY-=(y-pinch.y)/zoom;
      zoomAt(x,y,zoom*dist/pinch.dist);
      pinch={dist,x,y};return;
    }
    if(!drag)return;
    if(drag.kind==='pan'){
      camX-=(event.clientX-drag.x)/zoom;camY-=(event.clientY-drag.y)/zoom;
      drag.x=event.clientX;drag.y=event.clientY;redraw();return;
    }
    const p=point(event);
    if(drag.kind==='tile'){
      if(data.grid[Math.floor(p.y/data.tile)]?.[Math.floor(p.x/data.tile)]!==tile&&paintTile(p.x,p.y))save();
      return;
    }
    const obj=data.props[drag.index];
    if(!obj)return;
    if(!drag.changed){history();drag.changed=true;}
    if(drag.kind==='move'){
      const x=p.x-drag.dx,y=p.y-drag.dy,wall=obj.image==='LobbyWindow'&&obj.mount?wallAt(x,y-obj.h/2,Math.max(30,15/zoom)):null;
      if(obj.door){const spot=doorSnap(p.x,p.y);if(spot){Object.assign(obj,spot);drag.snap=spot;}}
      else if(wall){obj.x=Math.round(x);obj.y=Math.round(y);obj.mount={x:wall.edge.x,y:wall.edge.y,side:wall.edge.side};}
      else if(obj.image!=='LobbyWindow'||!obj.mount){obj.x=Math.round(x);obj.y=Math.round(y);}
    }
    if(drag.kind==='w')obj.w=Math.max(1,Math.round(2*Math.abs(obj.doorSide==='v'?p.y-(obj.y-obj.h/2):p.x-obj.x)));
    if(drag.kind==='h')obj.h=Math.max(1,Math.round(obj.doorSide==='v'?2*Math.abs(p.x-obj.x):obj.y-p.y));
    if(drag.kind==='solid')obj.solid=Math.max(0,Math.round(2*Math.abs(p.x-obj.x)));
    if(drag.kind==='depth')obj.depth=Math.max(0,Math.round(obj.y-p.y));
    fieldsUpdate();redraw();
  }
  function up(event){
    pointers.delete(event.pointerId);
    if(pointers.size<2)pinch=null;
    if(drag?.snap)clearDoorWall(drag.snap);
    if(drag?.changed)save();
    drag=null;
  }
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  canvas.addEventListener('wheel',event=>{event.preventDefault();zoomAt(event.clientX,event.clientY,zoom*(event.deltaY<0?1.13:1/1.13));},{passive:false});
  for(const button of document.querySelectorAll('#tools button'))button.addEventListener('click',()=>setTool(button.dataset.tool));
  document.getElementById('zoomIn').addEventListener('click',()=>zoomAt(view.getBoundingClientRect().left+view.clientWidth/2,view.getBoundingClientRect().top+view.clientHeight/2,zoom*1.3));
  document.getElementById('zoomOut').addEventListener('click',()=>zoomAt(view.getBoundingClientRect().left+view.clientWidth/2,view.getBoundingClientRect().top+view.clientHeight/2,zoom/1.3));
  document.getElementById('fit').addEventListener('click',fit);
  document.getElementById('wallPreview').addEventListener('change',redraw);
  for(const [id,kind] of [['spriteFile','sprite'],['tileFile','tile'],['wallFile','wall']])document.getElementById(id).addEventListener('change',async event=>{
    const files=[...event.target.files];
    if(!files.length)return;
    history();
    const added=await addFiles(kind==='sprite'?files:files.slice(0,1));
    if(kind==='sprite'){
      sprite=templates.find(p=>p.image===added[0]);
      document.getElementById('wallAttach').disabled=false;
      document.getElementById('wallAttach').checked=false;
      setTool('sprite');
    }
    if(kind==='tile'){
      let key=`tile_${added[0]}`,n=2;
      while(data.tiles[key])key=`tile_${added[0]}_${n++}`;
      data.tiles[key]=added[0];tile=key;setTool('tile');
    }
    if(kind==='wall'){
      let key=`wall_${added[0]}`,n=2;
      while(data.walls[key])key=`wall_${added[0]}_${n++}`;
      data.walls[key]=added[0];setTool('wall');
      syncAssets();document.getElementById('wallBrush').value=key;
    }else syncAssets();
    save();event.target.value='';
  });
  document.getElementById('wallKind').addEventListener('change',event=>{
    if(selectedWall<0)return;
    history();data.edges[selectedWall].name=event.target.value;save();
  });
  document.getElementById('removeWall').addEventListener('click',()=>{
    if(selectedWall<0)return;
    history();data.edges.splice(selectedWall,1);selectedWall=-1;save();
  });
  document.getElementById('spriteSearch').addEventListener('input',sprites);
  document.getElementById('downloadSprite').addEventListener('click',()=>{if(selected>=0)downloadPng(data.props[selected]);});
  document.getElementById('placedSearch').addEventListener('input',placed);
  document.getElementById('undo').addEventListener('click',()=>restore(undoStack,redoStack));
  document.getElementById('redo').addEventListener('click',()=>restore(redoStack,undoStack));
  document.getElementById('allModel').addEventListener('change',fieldsUpdate);
  document.getElementById('modelName').addEventListener('change',event=>{
    if(selected<0||!event.target.value.trim())return;
    history();for(const p of targets())p.model=event.target.value.trim();save();
  });
  document.getElementById('appearance').addEventListener('change',event=>{
    if(selected<0)return;
    const changes=targets(),walls=event.target.value==='LobbyWindow'?changes.map(p=>wallAt(p.x,p.y-p.h/2,data.tile*2)):[];
    if(walls.some(wall=>!wall)){status.textContent='창문을 붙일 스프라이트를 벽 근처로 옮겨 주세요';event.target.value=data.props[selected].image;return;}
    const model=data.props[selected].model||data.props[selected].image;
    history();
    for(const [i,p] of changes.entries()){
      p.model=model;p.image=event.target.value;
      for(const key of ['sx','sy','sw','sh','frames'])delete p[key];
      if(walls[i]){p.mount={x:walls[i].edge.x,y:walls[i].edge.y,side:walls[i].edge.side};p.ground=false;delete p.group;delete p.layer;}
    }
    save();
  });
  document.getElementById('mount').addEventListener('change',event=>{
    if(selected<0)return;
    const p=data.props[selected],wall=event.target.checked?wallAt(p.x,p.y-p.h/2,data.tile*2):null;
    if(p.image==='LobbyWindow'&&!event.target.checked){event.target.checked=true;return;}
    if(event.target.checked&&!wall){event.target.checked=false;status.textContent='스프라이트를 벽 근처로 옮긴 뒤 부착해 주세요';return;}
    history();
    if(wall){p.mount={x:wall.edge.x,y:wall.edge.y,side:wall.edge.side};p.ground=false;delete p.group;delete p.layer;}
    else delete p.mount;
    save();
  });
  document.getElementById('fps').addEventListener('change',event=>{
    if(selected<0)return;
    const value=Number(event.target.value);
    if(!Number.isFinite(value)||value<1)return;
    history();for(const p of targets())p.fps=value;save();
  });
  document.getElementById('frameFiles').addEventListener('change',async event=>{
    if(selected<0||!event.target.files.length)return;
    history();const frames=[...(data.props[selected].frames||[data.props[selected].image]),...await addFiles([...event.target.files])];
    setFrames(frames);syncAssets();save();event.target.value='';
  });
  for(const input of fields)input.addEventListener('change',()=>{
    if(selected<0)return;
    const value=Number(input.value),key=input.dataset.field;
    if(!Number.isFinite(value))return;
    history();
    for(const p of ['x','y'].includes(key)?[data.props[selected]]:targets()){
      p[key]=['w','h'].includes(key)?Math.max(1,value):['solid','depth'].includes(key)?Math.max(0,value):value;
      if(['x','y'].includes(key)&&p.image==='LobbyWindow'&&p.mount){
        const wall=wallAt(p.x,p.y-p.h/2,data.tile*2);
        if(wall)p.mount={x:wall.edge.x,y:wall.edge.y,side:wall.edge.side};
      }
    }
    save();
  });
  for(const id of ['ground','flipX','shape'])document.getElementById(id).addEventListener('change',event=>{
    if(selected<0)return;
    history();
    for(const p of targets()){
      p[id]=id==='shape'?event.target.value:event.target.checked;
      if(id==='ground'){delete p.group;delete p.layer;}
    }
    document.getElementById('groupTarget').dataset.index='';save();
  });
  document.getElementById('groupTarget').addEventListener('change',event=>{
    if(selected<0)return;
    const p=data.props[selected],value=event.target.value;
    history();
    if(!value){delete p.group;delete p.layer;}
    else{
      let group=value.slice(2);
      if(value.startsWith('p:')){
        const ids=new Set(data.props.map(obj=>obj.group));
        let n=1;
        while(ids.has(`그룹 ${n}`))n++;
        group=`그룹 ${n}`;
        const other=data.props[Number(value.slice(2))];
        other.group=group;other.layer=0;
      }
      p.group=group;
      p.layer=Math.max(-1,...data.props.filter(obj=>obj.group===group&&obj!==p).map(obj=>obj.layer??0))+1;
    }
    event.target.dataset.index='';save();
  });
  document.getElementById('groupLayer').addEventListener('change',event=>{
    if(selected<0||!data.props[selected].group)return;
    const value=Number(event.target.value);
    if(!Number.isInteger(value))return;
    history();data.props[selected].layer=value;save();
  });
  for(const [id,step] of [['layerDown',-1],['layerUp',1]])document.getElementById(id).addEventListener('click',()=>{
    if(selected<0||!data.props[selected].group)return;
    const p=data.props[selected],members=data.props.filter(obj=>obj.group===p.group).sort((a,b)=>(a.layer||0)-(b.layer||0)||data.props.indexOf(a)-data.props.indexOf(b));
    const i=members.indexOf(p);
    if(!members[i+step])return;
    history();members.splice(i,1);members.splice(i+step,0,p);
    members.forEach((obj,n)=>obj.layer=n);save();
  });
  document.getElementById('scale').addEventListener('change',event=>{
    if(selected<0)return;
    const factor=Number(event.target.value)/100;
    if(!Number.isFinite(factor)||factor<=0)return;
    history();for(const p of targets())scaleProp(p,factor);event.target.value=100;save();
  });
  document.getElementById('duplicate').addEventListener('click',()=>{
    if(selected<0)return;
    const prop={...data.props[selected],x:data.props[selected].x+24,y:data.props[selected].y+24};
    delete prop.bin;
    if(prop.mission)prop.mission={...prop.mission};
    history();data.props.push(prop);selected=data.props.length-1;selectedWall=-1;save();
  });
  document.getElementById('remove').addEventListener('click',remove);
  document.getElementById('export').addEventListener('click',()=>{
    const file=new Blob(['var mapData='+JSON.stringify(data)+';\nif(typeof module!==\'undefined\')module.exports=mapData;\n'],{type:'application/javascript'});
    const url=URL.createObjectURL(file),link=document.createElement('a');
    link.href=url;link.download='map-data.js';link.click();URL.revokeObjectURL(url);
    status.textContent='맵과 미션을 map-data.js로 내보냈습니다';
  });
  document.getElementById('import').addEventListener('click',()=>document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change',async event=>{
    const file=event.target.files[0];
    if(!file)return;
    try{
      const text=(await file.text()).trim();
      const value=JSON.parse(text.startsWith('{')?text:text.slice(text.indexOf('=')+1,text.lastIndexOf(';\nif(')));
      if(!Array.isArray(value.grid)||!Array.isArray(value.props)||!Array.isArray(value.edges))throw Error();
      history();data={...start,...value};selected=-1;selectedWall=-1;syncAssets();save();fit();
    }catch{status.textContent='맵 파일을 읽을 수 없습니다';}
    event.target.value='';
  });
  document.getElementById('reset').addEventListener('click',()=>{
    if(!confirm('작업 중인 맵을 배포된 원본으로 복원하시겠습니까?'))return;
    history();data=JSON.parse(JSON.stringify(start));selected=-1;selectedWall=-1;syncAssets();save();fit();
  });
  document.getElementById('paletteToggle').addEventListener('click',()=>{document.body.classList.toggle('left-open');document.body.classList.remove('right-open');});
  document.getElementById('inspectorToggle').addEventListener('click',()=>{document.body.classList.toggle('right-open');document.body.classList.remove('left-open');});
  window.addEventListener('keydown',event=>{
    if(event.target.closest?.('input,select,button,textarea,summary,dialog'))return;
    if(!document.getElementById('missionMode').hidden){
      if((event.ctrlKey||event.metaKey)&&['KeyZ','KeyY'].includes(event.code)){
        event.preventDefault();document.getElementById(event.shiftKey||event.code==='KeyY'?'missionRedo':'missionUndo').click();
      }
      return;
    }
    if(event.code==='Space'){space=true;event.preventDefault();}
    if((event.ctrlKey||event.metaKey)&&event.code==='KeyZ'){event.preventDefault();restore(event.shiftKey?redoStack:undoStack,event.shiftKey?undoStack:redoStack);}
    if((event.ctrlKey||event.metaKey)&&event.code==='KeyY'){event.preventDefault();restore(redoStack,undoStack);}
    if(event.code==='Delete'||event.code==='Backspace')remove();
    if(event.code==='Escape'){selected=-1;selectedWall=-1;fieldsUpdate();placed();setTool('select');}
  });
  window.addEventListener('keyup',event=>{if(event.code==='Space')space=false;});
  window.addEventListener('blur',()=>space=false);
  const studio=missionEditor({
    assets,data:()=>data,prop:()=>data.props[selected],images:()=>Object.keys(paths).sort(),
    edit(fn){history();fn(data);save();},
    undo:()=>restore(undoStack,redoStack),redo:()=>restore(redoStack,undoStack),
    history:()=>[undoStack.length,redoStack.length],
    async upload(files,apply){
      try{
        const images=await readImages(files);
        history();apply(addImages(images));save();sprites();return true;
      }catch{status.textContent='이미지를 열 수 없습니다. PNG, JPEG, WebP 파일을 확인해 주세요.';return false;}
    }
  });
  for(const button of document.querySelectorAll('[data-drawer]')){
    button.onclick=()=>document.body.classList.remove(button.dataset.drawer+'-open');
  }
  new ResizeObserver(resize).observe(view);
  syncAssets();placed();fieldsUpdate();buttons();setTool('select');fit();
})();

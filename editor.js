(() => {
  const canvas=document.getElementById('mapCanvas'),ctx=canvas.getContext('2d'),view=document.getElementById('view');
  const status=document.getElementById('status'),fields=document.querySelectorAll('[data-field]');
  const start=JSON.parse(JSON.stringify(mapData));
  const saved=localStorage.getItem('risungMapDraft');
  let data=saved?{...start,...JSON.parse(saved)}:JSON.parse(JSON.stringify(start));
  let tool='select',tile='hall',sprite=null,selected=-1,drag=null,space=false,pinch=null;
  let zoom=1,camX=data.grid[0].length*data.tile/2,camY=data.grid.length*data.tile/2;
  const pointers=new Map(),undoStack=[],redoStack=[],assets={};
  const paths={...mapImages,RichDecor:'/rich-decor.png',MedicalDecor:'/medical-decor.png'};
  const names=[...new Set([...Object.keys(paths),...data.props.map(p=>p.image)])];
  const examples=new Map();
  for(const p of start.props){
    const key=[p.image,p.sx??'',p.sy??'',p.sw??'',p.sh??''].join(':');
    if(!examples.has(key))examples.set(key,p);
  }
  for(const name of names)if(!examples.has(name+'::::'))examples.set(name+'::::',{image:name});
  const templates=[...examples.values()];
  let scheduled=false;
  function redraw(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;draw();});
  }
  for(const [name,src] of Object.entries(paths)){
    const img=new Image();
    img.addEventListener('load',redraw);
    img.src=src;
    assets[name]=img;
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
    const img=assets[obj.image];
    if(!img?.naturalWidth)return;
    ctx.save();
    if(obj.flipX){ctx.translate(obj.x,obj.y);ctx.scale(-1,1);}
    const x=obj.flipX?-obj.w/2:obj.x-obj.w/2,y=obj.flipX?-obj.h:obj.y-obj.h;
    if(obj.sw)ctx.drawImage(img,obj.sx,obj.sy,obj.sw,obj.sh,x,y,obj.w,obj.h);
    else ctx.drawImage(img,x,y,obj.w,obj.h);
    ctx.restore();
  }
  function ordered(){
    return data.props.map((p,i)=>({p,i})).sort((a,b)=>(a.p.ground?0:1)-(b.p.ground?0:1)||a.p.y-b.p.y||a.i-b.i);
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
    const props=ordered();
    for(const {p} of props)if(p.ground)image(p);
    ctx.strokeStyle='#b7d5df';ctx.lineWidth=Math.max(2,3/zoom);ctx.beginPath();
    for(const edge of data.edges){
      const x=edge.x+(edge.side==='east'?tileSize:0),y=edge.y+(edge.side==='south'?tileSize:0);
      if(x<camX-w/(2*zoom)-tileSize||x>camX+w/(2*zoom)+tileSize||y<camY-h/(2*zoom)-tileSize||y>camY+h/(2*zoom)+tileSize)continue;
      ctx.moveTo(x,y);
      if(edge.side==='north'||edge.side==='south')ctx.lineTo(x+tileSize,y);
      else ctx.lineTo(x,y+tileSize);
    }
    ctx.stroke();
    for(const {p} of props)if(!p.ground)image(p);
    if(selected>=0){
      const p=data.props[selected],radius=7/zoom;
      ctx.lineWidth=2/zoom;ctx.strokeStyle='#60e3ec';ctx.strokeRect(p.x-p.w/2,p.y-p.h,p.w,p.h);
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
      const handles=tool==='hitbox'?[[p.x+Math.max((p.solid||0)/2,12/zoom),p.y-(p.depth||0)/2],[p.x,p.y-Math.max(p.depth||0,12/zoom)]]:[[p.x+p.w/2,p.y-p.h/2],[p.x,p.y-p.h]];
      ctx.fillStyle=tool==='hitbox'?'#ffb65a':'#60e3ec';
      for(const [x,y] of handles){ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();}
    }
    ctx.restore();
  }
  function history(){
    undoStack.push(JSON.stringify({grid:data.grid,props:data.props,edges:data.edges}));
    if(undoStack.length>50)undoStack.shift();
    redoStack.length=0;
    buttons();
  }
  function buttons(){
    document.getElementById('undo').disabled=!undoStack.length;
    document.getElementById('redo').disabled=!redoStack.length;
  }
  function save(){
    localStorage.setItem('risungMapDraft',JSON.stringify({grid:data.grid,props:data.props,edges:data.edges}));
    status.textContent='임시 저장됨 · 맵 저장으로 파일 내보내기';
    placed();fieldsUpdate();redraw();
  }
  function restore(stack,other){
    if(!stack.length)return;
    other.push(JSON.stringify({grid:data.grid,props:data.props,edges:data.edges}));
    Object.assign(data,JSON.parse(stack.pop()));
    selected=Math.min(selected,data.props.length-1);
    buttons();save();
  }
  function fieldsUpdate(){
    const p=data.props[selected];
    document.getElementById('empty').hidden=!!p;
    document.getElementById('propPanel').hidden=!p;
    if(!p)return;
    document.getElementById('propName').textContent=p.image+' · '+(selected+1);
    for(const input of fields)input.value=p[input.dataset.field]??0;
    document.getElementById('ground').checked=!!p.ground;
    document.getElementById('flipX').checked=!!p.flipX;
    document.getElementById('shape').value=p.shape||'rect';
  }
  function placed(){
    const list=document.getElementById('placedList'),q=document.getElementById('placedSearch').value.trim().toLowerCase();
    const part=document.createDocumentFragment();
    data.props.forEach((p,i)=>{
      if(q&&!p.image.toLowerCase().includes(q))return;
      const button=document.createElement('button');
      button.type='button';button.textContent=(i+1)+'. '+p.image;
      button.classList.toggle('active',i===selected);
      button.addEventListener('click',()=>{selected=i;camX=p.x;camY=p.y;setTool('select');fieldsUpdate();placed();redraw();document.body.classList.remove('left-open');});
      part.append(button);
    });
    list.replaceChildren(part);
  }
  function setTool(next){
    tool=next;
    for(const button of document.querySelectorAll('#tools button'))button.classList.toggle('active',button.dataset.tool===tool);
    document.getElementById('tilePane').hidden=tool!=='tile';
    document.getElementById('spritePane').hidden=tool!=='sprite';
    document.getElementById('wallPane').hidden=tool!=='wall';
    view.style.cursor=tool==='pan'?'grab':tool==='sprite'||tool==='tile'||tool==='wall'?'crosshair':'default';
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
    const list=document.getElementById('spriteList'),q=document.getElementById('spriteSearch').value.trim().toLowerCase(),part=document.createDocumentFragment();
    for(const p of templates){
      if(q&&!p.image.toLowerCase().includes(q))continue;
      const button=document.createElement('button'),preview=document.createElement('canvas'),label=document.createElement('span');
      button.type='button';preview.width=80;preview.height=54;label.textContent=p.image;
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
      button.addEventListener('click',()=>{sprite=p;sprites();setTool('sprite');document.body.classList.remove('left-open');});
      part.append(button);
    }
    list.replaceChildren(part);
  }
  function selectAt(x,y){
    const items=ordered();
    for(let i=items.length-1;i>=0;i--){
      const {p,i:idx}=items[i];
      if(x>=p.x-p.w/2&&x<=p.x+p.w/2&&y>=p.y-p.h&&y<=p.y)return idx;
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
  function toggleWall(x,y){
    const t=data.tile,col=Math.floor(x/t),row=Math.floor(y/t);
    if(!data.grid[row]?.[col])return;
    const ox=x/t-col,oy=y/t-row;
    const distances=[oy,1-ox,1-oy,ox],side=['north','east','south','west'][distances.indexOf(Math.min(...distances))];
    const i=data.edges.findIndex(e=>e.x===col*t&&e.y===row*t&&e.side===side);
    history();
    if(i>=0)data.edges.splice(i,1);
    else data.edges.push({x:col*t,y:row*t,side,name:data.grid[row][col]});
    save();
  }
  function remove(){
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
      history();paintTile(p.x,p.y);drag={kind:'tile'};save();return;
    }
    if(tool==='wall'){toggleWall(p.x,p.y);return;}
    if(tool==='sprite'){
      if(!sprite)return;
      const img=assets[sprite.image],base=sprite.w||Math.min(120,img?.naturalWidth||72),height=sprite.h||Math.min(120,img?.naturalHeight||72);
      const prop={image:sprite.image,x:Math.round(p.x),y:Math.round(p.y),w:base,h:height,solid:sprite.solid||0,depth:sprite.depth||0};
      for(const key of ['sx','sy','sw','sh','shape','ground','flipX'])if(sprite[key]!==undefined)prop[key]=sprite[key];
      history();data.props.push(prop);selected=data.props.length-1;setTool('select');save();fieldsUpdate();return;
    }
    if(selected>=0){
      const obj=data.props[selected],handles=tool==='hitbox'?[[obj.x+Math.max((obj.solid||0)/2,12/zoom),obj.y-(obj.depth||0)/2,'solid'],[obj.x,obj.y-Math.max(obj.depth||0,12/zoom),'depth']]:[[obj.x+obj.w/2,obj.y-obj.h/2,'w'],[obj.x,obj.y-obj.h,'h']];
      const handle=handles.find(([x,y])=>Math.hypot((p.x-x)*zoom,(p.y-y)*zoom)<12);
      if(handle){drag={kind:handle[2],index:selected,changed:false};return;}
    }
    selected=selectAt(p.x,p.y);fieldsUpdate();placed();redraw();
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
    if(drag.kind==='move'){obj.x=Math.round(p.x-drag.dx);obj.y=Math.round(p.y-drag.dy);}
    if(drag.kind==='w')obj.w=Math.max(1,Math.round(2*Math.abs(p.x-obj.x)));
    if(drag.kind==='h')obj.h=Math.max(1,Math.round(obj.y-p.y));
    if(drag.kind==='solid')obj.solid=Math.max(0,Math.round(2*Math.abs(p.x-obj.x)));
    if(drag.kind==='depth')obj.depth=Math.max(0,Math.round(obj.y-p.y));
    fieldsUpdate();redraw();
  }
  function up(event){
    pointers.delete(event.pointerId);
    if(pointers.size<2)pinch=null;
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
  document.getElementById('spriteSearch').addEventListener('input',sprites);
  document.getElementById('placedSearch').addEventListener('input',placed);
  document.getElementById('undo').addEventListener('click',()=>restore(undoStack,redoStack));
  document.getElementById('redo').addEventListener('click',()=>restore(redoStack,undoStack));
  for(const input of fields)input.addEventListener('change',()=>{
    if(selected<0)return;
    const value=Number(input.value),key=input.dataset.field;
    if(!Number.isFinite(value))return;
    history();data.props[selected][key]=['w','h'].includes(key)?Math.max(1,value):['solid','depth'].includes(key)?Math.max(0,value):value;
    save();
  });
  for(const id of ['ground','flipX','shape'])document.getElementById(id).addEventListener('change',event=>{
    if(selected<0)return;
    history();data.props[selected][id]=id==='shape'?event.target.value:event.target.checked;save();
  });
  document.getElementById('scale').addEventListener('change',event=>{
    if(selected<0)return;
    const factor=Number(event.target.value)/100;
    if(!Number.isFinite(factor)||factor<=0)return;
    history();scaleProp(data.props[selected],factor);event.target.value=100;save();
  });
  document.getElementById('duplicate').addEventListener('click',()=>{
    if(selected<0)return;
    const prop={...data.props[selected],x:data.props[selected].x+24,y:data.props[selected].y+24};
    delete prop.bin;
    history();data.props.push(prop);selected=data.props.length-1;save();
  });
  document.getElementById('remove').addEventListener('click',remove);
  document.getElementById('export').addEventListener('click',()=>{
    const file=new Blob(['var mapData='+JSON.stringify(data)+';\nif(typeof module!==\'undefined\')module.exports=mapData;\n'],{type:'application/javascript'});
    const url=URL.createObjectURL(file),link=document.createElement('a');
    link.href=url;link.download='map-data.js';link.click();URL.revokeObjectURL(url);
    status.textContent='map-data.js 파일을 프로젝트에 넣으면 게임에 반영됩니다';
  });
  document.getElementById('import').addEventListener('click',()=>document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change',async event=>{
    const file=event.target.files[0];
    if(!file)return;
    const text=await file.text(),value=text.trim().startsWith('{')?JSON.parse(text):JSON.parse(text.slice(text.indexOf('=')+1,text.indexOf(';\nif(')));
    if(!Array.isArray(value.grid)||!Array.isArray(value.props)||!Array.isArray(value.edges))return;
    history();data={...start,...value};selected=-1;save();fit();event.target.value='';
  });
  document.getElementById('reset').addEventListener('click',()=>{
    history();data=JSON.parse(JSON.stringify(start));selected=-1;save();fit();
  });
  document.getElementById('paletteToggle').addEventListener('click',()=>{document.body.classList.toggle('left-open');document.body.classList.remove('right-open');});
  document.getElementById('inspectorToggle').addEventListener('click',()=>{document.body.classList.toggle('right-open');document.body.classList.remove('left-open');});
  window.addEventListener('keydown',event=>{
    if(event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement)return;
    if(event.code==='Space'){space=true;event.preventDefault();}
    if((event.ctrlKey||event.metaKey)&&event.code==='KeyZ'){event.preventDefault();restore(event.shiftKey?redoStack:undoStack,event.shiftKey?undoStack:redoStack);}
    if((event.ctrlKey||event.metaKey)&&event.code==='KeyY'){event.preventDefault();restore(redoStack,undoStack);}
    if(event.code==='Delete'||event.code==='Backspace')remove();
    if(event.code==='Escape'){selected=-1;fieldsUpdate();placed();setTool('select');}
  });
  window.addEventListener('keyup',event=>{if(event.code==='Space')space=false;});
  window.addEventListener('blur',()=>space=false);
  new ResizeObserver(resize).observe(view);
  tiles();sprites();placed();fieldsUpdate();buttons();setTool('select');fit();
})();

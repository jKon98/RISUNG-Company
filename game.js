import {createVillage} from './village.js';
import {segmentDistance,wallCross,pointVisible,rectView,drawItems} from './world.js';
import {media} from './media.js';
import {createMissions} from './missions.js';
import {createSettings} from './settings.js';
(() => {
  const canvas = document.getElementById('world');
  const outputCtx=canvas.getContext('2d');
  const renderCanvas=document.createElement('canvas');
  const ctx=renderCanvas.getContext('2d');
  const pixelScale=.55;
  const assets = {};
  assets.statusCrown=new Image();assets.statusCrown.src=media[0];
  assets.statusX=new Image();assets.statusX.src=media[1];
  assets.statusCheck=new Image();assets.statusCheck.src=media[2];
  assets.votePose=new Image(); assets.votePose.src=media[3];
  assets.dog=new Image(); assets.dog.src=media[4];
  assets.dogSit=new Image(); assets.dogSit.src=media[5];
  assets.cat=new Image(); assets.cat.src=media[6];
  assets.catSit=new Image(); assets.catSit.src=media[7];
  assets.kennel=new Image(); assets.kennel.src=media[8];
  assets.kennelRing=new Image(); assets.kennelRing.src=media[9];
  assets.shirt=new Image(); assets.shirt.src=media[10];
  assets.droppedShirt=new Image(); assets.droppedShirt.src=media[11];
  assets.paint=new Image(); assets.paint.src=media[12];
  assets.paintRing=new Image(); assets.paintRing.src=media[13];
  assets.report=new Image(); assets.report.src=media[14];
  assets.reportKey=new Image(); assets.reportKey.src=media[15];
  assets.bodyRing=new Image(); assets.bodyRing.src=media[16];
  const ghost=new Image();
  ghost.src=media[17];
  assets['kill.png']=new Image(); assets['kill.png'].src=media[18];
  assets['space.png']=new Image(); assets['space.png'].src=media[19];
  const deathSprite=new Image();
  deathSprite.src=media[20];
  assets['hats.png'] = new Image(); assets['hats.png'].src = media[21];
  assets['cloth.png'] = new Image(); assets['cloth.png'].src = media[22];
  assets['interect.png'] = new Image(); assets['interect.png'].src = media[23];
  assets['plank.png'] = new Image(); assets['plank.png'].src = media[24];
  let floorPattern = null;
  assets['plank.png'].onload = () => {
    const plank = assets['plank.png'];
    const tile = document.createElement('canvas');
    tile.width = plank.naturalWidth * 2;
    tile.height = plank.naturalHeight;
    const tileCtx = tile.getContext('2d');
    tileCtx.imageSmoothingEnabled = false;
    tileCtx.drawImage(plank, 0, 0);
    tileCtx.save();
    tileCtx.translate(tile.width, 0);
    tileCtx.scale(-1, 1);
    tileCtx.drawImage(plank, 0, 0);
    tileCtx.restore();
    floorPattern = ctx.createPattern(tile, 'repeat');
  };  let closetOutline = null;
  assets['cloth.png'].onload = () => {
    const img = assets['cloth.png'], radius = 2;
    const mask = document.createElement('canvas');
    mask.width = img.naturalWidth; mask.height = img.naturalHeight;
    const mctx = mask.getContext('2d');
    mctx.drawImage(img, 0, 0);
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = '#ffffff'; mctx.fillRect(0, 0, mask.width, mask.height);
    const ring = document.createElement('canvas');
    ring.width = mask.width + radius*2; ring.height = mask.height + radius*2;
    const rctx = ring.getContext('2d');
    for (const ox of [-radius,0,radius]) for (const oy of [-radius,0,radius]) {
      if (ox || oy) rctx.drawImage(mask, radius+ox, radius+oy);
    }
    rctx.globalCompositeOperation = 'destination-out';
    rctx.drawImage(mask, radius, radius);
    closetOutline = ring;
  };  assets['keyE.png'] = new Image(); assets['keyE.png'].src = media[25];
  assets['window_fixed.png'] = new Image(); assets['window_fixed.png'].src = media[26];
  assets['bear.png'] = new Image(); assets['bear.png'].src = media[27];
  assets['wallfront.png'] = new Image(); assets['wallfront.png'].src = media[28];
  const windowMask = new Image(); windowMask.src = media[29];
  assets['table.png']=new Image(); assets['table.png'].src=media[30];
  assets['door.png']=new Image(); assets['door.png'].src=media[31];
  assets['tableOutline.png']=new Image(); assets['tableOutline.png'].src=media[32];
  const wallThickness = 73;
  let wallPattern = null;
  assets['wallfront.png'].onload = () => {
    const wall = assets['wallfront.png'];
    wallPattern = ctx.createPattern(wall, 'repeat');

  };  assets['picture.png'] = new Image(); assets['picture.png'].src = media[33];
  assets['picture1.png'] = new Image(); assets['picture1.png'].src = media[34];
  assets['picture2.png'] = new Image(); assets['picture2.png'].src = media[35];
  const pictureAssets = ['picture.png','picture2.png','picture1.png'];
  assets['rug.png'] = new Image(); assets['rug.png'].src = media[36];
  assets['stool.png'] = new Image(); assets['stool.png'].src = media[37];
  assets['flowers.png'] = new Image(); assets['flowers.png'].src = media[38];
  assets['sofa.png'] = new Image(); assets['sofa.png'].src = media[39];
  assets['car.png'] = new Image(); assets['car.png'].src = media[40];
  assets['lamp.png'] = new Image(); assets['lamp.png'].src = media[41];
  assets['plant.png'] = new Image(); assets['plant.png'].src = media[42];
  assets['planter.png'] = new Image(); assets['planter.png'].src = media[43];
  const wallPictures = [
    {image:'picture1.png', x: 285, y: 9, width: 73, height: 55},
    {image:'picture2.png', x: 500, y: 9, width: 75, height: 55},
    {image:'picture.png', x: 830, y: 9, width: 55, height: 55}
  ];
  const frames = [
    new Image(),
    new Image(),
    new Image(),
    new Image()
  ];
  frames[0].src = media[44];
  frames[1].src = media[45];
  frames[2].src = media[46];
  frames[3].src = media[47];

  const lockImages = [media[48], media[49], media[50]];
  const sparkle = new Image();
  sparkle.src = media[51];
  const footShadow = new Image();
  footShadow.src = media[52];
  let width = 0, height = 0, dpr = 1;
  const player = { x: 0, y: 0, angle: 0, distance: 0, facing: 1 };  let gameActive = false, roomCode = null;
  const remotePlayers = new Map();
  const multiplayer = { socket: null, id: null, networkTimer: 0 };
  const voicePeers=new Map(),speech=new Map();
  const voiceSamples=new Uint8Array(256);
  const voiceButton=document.getElementById('voiceToggle'),voiceIcon=document.getElementById('voiceIcon'),voiceLevel=document.getElementById('voiceLevel');
  let voiceStream=null,voiceContext=null,voiceAnalyser=null,voiceEnabled=false;
  const keys = new Set();
  const defaultRoomSettings = {"speed":175,"vision":85,"interaction":1,"mode":"mafia","mafia":{"count":1,"cooldown":30,"discussionTime":14.8,"voteTime":60,"missions":missionData.list.filter(Boolean).length,"roles":{"doctor":false,"sheriff":false,"detective":false,"elder":false,"child":false}}};
  let roomSettings = JSON.parse(JSON.stringify(defaultRoomSettings));
  const defaultShirtFit={x:15,y:18,w:29,h:25};
  const shirtFitVersion=1;
  let shirtFit={...defaultShirtFit};
  const fitPanel=document.getElementById('shirtFit');
  const fitCanvas=document.getElementById('shirtFitCanvas'),fitCtx=fitCanvas.getContext('2d');
  const fitValues=document.getElementById('shirtFitValues'),fitStatus=document.getElementById('shirtFitStatus');
  let fitDrag=null;
  function updateFitValues(){
    fitValues.value='X='+shirtFit.x+' Y='+shirtFit.y+' W='+shirtFit.w+' H='+shirtFit.h;
    fitStatus.textContent='';
  }
  function closeShirtFit(){
    fitPanel.hidden=true;
    fitDrag=null;
  }
  const openFit=document.getElementById('openShirtFit'),closeFit=document.getElementById('closeShirtFit');
  openFit.addEventListener('click',()=>{
    fitPanel.hidden=false;updateFitValues();closeFit.focus();
  });
  closeFit.addEventListener('click',()=>{closeShirtFit();openFit.focus();});
  document.getElementById('copyShirtFit').addEventListener('click',async()=>{
    fitValues.focus();fitValues.select();
    try{
      await navigator.clipboard.writeText(fitValues.value);
      fitStatus.textContent='복사했습니다.';
    }catch{
      fitStatus.textContent='선택된 값을 복사해 주세요.';
    }
  });
  function fitPoint(event){
    const rect=fitCanvas.getBoundingClientRect();
    return {
      x:((event.clientX-rect.left)*fitCanvas.width/rect.width-30)/fitSx,
      y:((event.clientY-rect.top)*fitCanvas.height/rect.height-24)/fitSy
    };
  }
  fitCanvas.addEventListener('pointerdown',event=>{
    if(fitDrag||event.button!==0)return;
    const point=fitPoint(event),{x,y,w,h}=shirtFit;
    const resize=Math.abs(point.x-x-w)<5&&Math.abs(point.y-y-h)<5;
    if(!resize&&(point.x<x||point.y<y||point.x>x+w||point.y>y+h))return;
    fitDrag={id:event.pointerId,point,fit:{...shirtFit},resize};
    fitCanvas.setPointerCapture(event.pointerId);
  });
  fitCanvas.addEventListener('pointermove',event=>{
    if(fitDrag?.id!==event.pointerId)return;
    const point=fitPoint(event),{fit,resize}=fitDrag;
    const dx=Math.round(point.x-fitDrag.point.x),dy=Math.round(point.y-fitDrag.point.y);
    if(resize){
      shirtFit.w=Math.max(4,Math.min(85-fit.x,fit.w+dx));
      shirtFit.h=Math.max(4,Math.min(80-fit.y,fit.h+dy));
    }else{
      shirtFit.x=Math.max(-16,Math.min(85-fit.w,fit.x+dx));
      shirtFit.y=Math.max(-12,Math.min(80-fit.h,fit.y+dy));
    }
    updateFitValues();
  });
  for(const type of ['pointerup','pointercancel']){
    fitCanvas.addEventListener(type,event=>{
      if(fitDrag?.id!==event.pointerId)return;
      fitDrag=null;settings.save();
    });
  }
  function drawShirtFit(){
    fitCtx.clearRect(0,0,135,130);
    drawAvatar(fitCtx,67.5,113,0,1,currentHat,myColor);
    const x=30+shirtFit.x*fitSx,y=24+shirtFit.y*fitSy,w=shirtFit.w*fitSx,h=shirtFit.h*fitSy;
    fitCtx.strokeStyle='#fff';fitCtx.strokeRect(x,y,w,h);
    fitCtx.fillStyle='#fff';fitCtx.fillRect(x+w-3,y+h-3,6,6);
  }
  let isRoomOwner = false;
  const baseCameraZoom = 2.15;
  const spriteWidth = 75;
  const spriteHeight = 89;
  const fitSx=spriteWidth/61,fitSy=spriteHeight/71;
  const mapWidth = 1080;
  const mapHeight = 760;
  const closet = { x: wallThickness + 72, y: wallThickness + 72, width: 88, height: 127 };
  const decor = {
    bear: { x: 950, y: 96, width: 46, height: 46, ySort: 119 },
    window: { x: 670, y: 10, width: 66, height: 52.8 },
    bottomWallAlphaNear: 0.42
  };
  const rug = {x:540, y:400, w:330, h:202.17};
  const furniture = [
    {image:'flowers.png', x:267, y:164, w:38, h:86, solid:14, depth:9},
    {image:'sofa.png', x:450, y:150, w:140, h:74.67, solid:124, depth:26},
    {image:'lamp.png', x:551, y:150, w:30, h:81.33, solid:23, depth:7},
    {image:'plant.png', x:805, y:164, w:40, h:98.82, solid:31, depth:13},
    {image:'stool.png', x:132, y:369, w:37, h:58.14, solid:26, depth:10},
    {image:'planter.png', x:934, y:581, w:94, h:67.14, solid:83, depth:19},
    {image:'car.png', x:873, y:238, w:39, h:22, solid:0, depth:0},
    {image:'table.png', x:rug.x, y:rug.y+36, w:132, h:71.92, solid:112, depth:22}
  ];
  const table = furniture[furniture.length-1];
  const paint={image:'paint',x:250,y:512,w:63,h:67,solid:39,depth:20};
  const kennel={image:'kennel',x:845,y:504,w:76,h:56.24,solid:56,depth:20};
  furniture.push(paint,kennel);
  const bottomWindow={x:715,y:mapHeight-wallThickness+10,width:66,height:52.8};
  const door={x:450,y:mapHeight-wallThickness+3,w:50,h:69.53};
  const interactionRange = 116;
  const matchTile=mapData.tile, matchGrid=mapData.grid, matchWidth=matchGrid[0].length*matchTile, matchHeight=matchGrid.length*matchTile;
  const matchProps=mapData.props,matchImages=mapImages,matchEdges=mapData.edges,pondOutline=mapData.pond,matchTiles=mapData.tiles,matchWalls=mapData.walls;
  const doorSound=document.getElementById('doorSound'),doors=matchProps.filter(obj=>obj.door),doorState=new Map(),doorGroups=[];
  for(const obj of doors){
    if(doorGroups.some(group=>group.includes(obj)))continue;
    const pair=doors.find(other=>other!==obj&&!doorGroups.some(group=>group.includes(other))&&other.doorSide===obj.doorSide&&(obj.doorSide==='v'?other.x===obj.x&&Math.abs(other.y-obj.y)===(obj.w+other.w)/2:other.y===obj.y&&Math.abs(other.x-obj.x)===(obj.w+other.w)/2));
    doorGroups.push(pair?[obj,pair]:[obj]);
  }
  const groupY=new Map();
  for(const obj of matchProps)if(obj.group&&!groupY.has(obj.group))groupY.set(obj.group,obj.y);
  const groupSolid=new Set(matchProps.filter(obj=>obj.group&&obj.solid).map(obj=>obj.group));
  const groundGroups=new Map();
  matchProps.forEach((obj,i)=>{if(obj.ground&&obj.group&&!groundGroups.has(obj.group))groundGroups.set(obj.group,i);});
  const groundProps=matchProps.map((obj,i)=>({obj,i,anchor:obj.group?groundGroups.get(obj.group):i})).filter(({obj})=>obj.ground).sort((a,b)=>a.anchor-b.anchor||(a.obj.group?a.obj.layer||0:0)-(b.obj.group?b.obj.layer||0:0)||a.i-b.i).map(({obj})=>obj);
  const mountedProps=new Map();
  const windowLines=new Map();
  for(const obj of matchProps)if(obj.mount){
    const key=`${obj.mount.x}:${obj.mount.y}:${obj.mount.side}`;
    if(!mountedProps.has(key))mountedProps.set(key,[]);
    mountedProps.get(key).push(obj);
    if(obj.image==='LobbyWindow'){
      const side=obj.mount.side;
      const line=side==='north'||side==='south'?`h:${obj.mount.y+(side==='south'?matchTile:0)}`:`v:${obj.mount.x+(side==='east'?matchTile:0)}`;
      if(!windowLines.has(line))windowLines.set(line,[]);
      windowLines.get(line).push(obj);
    }
  }
  for(const [name,src] of Object.entries({...matchImages,...mapData.images}))if(!assets[name]){assets[name]=new Image();if(mapData.images?.[name])assets[name].addEventListener('load',()=>floorChunks.clear());assets[name].src=src;}
  assets.RichDecor=new Image();assets.RichDecor.src='/rich-decor.png';
  assets.MedicalDecor=new Image();assets.MedicalDecor.src='/medical-decor.png';
  const edgeCells=new Map();
  for(const edge of matchEdges){
    const x=edge.x/matchTile,y=edge.y/matchTile;
    for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
      const key=j*matchGrid[0].length+i;
      if(!edgeCells.has(key))edgeCells.set(key,[]);
      edgeCells.get(key).push(edge);
    }
  }

  let phase='lobby', ready=false, ownerId=null, testMode=false;
  let matchStartFadeAt=-1, pendingMatch=null, resultScreen=null;
  const fade=document.getElementById('matchFade');
  function tileAt(x,y){return matchGrid[Math.floor(y/matchTile)]?.[Math.floor(x/matchTile)]||'';}
  function pondBlocked(obj,x,y){
    let inside=false;
    for(let i=0,j=pondOutline.length-1;i<pondOutline.length;j=i++){
      const ax=obj.x-obj.w/2+pondOutline[j][0]*obj.w,ay=obj.y-obj.h+pondOutline[j][1]*obj.h;
      const bx=obj.x-obj.w/2+pondOutline[i][0]*obj.w,by=obj.y-obj.h+pondOutline[i][1]*obj.h;
      if(segmentDistance(x,y,ax,ay,bx,by)<footR)return true;
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    return inside;
  }
  function wallBetween(ax,ay,bx,by){
    const t=matchTile;
    for(let row=Math.floor(Math.min(ay,by)/t);row<=Math.floor(Math.max(ay,by)/t);row++){
      for(let col=Math.floor(Math.min(ax,bx)/t);col<=Math.floor(Math.max(ax,bx)/t);col++){
        for(const edge of edgeCells.get(row*matchGrid[0].length+col)||[]){
          if(wallCross(ax,ay,bx,by,edge.line))return true;
        }
      }
    }
    return false;
  }
  function matchBlocked(x,y){
    if(!tileAt(x,y))return true;
    const t=matchTile,edges=edgeCells.get(Math.floor(y/t)*matchGrid[0].length+Math.floor(x/t))||[];
    for(const e of edges)if(segmentDistance(x,y,...e.line)<footR)return true;
    for(const obj of matchProps){
      if(Math.abs(x-obj.x)>obj.w/2+footR||y<obj.y-obj.h-footR||y>obj.y+footR)continue;
      if(obj.shape==='pond'){if(pondBlocked(obj,x,y))return true;continue;}
      if(!obj.solid)continue;
      if(obj.shape==='ellipse'){
        if(((x-obj.x)/(obj.solid/2+footR))**2+((y-(obj.y-obj.depth/2))/(obj.depth/2+footR))**2<1)return true;
        continue;
      }
      const nx=Math.max(obj.x-obj.solid/2,Math.min(obj.x+obj.solid/2,x)),ny=Math.max(obj.y-obj.depth,Math.min(obj.y,y));
      if((x-nx)**2+(y-ny)**2<footR**2)return true;
    }
    return false;
  }
  function matchView(){
    const zoom=cameraZoom();
    return {left:player.x-width/(2*zoom)-matchTile*2,right:player.x+width/(2*zoom)+matchTile*2,top:player.y-spriteHeight/2-height/(2*zoom)-matchTile*2,bottom:player.y-spriteHeight/2+height/(2*zoom)+matchTile*2};
  }
  function matchVisible(x,y,w,h,view){return x+w>=view.left&&x<=view.right&&y+h>=view.top&&y<=view.bottom;}
  const darkImages=new Map();
  function darkImage(img){
    if(!img?.complete||!img.naturalWidth)return img;
    if(darkImages.has(img))return darkImages.get(img);
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const paint=canvas.getContext('2d');
    paint.drawImage(img,0,0);
    paint.globalCompositeOperation='source-atop';
    paint.fillStyle='rgba(0,0,0,.58)';paint.fillRect(0,0,canvas.width,canvas.height);
    darkImages.set(img,canvas);
    return canvas;
  }
  function drawMatchProp(obj,dark=false){
    missions.outline(ctx,obj);
    if(missions.painted(ctx,obj,dark))return;
    const frame=obj.frames?.length>1?obj.frames[Math.floor(performance.now()*(obj.fps||4)/1000)%obj.frames.length]:obj.image;
    const src=assets[missions.filled.has(obj.bin)?'filledBin':frame];
    if(!src?.complete||!src.naturalWidth)return;
    const img=dark?darkImage(src):src;
    if(obj.door){
      const state=doorState.get(obj),open=state?.open||0,side=state?.side||1;
      ctx.save();
      if(obj.doorSide==='v'){
        const turn=obj.flipX?-1:1;
        ctx.translate(obj.x,obj.y-obj.h/2-turn*obj.w/2);
        ctx.transform(side*obj.w*open/src.naturalWidth,turn*obj.w*(1-open)/src.naturalWidth,side*6*(1-open)/src.naturalHeight,obj.h*open/src.naturalHeight,0,0);
      }else{
        const turn=obj.flipX?-1:1;
        ctx.translate(obj.x-turn*obj.w/2,obj.y-obj.h);
        ctx.transform(turn*obj.w*(1-open*.84)/src.naturalWidth,side*obj.h*.62*open/src.naturalWidth,0,obj.h/src.naturalHeight,0,0);
      }
      ctx.drawImage(img,0,0);
      ctx.restore();return;
    }
    const draw=(x,y,w,h)=>obj.sw&&frame===obj.image?ctx.drawImage(img,obj.sx,obj.sy,obj.sw,obj.sh,x,y,w,h):ctx.drawImage(img,x,y,w,h);
    if(obj.flipX){
      ctx.save();ctx.translate(obj.x,obj.y);ctx.scale(-1,1);draw(-obj.w/2,-obj.h,obj.w,obj.h);ctx.restore();
    }else{
      if(obj===emergencyTable&&nearEmergency()&&!missions.target()&&emergencyOutline.naturalWidth){
        const px=3*obj.w/217,py=3*obj.h/141;
        ctx.drawImage(emergencyOutline,obj.x-obj.w/2-px,obj.y-obj.h-py,obj.w+2*px,obj.h+2*py);
      }
      draw(obj.x-obj.w/2,obj.y-obj.h,obj.w,obj.h);
    }
  }
  const chunkTiles=8, chunkSize=matchTile*chunkTiles;
  const floorChunks=new Map();
  function drawMatchFloor(view){
    const t=matchTile;
    if(floorPattern&&assets.ConcreteFloor.complete&&assets.GrassFloor.complete){
      const transform=ctx.getTransform();
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      for(let cy=Math.max(0,Math.floor(view.top/chunkSize));cy<Math.ceil(Math.min(view.bottom,matchHeight)/chunkSize);cy++){
        for(let cx=Math.max(0,Math.floor(view.left/chunkSize));cx<Math.ceil(Math.min(view.right,matchWidth)/chunkSize);cx++){
          const key=cy*Math.ceil(matchWidth/chunkSize)+cx,x=cx*chunkSize,y=cy*chunkSize;
          if(!floorChunks.has(key)){
            const chunk=document.createElement('canvas');
            chunk.width=Math.min(chunkSize,matchWidth-x);
            chunk.height=Math.min(chunkSize,matchHeight-y);
            const paint=chunk.getContext('2d');
            paint.imageSmoothingEnabled=false;
            paint.translate(-x,-y);
            paint.fillStyle=floorPattern;
            let used=false;
            for(let row=y/t;row<(y+chunk.height)/t;row++){
              for(let col=x/t;col<(x+chunk.width)/t;col++){
                const name=matchGrid[row][col];
                if(!name)continue;
                used=true;
                const tile=matchTiles[name];
                if(tile==='plank.png')paint.fillRect(col*t,row*t,t,t);
                else if(assets[tile].naturalWidth)paint.drawImage(assets[tile],col*t,row*t,t,t);
              }
            }
            floorChunks.set(key,used?chunk:null);
          }
          const chunk=floorChunks.get(key);
          if(!chunk)continue;
          const left=Math.round(transform.a*x+transform.e),top=Math.round(transform.d*y+transform.f);
          const right=Math.round(transform.a*(x+chunk.width)+transform.e);
          const bottom=Math.round(transform.d*(y+chunk.height)+transform.f);
          ctx.drawImage(chunk,left,top,right-left,bottom-top);
        }
      }
      ctx.restore();
    }
    for(const obj of groundProps)if(!obj.mount&&matchVisible(obj.x-obj.w/2,obj.y-obj.h,obj.w,obj.h,view))drawMatchProp(obj);
  }
  const horizontalEdges=new Map(), verticalEdges=new Set();
  const wallKey=(x,y)=>`${x}:${y}`;
  for(const edge of matchEdges){
    const {x,y,side}=edge;
    if(side==='north'||side==='south'){
      const key=wallKey(x,y+(side==='south'?matchTile:0));
      if(!horizontalEdges.has(key))horizontalEdges.set(key,[]);
      horizontalEdges.get(key).push(edge);
    }else verticalEdges.add(wallKey(x+(side==='east'?matchTile:0),y));
  }
  function horizontalAt(x,y){
    return [...(horizontalEdges.get(wallKey(x-matchTile,y))||[]),...(horizontalEdges.get(wallKey(x,y))||[])];
  }
  function sideBounds(edge){
    const x=edge.x+(edge.side==='east'?matchTile:0), y=edge.y, end=y+matchTile;
    const top=horizontalAt(x,y), bottom=horizontalAt(x,end);
    const same=e=>matchWalls[e.name]===matchWalls[edge.name];
    if(matchWalls[edge.name]==='WhiteFence'){
      const rail=17;
      const startY=top.some(same)&&!verticalEdges.has(wallKey(x,y-matchTile))?y-rail:y;
      const endY=bottom.some(same)&&!verticalEdges.has(wallKey(x,end))?end-rail:end;
      return {x:x-7,y:startY,w:14,h:endY-startY};
    }
    const h=64;
    const startY=!verticalEdges.has(wallKey(x,y-matchTile))&&top.some(same)?y-h:y;
    const endY=!verticalEdges.has(wallKey(x,end))&&bottom.some(same)?end-h+3:end;
    return {x:x-1, y:startY, w:3, h:Math.max(3,endY-startY)};
  }
  const wallsByRow=new Map();
  for(const edge of matchEdges){
    const horizontal=edge.side==='north'||edge.side==='south';
    const y=edge.y+(edge.side==='north'?0:matchTile);
    const bounds=horizontal?{x:edge.x,y:y-64,w:matchTile,h:64}:sideBounds(edge);
    if(horizontal)edge.line=[edge.x,y,edge.x+matchTile,y];
    else{
      const x=edge.x+(edge.side==='east'?matchTile:0);
      edge.line=[x,edge.y,x,edge.y+matchTile];
    }
    const row=edge.y/matchTile;
    if(!wallsByRow.has(row))wallsByRow.set(row,[]);
    const order=edge.side==='south'?2:edge.side==='north'?1:1.5;
    wallsByRow.get(row).push({edge,bounds,y,order,upper:edge.side==='north',draw:dark=>drawMatchWall(edge,bounds,dark)});
  }
  const visionBoxes=[],visionKeys=new Set();
  for(const row of wallsByRow.values())for(const {edge,bounds} of row){
    const [ax,ay,bx,by]=edge.line,horizontal=ay===by;
    const kind=matchWalls[edge.name],outdoor=kind==='WhiteFence';
    let spans=[[horizontal?ax:outdoor?ay:bounds.y,horizontal?bx:outdoor?by:bounds.y+bounds.h]];
    const line=`${horizontal?'h':'v'}:${horizontal?ay:ax}`;
    for(const p of windowLines.get(line)||[]){
      const center=horizontal?p.x:p.mount.y+matchTile/2,from=center-p.w/2,to=center+p.w/2;
      spans=spans.flatMap(([a,b])=>to<=a||from>=b?[[a,b]]:[[a,Math.min(b,from)],[Math.max(a,to),b]].filter(([x,y])=>y-x>1));
    }
    for(const [a,b] of spans){
      const box=horizontal?[a,outdoor?ay:ay-64,b-a,outdoor?0:64]:[outdoor?ax:!['concreteWall','WallHouse1','BricksWall'].includes(kind)?bounds.x-5:bounds.x,a,outdoor?0:!['concreteWall','WallHouse1','BricksWall'].includes(kind)?12:bounds.w,b-a];
      const key=box.join(':');
      if(b-a>1&&!visionKeys.has(key)){visionKeys.add(key);visionBoxes.push({box,line:edge.line,horizontal});}
    }
  }
  visionBoxes.sort((a,b)=>a.horizontal===b.horizontal?a.horizontal?a.box[1]-b.box[1]||a.box[0]-b.box[0]:a.box[0]-b.box[0]||a.box[1]-b.box[1]:a.horizontal?-1:1);
  const joined=[];
  for(const item of visionBoxes){
    const last=joined[joined.length-1],a=last?.box,b=item.box;
    if(last&&last.horizontal===item.horizontal&&(item.horizontal?a[1]===b[1]&&a[3]===b[3]&&b[0]<=a[0]+a[2]:a[0]===b[0]&&a[2]===b[2]&&b[1]<=a[1]+a[3])){
      if(item.horizontal)a[2]=Math.max(a[2],b[0]+b[2]-a[0]);
      else a[3]=Math.max(a[3],b[1]+b[3]-a[1]);
    }else joined.push(item);
  }
  visionBoxes.splice(0,visionBoxes.length,...joined);
  function matchSight(camera,zoom){
    const left=camera.x-width/(2*zoom),right=camera.x+width/(2*zoom),top=camera.y-height/(2*zoom),bottom=camera.y+height/(2*zoom);
    const walls=[];
    for(const {box,line,horizontal} of visionBoxes){
      const [x,y,w,h]=box;
      if(x+w<left||x>right||y+h<top||y>bottom)continue;
      if(!w||!h){walls.push(horizontal?[x,y,x+w,y]:[x,y,x,y+h]);continue;}
      if(player.x>x&&player.x<x+w&&player.y>y&&player.y<y+h){walls.push(horizontal?[x,y+h,x+w,y+h]:[line[0],y,line[0],y+h]);continue;}
      walls.push([x,y,x+w,y],[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y]);
    }
    for(const obj of doors)if(!doorState.get(obj)?.open){
      const wall=obj.doorSide==='v'?[obj.x,obj.y-obj.h/2-obj.w/2,obj.x,obj.y-obj.h/2+obj.w/2]:[obj.x-obj.w/2,obj.y,obj.x+obj.w/2,obj.y];
      if(Math.max(wall[0],wall[2])>=left&&Math.min(wall[0],wall[2])<=right&&Math.max(wall[1],wall[3])>=top&&Math.min(wall[1],wall[3])<=bottom)walls.push(wall);
    }
    const clipped=[];
    for(const [ax,ay,bx,by] of walls){
      if(ay===by){
        if(ay<top||ay>bottom)continue;
        const a=Math.max(left,Math.min(ax,bx)),b=Math.min(right,Math.max(ax,bx));
        if(b>a)clipped.push([a,ay,b,ay]);
      }else{
        if(ax<left||ax>right)continue;
        const a=Math.max(top,Math.min(ay,by)),b=Math.min(bottom,Math.max(ay,by));
        if(b>a)clipped.push([ax,a,ax,b]);
      }
    }
    clipped.push([left,top,right,top],[right,top,right,bottom],[right,bottom,left,bottom],[left,bottom,left,top]);
    const angles=[],seen=new Set(),hs=[],vs=[];
    for(const [ax,ay,bx,by] of clipped)for(const [x,y] of [[ax,ay],[bx,by]]){
      const key=`${x}:${y}`;
      if(seen.has(key))continue;
      seen.add(key);
      const angle=Math.atan2(y-player.y,x-player.x);
      angles.push(angle-.0001,angle,angle+.0001);
    }
    for(const [ax,ay,bx,by] of clipped)if(ay===by)hs.push([Math.min(ax,bx),ay,Math.max(ax,bx)]);else vs.push([ax,Math.min(ay,by),Math.max(ay,by)]);
    for(const [ax,ay,bx] of hs)for(const [x,y,endY] of vs)if(x>ax&&x<bx&&ay>y&&ay<endY){
      const angle=Math.atan2(ay-player.y,x-player.x);
      angles.push(angle);
    }
    const points=[];
    for(const angle of angles){
      const dx=Math.cos(angle),dy=Math.sin(angle);let dist=Infinity;
      for(const [ax,ay,bx] of hs){
        const t=(ay-player.y)/dy,x=player.x+dx*t;
        if(t>=0&&t<dist&&x>=ax-1e-7&&x<=bx+1e-7)dist=t;
      }
      for(const [x,ay,by] of vs){
        const t=(x-player.x)/dx,y=player.y+dy*t;
        if(t>=0&&t<dist&&y>=ay-1e-7&&y<=by+1e-7)dist=t;
      }
      if(Number.isFinite(dist))points.push({angle,x:player.x+dx*dist,y:player.y+dy*dist});
    }
    points.sort((a,b)=>a.angle-b.angle);
    const path=new Path2D(),shadow=new Path2D();
    shadow.rect(left,top,right-left,bottom-top);
    if(points.length){
      path.moveTo(points[0].x,points[0].y);
      shadow.moveTo(points[0].x,points[0].y);
      for(const p of points.slice(1)){path.lineTo(p.x,p.y);shadow.lineTo(p.x,p.y);}
      path.closePath();shadow.closePath();
    }
    return {path,shadow,points,left,right,top,bottom};
  }
  function wallVisible(line){
    const x=(line[0]+line[2])/2,y=(line[1]+line[3])/2,dx=player.x-x,dy=player.y-y,len=Math.hypot(dx,dy)||1;
    return !wallBetween(player.x,player.y,x+dx/len*4,y+dy/len*4);
  }
  function drawMatchWall(edge,bounds,dark=false){
    const {x,y,side,name}=edge,t=matchTile,kind=matchWalls[name],src=assets[kind],img=dark?darkImage(src):src,outdoor=kind==='WhiteFence';
    const horizontal=side==='north'||side==='south',base=y+(side==='south'?t:0);
    const box=horizontal?{x,y:base-(outdoor?52:64),w:t,h:outdoor?52:64}:!outdoor&&!['concreteWall','WallHouse1','BricksWall'].includes(kind)?{x:bounds.x-5,y:bounds.y,w:12,h:bounds.h}:bounds;
    const line=horizontal?`h:${base}`:`v:${x+(side==='east'?t:0)}`;
    const windows=(windowLines.get(line)||[]).filter(p=>p.x+p.w/2>box.x&&p.x-p.w/2<box.x+box.w&&p.y>box.y&&p.y-p.h<box.y+box.h);
    const layer=windows.length?document.createElement('canvas'):null;
    if(layer){layer.width=Math.ceil(box.w);layer.height=Math.ceil(box.h);}
    const paint=layer?layer.getContext('2d'):ctx;
    if(layer)paint.translate(-box.x,-box.y);
    paint.save();paint.imageSmoothingEnabled=false;
    const h=outdoor?52:64,capColor=dark?'#16130f':'#342d29';
    if(horizontal){
      const wy=base-h,left=horizontalEdges.get(wallKey(x-t,base))||[],right=horizontalEdges.get(wallKey(x+t,base))||[];
      if(outdoor){
        const l=left.some(e=>matchWalls[e.name]==='WhiteFence')?0:2;
        const r=right.some(e=>matchWalls[e.name]==='WhiteFence')?0:1;
        if(src?.naturalWidth){const w=src.naturalWidth;paint.drawImage(img,l,0,w-l-r,src.naturalHeight,x+l*t/w,wy,(w-l-r)*t/w,h);}
      }else{
        if(src?.naturalWidth)paint.drawImage(img,x,wy,t,h);
        else{paint.fillStyle=dark?'#2a231e':'#655347';paint.fillRect(x,wy,t,h);}
        paint.fillStyle=capColor;
        paint.fillRect(x,wy,t,3);
        paint.fillRect(x,wy+h-3,t,3);
        if(!left.some(e=>matchWalls[e.name]!=='WhiteFence'))paint.fillRect(x,wy,3,h);
        if(!right.some(e=>matchWalls[e.name]!=='WhiteFence'))paint.fillRect(x+t-3,wy,3,h);
      }
    }else if(outdoor){
      const fence=dark?darkImage(assets.WhiteFenceSide):assets.WhiteFenceSide;
      if(assets.WhiteFenceSide?.naturalWidth){
        const end=bounds.y+bounds.h;
        for(let pos=bounds.y;pos<end;){
          const offset=(pos%18+18)%18,size=Math.min(18-offset,end-pos);
          paint.drawImage(fence,29,1+offset,14,size,bounds.x,pos,bounds.w,size);pos+=size;
        }
      }
    }else if(!['concreteWall','WallHouse1','BricksWall'].includes(kind)&&src?.naturalWidth)paint.drawImage(img,bounds.x-5,bounds.y,12,bounds.h);
    else{paint.fillStyle=capColor;paint.fillRect(bounds.x,bounds.y,bounds.w,bounds.h);}
    if(layer&&assets.LobbyWindowMask?.naturalWidth){
      paint.globalCompositeOperation='destination-out';
      for(const p of windows)paint.drawImage(assets.LobbyWindowMask,p.x-p.w/2,p.y-p.h,p.w,p.h);
    }
    paint.restore();
    if(layer)ctx.drawImage(layer,box.x,box.y);
    for(const obj of edge.decor||[])drawMatchProp(obj,dark);
    for(const obj of mountedProps.get(`${x}:${y}:${side}`)||[])if(obj.image!=='LobbyWindow')drawMatchProp(obj,dark);
  }
  function drawMatchBack(view){drawMatchFloor(view);}
  function nameColor(id,prepared){
    if(phase==='lobby')return '#ffffff';
    return allies.includes(id)?'#ff3636':'#ffffff';
  }

  let currentHat = null;
  const hatParts = [
    {x:76,y:3,w:37,h:23,dx:-2,headY:16},   // 갈색 모자
    {x:129,y:12,w:31,h:22,dx:-3,headY:23}, // 노란 머리 장식
    {x:183,y:3,w:38,h:23,dx:0,headY:16},   // 검은 모자
    {x:240,y:0,w:11,h:30,dx:-1,headY:15},  // 고깔
    {x:85,y:51,w:18,h:21,dx:-1,headY:15},  // 새싹
    {x:130,y:48,w:31,h:27,dx:-3,headY:16}  // 파란 장신구
  ];
  const pickups = [
    {index:4,x:wallThickness+25,y:wallThickness+25},
    {index:3,x:decor.bear.x,y:decor.bear.y},
    {index:5,x:wallPictures[1].x,y:wallPictures[1].y+wallPictures[1].height/2}
  ];
  const owned = new Set(), revealed = new Set();
  try {
    const saved=JSON.parse(localStorage.getItem('risungAccessories')||'{}');
    for(const index of saved.owned||[]) if(index>=3&&index<=5)owned.add(index);
    for(const index of saved.revealed||[]) if(owned.has(index))revealed.add(index);
    if(Number.isInteger(saved.hatIndex)&&saved.hatIndex>=0&&saved.hatIndex<hatParts.length&&(saved.hatIndex<3||owned.has(saved.hatIndex)))currentHat=hatParts[saved.hatIndex];
  } catch {}
  function saveAccessories(){
    try {localStorage.setItem('risungAccessories',JSON.stringify({owned:[...owned],revealed:[...revealed],hatIndex:hatParts.indexOf(currentHat)}));} catch {}
  }
  const buttonSize = 160;
  const isMobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cameraZoom=()=>baseCameraZoom*(isMobile ? .62 : 1)*100/roomSettings.vision;
  const buttonBox = () => {const size=isMobile?Math.max(76,Math.min(102,width*.24,height*.22)):buttonSize,margin=isMobile?16:22;return {x:width-size-margin,y:height-size-margin,w:size,h:size};};
  const reportY=b=>b.y-b.h-(isMobile?12:40);
  const skillBox=b=>({x:b.x-b.w-(isMobile?8:12),y:b.y,w:b.w,h:b.h});
  const nearCloset = () => Math.hypot(player.x - closet.x, player.y - (closet.y + closet.height/2 - 20)) < interactionRange*roomSettings.interaction;
  const nearTable = () => Math.hypot(player.x-table.x,player.y-table.y)<interactionRange*roomSettings.interaction;
  const bodies=new Map(),tracks=new Map(),clues=[],clueLast=new Map(),caseProgress=new Map();
  let mafia=false,playerJob='citizen',skillId=null,allies=[],killAt=0,stepId=0,clueSeq=0,activeClue=null;
  const skillCooldown=12000;
  function inputLocked(){
    return village.active||!gameActive||!!meeting||!!pendingMatch||!!resultScreen||matchStartFadeAt>=0||deathAt!==null||!voteScene.hidden||!voteWinner.hidden||!paintOverlay.hidden||missions.busy||!inspectOverlay.hidden||!caseOverlay.hidden||!emergencyPanel.hidden||!emergencyAlert.hidden||emergencyTimer!==null||!fitPanel.hidden||settings.opened||wardrobeOverlay.classList.contains('open')||rewardOverlay.classList.contains('open')||tableOverlay.classList.contains('open');
  }
  function nearestClue(){
    if(inputLocked())return;
    let hit=null,range=interactionRange*roomSettings.interaction;
    for(const clue of clues){const dist=Math.hypot(player.x-clue.x,player.y-clue.y);if(dist<=range&&!wallBetween(player.x,player.y,clue.x,clue.y)){hit=clue;range=dist;}}
    return hit;
  }
  function useSkill(){
    if(inputLocked()||bodies.has(multiplayer.id)||phase!=='match')return;
    if(playerJob==='detective'){
      const clue=nearestClue();
      if(clue){activeClue=clue;shoeDrag=-1;shoePick=-1;if(clue.kind==='footprint'){shoeAnswer=Math.floor(Math.random()*shoeParts.length);setShoeMask();for(let i=shoeOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shoeOrder[i],shoeOrder[j]]=[shoeOrder[j],shoeOrder[i]];}}inspectFound.clear();for(let i=itemOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[itemOrder[i],itemOrder[j]]=[itemOrder[j],itemOrder[i]];}for(let i=0;i<4;i++){let spot;do{spot=[310+Math.random()*290,245+Math.random()*170];}while(itemSpots.slice(0,i).some(p=>Math.hypot(p[0]-spot[0],p[1]-spot[1])<85));itemSpots[i]=spot;}inspectWork=0;inspectFocus=-1;inspectAt=0;bloodStage=0;bloodAt=performance.now();bloodDrop=null;glassX=glassTargetX=750;glassY=glassTargetY=480;fitInspect();inspectOverlay.hidden=false;keys.clear();stopJoy();requestAnimationFrame(drawInspect);}
    }else if(playerJob==='sheriff')kill();
  }
  const caseTab=document.getElementById('caseTab'),caseOverlay=document.getElementById('caseOverlay'),caseCanvas=document.getElementById('caseCanvas'),caseCtx=caseCanvas.getContext('2d');
  const inspectOverlay=document.getElementById('inspectOverlay'),inspectCanvas=document.getElementById('inspectCanvas'),inspectCtx=inspectCanvas.getContext('2d');
  const clueArt=['clue.png','clue-shirt.png','clue-glass.png','clue-items.png','clue-board.png','clue-page.png','clue-close.png','clue-blood.png','blood-kit.png','clue-footprint.png','clue-shoes.png'].map(src=>{const img=new Image();img.src='/'+src;return img;});
  const extraItems=['clue-marker.png','clue-wallet.png','clue-screw.png','clue-pin.png'].map(src=>{const img=new Image();img.src='/'+src;return img;});
  const bloodMask=document.createElement('canvas');bloodMask.width=420;bloodMask.height=175;
  clueArt[8].addEventListener('load',()=>bloodMask.getContext('2d').drawImage(clueArt[8],48,238,420,175,0,0,420,175));
  const shocked1Sound=document.getElementById('shocked1Sound'),conanSound=document.getElementById('conanSound'),pageFlipSound=document.getElementById('pageFlipSound'),foundSound=document.getElementById('foundSound'),dingSound=document.getElementById('dingSound'),dripSound=document.getElementById('dripSound'),wrongSound=document.getElementById('wrongSound');
  const shoeParts=[[65,68,239,583],[589,68,234,526],[1100,58,228,593],[1479,58,276,624],[1826,42,285,652]],shoeOrder=[0,1,2,3,4],shoeImgs=shoeParts.map(([x,y,w,h])=>{const img=document.createElement('canvas');img.width=w;img.height=h;return img;}),shoeMask=document.createElement('canvas');
  let shoeAnswer=0;
  function setShoeMask(){
    const img=shoeImgs[shoeAnswer],c=shoeMask.getContext('2d');
    shoeMask.width=img.width;shoeMask.height=img.height;
    c.drawImage(img,0,0);
    c.globalCompositeOperation='source-in';c.fillStyle='#000';c.fillRect(0,0,img.width,img.height);
    c.globalCompositeOperation='source-over';
  }
  clueArt[10].addEventListener('load',()=>{
    for(let n=0;n<5;n++){
      const c=shoeImgs[n].getContext('2d'),[x,y,w,h]=shoeParts[n];
      c.drawImage(clueArt[10],x,y,w,h,0,0,w,h);
    }
    setShoeMask();
  });
  const casePlayers=[],inspectFound=new Set(),casePaper={x:152,y:77},casePortrait={x:164,y:76},caseName={x:232,y:203},casePercent={x:232,y:284},itemParts=[[clueArt[3],12,89,70,70],[clueArt[3],103,87,100,96],[clueArt[3],230,27,76,55],[clueArt[3],225,104,98,80],[extraItems[0],0,0,124,106],[extraItems[1],0,0,96,85],[extraItems[2],0,0,62,84],[extraItems[3],0,0,48,60]],itemOrder=[0,1,2,3,4,5,6,7],itemSpots=[[309,281],[592,282],[405,406],[578,398]];
  let caseIndex=0,caseAnim=null,caseOpenAt=0,inspectFocus=-1,inspectWork=0,inspectAt=0,inspectFlash=null,bloodStage=0,bloodAt=0,bloodDrop=null,glassX=760,glassY=480,glassTargetX=760,glassTargetY=480,glassId=null,glassDx=0,glassDy=0,inspectScale=1,inspectX=0,inspectY=0,conanReady=0,conanUsed=0;
  let shoeDrag=-1,shoePick=-1,shoeX=0,shoeY=0;
  function fitInspect(){
    inspectCanvas.width=window.innerWidth;inspectCanvas.height=window.innerHeight;
    inspectScale=Math.min(inspectCanvas.width/900,inspectCanvas.height/600);
    inspectX=(inspectCanvas.width-900*inspectScale)/2;inspectY=(inspectCanvas.height-600*inspectScale)/2;
  }
  window.addEventListener('resize',()=>{if(!inspectOverlay.hidden)fitInspect();});
  function closeInspect(){
    if(glassId!==null&&inspectCanvas.hasPointerCapture(glassId))inspectCanvas.releasePointerCapture(glassId);
    inspectOverlay.hidden=true;activeClue=null;glassId=null;inspectFlash=null;bloodDrop=null;bloodStage=0;shoeDrag=-1;shoePick=-1;
  }
  document.getElementById('closeInspect').addEventListener('click',closeInspect);
  function drawCase(){
    if(caseOverlay.hidden)return;
    const c=caseCtx,p=casePlayers[caseIndex],info=caseProgress.get(p?.id),board=clueArt[4],page=clueArt[5];
    c.clearRect(0,0,480,500);c.imageSmoothingEnabled=false;
    c.save();
    if(board.complete&&board.naturalWidth)c.drawImage(board,45,8,390,484);
    if(page.complete&&page.naturalWidth){c.drawImage(page,5,68,91,90,casePaper.x,casePaper.y,150,140);for(const [x,flip] of [[76,-1],[404,1]]){c.save();c.translate(x,268);c.scale(flip,1);c.drawImage(page,23,13,24,38,0,-26,34,52);c.restore();}}
    if(p){
      c.save();c.beginPath();c.rect(casePortrait.x,casePortrait.y,132,105);c.clip();
      const hat=hatParts[p.hatIndex];
      c.save();c.translate(casePortrait.x+66,casePortrait.y+110);c.scale(.92,.92);drawAvatar(c,0,0,0,1,hat||null,p.color);c.restore();c.restore();
      c.fillStyle='#1b1710';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText(p.nickname,caseName.x,caseName.y,132);
      const count=caseAnim?.id===p.id?Math.min(caseAnim.to,caseAnim.from+(performance.now()-caseAnim.at)/650*(caseAnim.to-caseAnim.from)):info?.count||0;
      c.fillStyle=info?.role==='mafia'?'#d42929':info?.role?'#268543':'#27201b';c.font='bold 42px sans-serif';
      c.fillText(info?.role&&count>=4?(info.role==='mafia'?'마피아':({doctor:'의사',detective:'탐정',sheriff:'보안관',elder:'노약자',child:'어린이'}[info.job]||'시민')):Math.floor(count*25)+'%',casePercent.x,casePercent.y);
    }
    if(clueArt[6].complete&&clueArt[6].naturalWidth)c.drawImage(clueArt[6],425,16,42,42);
    c.restore();
    if(caseAnim){if(performance.now()-caseAnim.at<850)requestAnimationFrame(drawCase);else caseAnim=null;}

  }
  function openCase(id){
    if((inputLocked()&&meeting?.stage!=='discussion'&&meeting?.stage!=='vote')||playerJob!=='detective'||bodies.has(multiplayer.id))return;
    if(id){const n=casePlayers.findIndex(p=>p.id===id);if(n>=0)caseIndex=n;}
    const start=caseTab.querySelector('img').getBoundingClientRect();
    caseTab.hidden=true;caseOverlay.hidden=false;keys.clear();stopJoy();drawCase();
    const end=caseCanvas.getBoundingClientRect(),dx=start.left+start.width/2-end.left-end.width/2,dy=start.top+start.height/2-end.top-end.height/2,scale=start.height/(end.width*390/480);
    caseCanvas.animate([{transform:'translate('+dx+'px,'+dy+'px) rotate(90deg) scale('+scale+')'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  function closeCase(){
    caseCanvas.getAnimations().forEach(anim=>anim.cancel());caseOverlay.hidden=true;caseTab.classList.remove('open');caseTab.hidden=false;
  }
  caseTab.addEventListener('click',()=>openCase());
  caseCanvas.addEventListener('pointerdown',event=>{
    const r=caseCanvas.getBoundingClientRect(),x=(event.clientX-r.left)*480/r.width,y=(event.clientY-r.top)*500/r.height;
    if(x>407&&y<78){closeCase();return;}
    if(y>230&&y<315&&((x>4&&x<93)||(x>410&&x<480))&&casePlayers.length){caseIndex=(caseIndex+(x<120?-1:1)+casePlayers.length)%casePlayers.length;caseAnim=null;playSound(pageFlipSound);drawCase();}
  });
  function finishInspect(){
    const clue=activeClue;closeInspect();const index=clues.indexOf(clue);if(index>=0)clues.splice(index,1);multiplayer.socket?.send(JSON.stringify({type:'investigate',id:clue.id,clue:clue.key}));
  }
  function drawBlood(now){
    if(inspectOverlay.hidden)return;
    const c=inspectCtx,art=clueArt[8],dt=now-bloodAt;
    if(isMobile&&bloodStage===0){
      const t=Math.min(1,dt/850);
      glassX=750-415*t;glassY=480-145*t;
      if(t===1){bloodStage=1;bloodAt=now;}
    }else if(isMobile&&bloodStage===2){
      const t=Math.min(1,dt/650);
      glassX=335+347*t+70*Math.sin(dt/420)*t;
      glassY=335+10*t;
    }
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,inspectCanvas.width,inspectCanvas.height);
    c.setTransform(inspectScale,0,0,inspectScale,inspectX,inspectY);c.imageSmoothingEnabled=false;
    if(art.complete&&art.naturalWidth){
      c.drawImage(art,48,238,420,175,80,245,470,205);
      const kit=bloodStage===5?2:bloodStage===4?1:0;
      c.drawImage(art,510,kit===0?210:kit===1?284:350,200,57,610,350,245,76);
      if(bloodStage===4){c.fillStyle='#fff';c.font='bold 28px sans-serif';c.textAlign='center';c.fillText('.'.repeat(Math.floor(dt/400)%3+1),730,337);}
      if(bloodDrop){
        const t=Math.min(1,(now-bloodDrop.at)/420);
        const y=bloodDrop.y+(bloodDrop.to-bloodDrop.y)*t,dx=bloodDrop.x-682;
        c.drawImage(art,404,147,24,40,bloodDrop.x-9,y,18,30);
        if(Math.abs(dx)<19){const reach=Math.sqrt(19*19-dx*dx);if(Math.min(bloodDrop.last,y+15)<=380+reach&&Math.max(bloodDrop.last,y+15)>=380-reach){bloodStage=4;bloodAt=now;bloodDrop=null;}}
        if(bloodDrop){bloodDrop.last=y+15;if(t===1){bloodDrop=null;if(isMobile)bloodStage=2;}}
      }
      if(bloodStage<4)c.drawImage(art,[136,183,235,280][bloodStage],20,35,165,glassX-21,glassY-150,42,155);
    }
    c.fillStyle='#fff';c.font='bold 23px sans-serif';c.textAlign='center';
    c.fillText(isMobile?(bloodStage===0?'스포이드가 이동 중입니다':bloodStage===1?'화면을 눌러 피를 흡입하세요':bloodStage===2||bloodStage===3?'키트 중앙에서 눌러 피를 떨어뜨리세요':'혈흔을 조사하세요. (2/2)'):'혈흔을 조사하세요. ('+(bloodStage===5?2:bloodStage>=2?1:0)+'/2)',450,88);
    if(bloodStage===4&&dt>=5000){bloodStage=5;bloodAt=now;playSound(dingSound);}
    if(bloodStage===5&&now-bloodAt>=900){finishInspect();return;}
    requestAnimationFrame(drawInspect);
  }
  function drawShoe(){
    if(inspectOverlay.hidden)return;
    const c=inspectCtx,show=(img,x,y)=>{const w=img.width*160/img.height;c.drawImage(img,x-w/2,y-80,w,160);};
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,inspectCanvas.width,inspectCanvas.height);
    c.setTransform(inspectScale,0,0,inspectScale,inspectX,inspectY);
    c.fillStyle='#fff';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('같은 신발을 발자국 위로 끌어 놓으세요',450,58);
    if(shoePick>=0)show(shoeImgs[shoePick],450,235);
    else{c.save();c.shadowColor='#fff';c.shadowBlur=8;show(shoeMask,450,235);c.restore();}
    if(clueArt[10].complete&&clueArt[10].naturalWidth){
      for(let i=0;i<5;i++){
        const x=150+i*150;
        if(i!==shoeDrag)show(shoeImgs[shoeOrder[i]],x,487);
      }
      if(shoeDrag>=0)show(shoeImgs[shoeOrder[shoeDrag]],shoeX,shoeY);
    }
    requestAnimationFrame(drawInspect);
  }
  function drawInspect(now){
    if(inspectOverlay.hidden)return;
    if(activeClue?.kind==='blood'){drawBlood(now);return;}
    if(activeClue?.kind==='footprint'){drawShoe();return;}
    const c=inspectCtx,shirt=clueArt[1],glass=clueArt[2],dt=Math.min(50,now-(inspectAt||now));inspectAt=now;
    glassX+=(glassTargetX-glassX)*Math.min(1,dt/85);glassY+=(glassTargetY-glassY)*Math.min(1,dt/85);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,inspectCanvas.width,inspectCanvas.height);
    c.setTransform(inspectScale,0,0,inspectScale,inspectX,inspectY);c.imageSmoothingEnabled=false;
    if(shirt.complete&&shirt.naturalWidth)c.drawImage(shirt,150,75,600,465);
    c.fillStyle='#fff';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('돋보기로 증거품 4개를 찾으세요  '+inspectFound.size+'/4',450,66);
    c.save();c.beginPath();c.arc(glassX,glassY,57,0,Math.PI*2);c.clip();
    for(let i=0;i<4;i++)if(!inspectFound.has(i)){
      const [img,sx,sy,sw,sh]=itemParts[itemOrder[i]],spot=itemSpots[i];
      if(!img.complete||!img.naturalWidth)continue;
      c.globalAlpha=.07+(inspectFocus===i?Math.min(1,inspectWork/2500)*.93:0);
      c.drawImage(img,sx,sy,sw,sh,spot[0]-48,spot[1]-40,96,80);
    }
    c.restore();c.globalAlpha=1;
    if(glass.complete&&glass.naturalWidth){c.save();c.globalAlpha=.58;c.drawImage(glass,glassX-68,glassY-68,190,198);c.restore();}
    const next=itemSpots.findIndex((spot,i)=>!inspectFound.has(i)&&Math.hypot(spot[0]-glassX,spot[1]-glassY)<45);
    if(next===inspectFocus&&next>=0&&!inspectFlash)inspectWork+=dt;
    else if(!inspectFlash){inspectFocus=next;inspectWork=0;}
    if(inspectFocus>=0&&inspectWork>=2500&&!inspectFlash){inspectFound.add(inspectFocus);playSound(foundSound);inspectFlash={id:inspectFocus,at:now};inspectFocus=-1;inspectWork=0;}
    if(inspectFlash){
      const age=now-inspectFlash.at,[img,sx,sy,sw,sh]=itemParts[itemOrder[inspectFlash.id]];
      if(age<1700&&img.complete&&img.naturalWidth){
        const grow=1-(1-Math.min(1,age/450))**3,w=96+114*grow,h=80+100*grow,bottom=(inspectCanvas.height-inspectY)/inspectScale;
        let y=260-h/2;
        if(age>750){const t=Math.min(1,(age-750)/950),ease=t*t*(3-2*t);y+=(bottom+180-y)*ease;}
        c.drawImage(img,sx,sy,sw,sh,450-w/2,y,w,h);
      }else{inspectFlash=null;if(inspectFound.size===4){finishInspect();return;}}
    }
    requestAnimationFrame(drawInspect);
  }
  inspectCanvas.addEventListener('pointerdown',event=>{if(activeClue?.kind==='footprint'){if(shoePick>=0)return;const r=inspectCanvas.getBoundingClientRect(),x=((event.clientX-r.left)*inspectCanvas.width/r.width-inspectX)/inspectScale,y=((event.clientY-r.top)*inspectCanvas.height/r.height-inspectY)/inspectScale,i=Math.round((x-150)/150);if(i>=0&&i<5&&Math.abs(x-(150+i*150))<=60&&y>=397&&y<=577){shoeDrag=i;shoeX=x;shoeY=y;glassId=event.pointerId;inspectCanvas.setPointerCapture(event.pointerId);}return;}if(activeClue?.kind==='blood'&&isMobile){if(bloodStage===1){bloodStage=2;bloodAt=performance.now();}else if(bloodStage===2&&!bloodDrop){bloodStage=3;bloodDrop={x:glassX,y:glassY-10,last:glassY+5,at:performance.now(),to:Math.min(540,glassY+125)};playSound(dripSound);}return;}const r=inspectCanvas.getBoundingClientRect(),x=((event.clientX-r.left)*inspectCanvas.width/r.width-inspectX)/inspectScale,y=((event.clientY-r.top)*inspectCanvas.height/r.height-inspectY)/inspectScale;glassId=event.pointerId;inspectCanvas.setPointerCapture(event.pointerId);if(activeClue?.kind==='blood'){glassX=x;glassY=y;if(bloodStage===0)bloodStage=1;else if(bloodStage===2&&!bloodDrop){bloodStage=3;bloodDrop={x,y,last:y+15,at:performance.now(),to:Math.min(540,y+135)};playSound(dripSound);}return;}glassDx=glassX-x;glassDy=glassY-y;});
  inspectCanvas.addEventListener('pointermove',event=>{if(activeClue?.kind==='footprint'){if(event.pointerId===glassId&&shoeDrag>=0){const r=inspectCanvas.getBoundingClientRect();shoeX=((event.clientX-r.left)*inspectCanvas.width/r.width-inspectX)/inspectScale;shoeY=((event.clientY-r.top)*inspectCanvas.height/r.height-inspectY)/inspectScale;}return;}if(activeClue?.kind==='blood'){if(isMobile)return;const r=inspectCanvas.getBoundingClientRect();glassX=((event.clientX-r.left)*inspectCanvas.width/r.width-inspectX)/inspectScale;glassY=((event.clientY-r.top)*inspectCanvas.height/r.height-inspectY)/inspectScale;return;}if(event.pointerId!==glassId)return;const r=inspectCanvas.getBoundingClientRect();glassTargetX=Math.max(50,Math.min(850,((event.clientX-r.left)*inspectCanvas.width/r.width-inspectX)/inspectScale+glassDx));glassTargetY=Math.max(70,Math.min(515,((event.clientY-r.top)*inspectCanvas.height/r.height-inspectY)/inspectScale+glassDy));});
  inspectCanvas.addEventListener('pointerup',event=>{if(activeClue?.kind==='footprint'){if(event.pointerId!==glassId||shoeDrag<0)return;const r=inspectCanvas.getBoundingClientRect(),x=((event.clientX-r.left)*inspectCanvas.width/r.width-inspectX)/inspectScale,y=((event.clientY-r.top)*inspectCanvas.height/r.height-inspectY)/inspectScale;if(Math.abs(x-450)<100&&y>105&&y<365){shoePick=shoeOrder[shoeDrag];const clue=activeClue;if(shoePick===shoeAnswer){playSound(dingSound);setTimeout(()=>{if(activeClue===clue)finishInspect();},700);}else{playSound(wrongSound);setTimeout(()=>{if(activeClue===clue)shoePick=-1;},650);}}shoeDrag=-1;glassId=null;return;}if(event.pointerId!==glassId)return;if(activeClue?.kind==='blood'){if(bloodStage===1){const x=Math.floor((glassX-80)*420/470),y=Math.floor((glassY-245)*175/205);bloodStage=x>=0&&x<420&&y>=0&&y<175&&bloodMask.getContext('2d').getImageData(x,y,1,1).data[3]>20?2:0;}else if(bloodStage===3)bloodStage=2;}glassId=null;});
  inspectCanvas.addEventListener('pointercancel',event=>{if(event.pointerId===glassId){glassId=null;shoeDrag=-1;}});
  function reportTarget(){
    if(inputLocked())return;
    if(meeting||phase!=='match'||matchStartFadeAt>=0||bodies.has(multiplayer.id))return;
    let nearest,range=interactionRange*roomSettings.interaction;
    for(const body of bodies.values()){
      if(body.ash)continue;
      const dist=Math.hypot(player.x-body.x,player.y-body.y);
      if(dist<=range&&!wallBetween(player.x,player.y,body.x,body.y)){nearest=body;range=dist;}
    }
    return nearest;
  }
  function killTarget(){
    if(inputLocked())return;
    if(meeting||(!mafia&&playerJob!=='sheriff')||bodies.has(multiplayer.id)||phase!=='match'||matchStartFadeAt>=0||performance.now()<killAt)return;
    let nearest,range=interactionRange*roomSettings.interaction;
    for(const peer of remotePlayers.values()){
      if(bodies.has(peer.id)||(mafia&&allies.includes(peer.id)))continue;
      const dist=Math.hypot(player.x-peer.targetX,player.y-peer.targetY);
      if(dist<=range&&!wallBetween(player.x,player.y,peer.targetX,peer.targetY)){nearest=peer;range=dist;}
    }
    return nearest;
  }
  function kill(){
    if(inputLocked())return;
    const peer=killTarget();
    if(peer&&multiplayer.socket?.readyState===WebSocket.OPEN){
      multiplayer.socket.send(JSON.stringify({type:'kill',id:peer.id}));
    }
  }
  function report(){
    if(inputLocked())return;
    const body=reportTarget();
    if(body&&multiplayer.socket?.readyState===WebSocket.OPEN){
      multiplayer.socket.send(JSON.stringify({type:'report',id:body.id}));
    }
  }
  function interactionTarget(){
    if(inputLocked())return;
    if(phase==='match')return missions.target()?.name||(nearEmergency()?'긴급소집':'');
    if(phase!=='lobby')return '';
    const a=Math.hypot(player.x-closet.x,player.y-(closet.y+closet.height/2-20)),b=Math.hypot(player.x-table.x,player.y-table.y),range=interactionRange*roomSettings.interaction;
    const c=Math.hypot(player.x-paint.x,player.y-paint.y),d=Math.hypot(player.x-kennel.x,player.y-kennel.y);
    const nearest=Math.min(a,b,c,d);
    if(nearest>=range)return '';
    if(nearest===d)return '개집';
    if(nearest===c)return '페인트통';
    return a<=b?'옷장':'테이블';
  }
  const footR = 13;
  function blocked(x,y){
    if(testMode)return x<32||y<32||x>980||y>missionData.testHeight-32;
    if(phase==='match')return bodies.has(multiplayer.id)?x<0||y<0||x>matchWidth||y>matchHeight:matchBlocked(x,y);
    const objects=[{x:closet.x,y:closet.y+closet.height/2+5,solid:closet.width*.78,depth:44},{x:decor.bear.x,y:decor.bear.ySort,solid:30,depth:13},...furniture];
    return objects.some(obj=>{
      if(!obj.solid)return false;
      const nx=Math.max(obj.x-obj.solid/2,Math.min(obj.x+obj.solid/2,x));
      const ny=Math.max(obj.y-obj.depth,Math.min(obj.y,y));
      return (x-nx)**2+(y-ny)**2 < footR**2;
    });
  }
  function syncRemotePlayers(list=[]){
    const seen=new Set();
    for(const peer of list){
      if(!peer || peer.id===multiplayer.id) continue;
      seen.add(peer.id);
      if(peer.dead&&!bodies.has(peer.id))bodies.set(peer.id,{ghostAt:0,removed:true});
      const existing=remotePlayers.get(peer.id);
      if(existing){
        if(phase==='match'&&!bodies.has(multiplayer.id)&&playerJob==='detective'&&!peer.dead&&caseProgress.get(peer.id)?.count!==4){
          const now=performance.now(),last=clueLast.get(peer.id),dist=Math.hypot(peer.x-existing.targetX,peer.y-existing.targetY);
          if(dist>1&&dist<120){
            if(last&&now>=last.next&&Math.hypot(peer.x-last.x,peer.y-last.y)>220){
              if(clues.length<4&&Math.random()<.6)clues.push({id:peer.id,key:++clueSeq,x:existing.targetX,y:existing.targetY,kind:['blood','shirt','footprint'][Math.floor(Math.random()*3)]});
              clueLast.set(peer.id,{x:peer.x,y:peer.y,next:now+20000+Math.random()*40000});
            }else if(!last)clueLast.set(peer.id,{x:peer.x,y:peer.y,next:now+20000+Math.random()*40000});
          }
        }
        existing.targetX=Number.isFinite(peer.x)?peer.x:existing.targetX;
        existing.targetY=Number.isFinite(peer.y)?peer.y:existing.targetY;
        existing.ready=!!peer.ready;
        existing.facing=peer.facing===-1?-1:1;
        existing.frame=Number.isInteger(peer.frame)?peer.frame:0;
        existing.color=peer.color;existing.role=peer.role;existing.job=peer.job;
        existing.pet=peer.pet;
        existing.hatIndex=Number.isInteger(peer.hatIndex)?peer.hatIndex:-1;
        existing.nickname=peer.nickname||existing.nickname||peer.id;
      }else{
        remotePlayers.set(peer.id,{...peer,renderX:peer.x,renderY:peer.y,targetX:peer.x,targetY:peer.y,nickname:peer.nickname||peer.id});
      }
    }
    for(const id of [...remotePlayers.keys()]) if(!seen.has(id)){remotePlayers.delete(id);petTracks.delete(id);tracks.delete(id);}
    for(const [id,voice] of voicePeers)if(!seen.has(id))dropVoice(id,voice);
    for(const id of seen)ensureVoicePeer(id);
  }
  function sendVoice(id,signal){
    if(multiplayer.socket?.readyState===WebSocket.OPEN)multiplayer.socket.send(JSON.stringify({type:'voiceSignal',to:id,signal}));
  }
  function meter(stream){
    voiceContext??=new (window.AudioContext||window.webkitAudioContext)();
    const source=voiceContext.createMediaStreamSource(stream);
    const analyser=voiceContext.createAnalyser();
    analyser.fftSize=voiceSamples.length;
    source.connect(analyser);
    return {source,analyser};
  }
  function level(mic){
    mic.analyser.getByteTimeDomainData(voiceSamples);
    let total=0;
    for(const sample of voiceSamples){
      const n=(sample-128)/128;
      total+=n*n;
    }
    return Math.sqrt(total/voiceSamples.length);
  }
  function dropVoice(id,voice){
    voice.meter?.source.disconnect();
    voice.pc.close();
    voice.audio.pause();
    voice.audio.srcObject=null;
    voice.audio.remove();
    voicePeers.delete(id);
  }
  function ensureVoicePeer(id){
    if(!id||id===multiplayer.id||id.startsWith('B')||voicePeers.has(id))return;
    const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    const transceiver=pc.addTransceiver('audio',{direction:'sendrecv'});
    if(voiceStream)transceiver.sender.replaceTrack(voiceStream.getAudioTracks()[0]);
    const audio=document.createElement('audio');
    audio.autoplay=true;audio.playsInline=true;audio.volume=0;
    document.body.append(audio);
    const voice={pc,transceiver,audio,pending:[]};
    voicePeers.set(id,voice);
    pc.onicecandidate=event=>{if(event.candidate)sendVoice(id,{candidate:event.candidate});};
    pc.ontrack=event=>{
      audio.srcObject=event.streams[0]||new MediaStream([event.track]);
      audio.play().catch(()=>{});
      voice.meter?.source.disconnect();
      voice.meter=meter(audio.srcObject);
    };
    pc.onnegotiationneeded=async()=>{
      if(multiplayer.id>=id)return;
      try{
        const offer=await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendVoice(id,{description:pc.localDescription});
      }catch{}
    };
  }
  async function receiveVoice(id,signal){
    try{
      ensureVoicePeer(id);
      const voice=voicePeers.get(id);
      if(signal.description){
        await voice.pc.setRemoteDescription(signal.description);
        for(const candidate of voice.pending)await voice.pc.addIceCandidate(candidate);
        voice.pending=[];
        if(signal.description.type==='offer'){
          const answer=await voice.pc.createAnswer();
          await voice.pc.setLocalDescription(answer);
          sendVoice(id,{description:voice.pc.localDescription});
        }
      }
      if(signal.candidate){
        if(voice.pc.remoteDescription)await voice.pc.addIceCandidate(signal.candidate);
        else voice.pending.push(signal.candidate);
      }
    }catch{}
  }
  function updateVoice(){
    speech.clear();
    const talk=village.active&&village.canTalk;
    if(voiceEnabled&&voiceAnalyser&&(!village.active||talk)){
      const value=level(voiceAnalyser);
      if(talk)speech.set(multiplayer.id,value);
      else voiceLevel.style.height=Math.min(100,value*500)+'%';
    }else if(!village.active)voiceLevel.style.height='0%';
    const range=phase==='match'?850:360;
    for(const [id,voice] of voicePeers){
      if(village.active){
        const volume=talk?1:0;
        if(talk&&voice.meter&&!voice.audio.paused)speech.set(id,level(voice.meter));
        if(voice.audio.volume!==volume)voice.audio.volume=volume;
      }else{
        const peer=remotePlayers.get(id);
        const distance=peer?Math.hypot(player.x-peer.x,player.y-peer.y):Infinity;
        voice.audio.volume=distance<range?Math.max(0,1-distance/range):0;
      }
    }
  }
  function closeVoice(){
    for(const [id,voice] of voicePeers)dropVoice(id,voice);
    voiceStream?.getTracks().forEach(track=>track.stop());
    voiceStream=null;voiceContext?.close();voiceContext=null;voiceAnalyser=null;speech.clear();voiceEnabled=false;
    voiceIcon.src=media[53];
    voiceButton.setAttribute('aria-label','마이크 켜기');
    voiceLevel.style.height='0%';
  }
  voiceButton.addEventListener('click',async()=>{
    if(!voiceStream){
      if(!navigator.mediaDevices?.getUserMedia){voiceButton.title='HTTPS 또는 localhost에서 마이크를 사용할 수 있습니다.';return;}
      try{
        voiceStream=await navigator.mediaDevices.getUserMedia({audio:true});
        voiceAnalyser=meter(voiceStream);
        for(const voice of voicePeers.values())voice.transceiver.sender.replaceTrack(voiceStream.getAudioTracks()[0]);
        await voiceContext.resume();
        voiceEnabled=true;
        if(village.active&&multiplayer.socket?.readyState===WebSocket.OPEN){
          multiplayer.socket.send(JSON.stringify({type:'mic'}));
        }
      }catch{voiceStream?.getTracks().forEach(track=>track.stop());voiceStream=null;voiceEnabled=false;}
    }else{
      voiceEnabled=!voiceEnabled;
      for(const track of voiceStream.getAudioTracks())track.enabled=voiceEnabled;
    }
    voiceIcon.src=media[54]+(voiceEnabled?'iVBORw0KGgoAAAANSUhEUgAAAC8AAABPCAYAAAB705z2AAAB4klEQVR42u2aUW7DMAiGoUcqOeV2te5M3sOkac0MtuF37FYgWepD6nw2fzCQEKWlLTEhoqIM2R2+dA55ZfjtFvIkmbPNXgADdv3nRyn6TZin3P92ia5K+R0Vz+0nGc0q8lkimy7JdMiIt5bNLEv4hE/4N4CXV0isuBXDjeu3jPMrd1ii3rYywep1o6bMOVzUcOvYN1yMlk1rkoOIviLR5hJJKRnoo6V5qU1kTTB7ERYf92SKLTejZXOeT5NunrAJn/AJ/6bwp7B3XA0vIHA6H/dR+M+O/zzOu2Z0xCzwY4Znq9mikgk+XUv+RutIzxMPT7EOsZlea/DeB1acrj+iOkfsvFZECPKeMNlUJpHZG9aCb1ZSjYjBQHg1vYakxCv66z1h2OtChIzEK1Vu9Ww63Di19LN6PDclnHkK5Bk1a7xj1poU4QntHqM7/2/3mdkE/PvCzDtq0JEM1OpgubpkzhduhYjuqP5hGV2UMweCHobiXcBq8JCkaPNvE2D5OCJUQvMT1MuE7B4kfMInfMInfMIn/AXwH1bCNbNYR0CrafGWKe9IMbIqjxcP6GBtCl/IMHTgc5XQApodM29DyFUZ1R9udsFfATzaaMo4n/ATDjWhWIcLOVzh8r4J/Mt6QCgtDW/fkiJnB/JDPjcAAAAASUVORK5CYII=':'iVBORw0KGgoAAAANSUhEUgAAAEEAAABPCAYAAAC0/ag1AAAGIklEQVR42u1cTW8bRRh+Z5PYfJXKOAltYhs1dk4NMso6HDkkCKlIoNKW3pBAggMSBzjQK1wJR8SFC0JISByKEEIqQpAfAHbUNsmJLAg7kYKdjdVSRJviHQ7tOrPj2d2Z2ZndtepXWmnX2Z2defZ5P2cmACMZyUhY0imVTbtQwXahgjulshmxORMAsM9hpmnchufCQXXWuaTUQ/6WGkA8IDgGrpHX3VJ5MYY+JA6IB4SpptUggXAc1JAEwjMYjLHnCAEkdiAQ68duqbzoOKjRR8rAZq5prQu0i0kAfF+OkFC/ooo7Lno8KOwB+nfHwLWpptVQAUIAIDUAaOgAwL3O72wjpjqQkmta60YPD1DTcFA9xHOYiuyEOgBODjJbiHadUtlkeYoARgizwIcNSBkAY8Gqzf0iFhgkpdIIAg8AUi+yCxU8DCDwAhBoE3iNTSoj35m5FV4ApEBQFEdoE7tQwYZh/CTi3oVBmGpaDdK6pgkIUlUBABzkLPHENyiKKpBux0HO0lTr93oSNqFTOLVkwNgvHEZbCRP6mWGuaTWW262jhrDxa3IJkDwAMiB4XOS1wzvwbrftS8e4VQBjuCAKgCgIzEjwy39uxjFWk1WPsAvlN8mbJne3LytLoMLyAVY7VPyg0iaYrDDaLlQgigpEjhPCBvfao4+rrjd4Bk8D4EDvWeWpNE9myMr6SDYst1tw9c5tFUzAAADPZLLw83Rx4Jn7rIsUXRqy9oBiQ911k+4Pa9NF6G1uKaFCdWIQgPzOdl/t4irE9I0SKZSxutfhTBa7xVq7UMH/Xb2OeYXZ3oS3vdtffR14v051YAZAfvStZrKwRny5J1q/SalDZ2ZuhQyBj1/5FsYWTitPuLSAAADw8sOPwef5E0JAkO3Rxo9lY1SBYOjSn+/+veW5Pvz+ikgA5Lleabfg2uEdbbqujQnuvQfFeW42vPTIMfiCYA8Zc7Bcc+qZ4Mqxzz7tn5OA0HJQnGcBgCAG0Q7CxJkXAtXi7g8/DoDzSmc3NgBiUQcWC1y1YDHjPv3JkjseJnUIDFgeevut/vmtd94bAOB1e4/U/wbEKLzorQLA+yFMcNvzJDx+bPAzfjA48aKdCdK5g4hKuPfQru8Ne492pTQAvoAOFQh+vp+DARBWqkurizSJAYGb/bEAAAD44Hg+CIDU2QReJniKIdVMtk7mEBjjg8ldK0+m3CEl8eFgAqNzJgBA92QZkwD0EHpuctfKA6Rv7iIyE1hs6JbKZtj6Bs41EMNjE8gOVjNZ4FngkWta61EmcQIWeCRrGKsT3jrCcrsFuabl29sQIESqRbXY1YFFz97GFtx48awHAN70ly7CsJ7VFSOIMsEX7SgAANybxCFns9ami1DNZIOMb6LiqethjPHd6xvemuLGpl8NMPSg65PVTFaoHikr44L318gwFiHkCYToGqDMF+xtbsGNM2f7jOAwiLW4DWODfOmHRxEffPJ3F8afXhA3StSgxhZOe2oQuLPfv48BgKki0oxiUEy7UKn75AE8QVWgmyMZ5tO2slBb2kUezJYvkiyI06+rzjWke+azgIs5ecobaXKwQUuiNS7z0P5sebU/EIxXKZuB/OoBEh8Eq4oFlDOBYxmfTM4x0M7e9KknJzJjewAADuBvpnas8zpAMCRswUfEoD7WGZScaP/x11FH0Tld7xEGASN0yT2f3LUu6Y7ODAwXWAxMDARPJzBcjCNEzVFLcOzZyquJ2YT92flzCOHLArYgsk3w+wAS+y/UMEESAGWisxolbhMAmklkbjpX0nKBsF+o/Nk3hjvbTyWVwrKKMJ3iXDwJFAIopSWXp4FQsZI2FAQyOtQdF4gA4TjO86pcZ6iBE4wOtXmHUJcdwWAbMMRCD7ozM7eiBQTXNdG7ZzlkFQJKX6pSa8/WPmKlW9LiDp55hNQepRZldmcr58naZJyVJdFUOWwOM1IRZWDXC98mVmmbQC67DyygkHujaaPIsW+alNBN5bR9ENn1b0gMvh72tVkDFrmfAxAzNLQWsGGR9zvEMTHiozrK8hcls9JxiY5txEMfJ4xAeBBBUDxvESkmwCk5Ev1nNIspAeGBZ4Q5smIjGYk2+R+5BmkQooRFtgAAAABJRU5ErkJggg==');
    voiceButton.setAttribute('aria-label',voiceEnabled?'마이크 끄기':'마이크 켜기');
    voiceButton.setAttribute('aria-pressed',String(voiceEnabled));
  });
  function updateRemotePlayers(dt){
    const follow=Math.min(1, dt*10);
    for(const peer of remotePlayers.values()){
      if(!Number.isFinite(peer.renderX)) peer.renderX=peer.targetX??peer.x??0;
      if(!Number.isFinite(peer.renderY)) peer.renderY=peer.targetY??peer.y??0;
      peer.renderX += ((peer.targetX??peer.x??peer.renderX) - peer.renderX) * follow;
      peer.renderY += ((peer.targetY??peer.y??peer.renderY) - peer.renderY) * follow;
      peer.x = peer.renderX;
      peer.y = peer.renderY;
    }
  }
  function drawFootShadow(x,y,scale=1){
    if(!footShadow.complete || !footShadow.naturalWidth)return;
    ctx.save();
    ctx.globalAlpha=.68;
    ctx.imageSmoothingEnabled=true;
    const w=58*scale,h=12*scale;
    ctx.drawImage(footShadow,x-w/2,y-5*scale-h/2,w,h);
    ctx.restore();
  }
const wardrobeOverlay = document.getElementById('wardrobeOverlay');
  const accessoryGrid = document.getElementById('accessoryGrid');
  const wardrobeTitle=document.getElementById('wardrobeTitle');
  const tokenHud=document.getElementById('tokenHud'),tokenCount=document.getElementById('tokenCount');
  const pets=[{name:'강아지',img:assets.dog,sit:assets.dogSit},{name:'고양이',img:assets.cat,sit:assets.catSit}];
  const petCost=3,petTracks=new Map(),ownedPets=new Set();
  let tokens=0,pet=-1;
  try{
    const saved=JSON.parse(localStorage.getItem('risungPets')||'{}');
    if(Number.isSafeInteger(saved.tokens)&&saved.tokens>=0)tokens=saved.tokens;
    for(const id of saved.owned||[])if(Number.isInteger(id)&&pets[id])ownedPets.add(id);
    if(ownedPets.has(saved.pet))pet=saved.pet;
  }catch{}
  function savePets(){
    localStorage.setItem('risungPets',JSON.stringify({tokens,owned:[...ownedPets],pet}));
  }
  function renderPets(){
    accessoryGrid.replaceChildren();
    tokenCount.textContent=': '+tokens;
    pets.forEach((item,id)=>{
      const entry=document.createElement('div');
      entry.className='accessoryEntry';
      const card=document.createElement('button'),icon=document.createElement('img'),label=document.createElement('div');
      card.type='button';card.className='accessoryCard';
      card.classList.toggle('equipped',pet===id);
      const locked=!ownedPets.has(id);
      card.classList.toggle('locked',locked);
      card.setAttribute('aria-label',item.name+(locked?' 잠금 해제, 토큰 3개':pet===id?' 착용됨':' 착용'));
      icon.src=item.img.src;icon.alt='';icon.className='accessoryIcon';
      card.append(icon);
      if(locked){
        for(const [i,name] of ['lockChain','lockClosed'].entries()){
          const lock=document.createElement('img');
          lock.src=lockImages[i];lock.alt='';lock.className=name;card.append(lock);
        }
      }
      card.addEventListener('click',()=>{
        if(locked){
          playSound(lockedSound);
          if(tokens<petCost)return;
          tokens-=petCost;ownedPets.add(id);
        }else pet=pet===id?-1:id;
        savePets();renderPets();
      });
      label.className='accessoryName';
      label.textContent=item.name+(locked?' · 3 토큰':'');
      entry.append(card,label);accessoryGrid.append(entry);
    });
  }
  const accessoryNames = ['갈색 모자','노란 머리','검은 모자','뿔','새싹','67'];
  const rewardOverlay=document.getElementById('rewardOverlay');
  const rewardScale=document.getElementById('rewardScale');
  const rewardIcon=document.getElementById('rewardIcon');
  const yaySound=document.getElementById('yaySound');
  let rewardTimer;
  function closeReward(){
    clearTimeout(rewardTimer);
    rewardOverlay.classList.remove('open');
    rewardOverlay.setAttribute('aria-hidden','true');
    rewardScale.classList.remove('shrink');
  }
  function dismissReward(){
    if(!rewardOverlay.classList.contains('open')||rewardScale.classList.contains('shrink'))return;
    clearTimeout(rewardTimer);
    rewardScale.classList.add('shrink');
  }
  rewardOverlay.addEventListener('click',dismissReward);
  rewardScale.addEventListener('animationend',event=>{if(event.animationName==='rewardShrink')closeReward();});
  function collect(pick){
    if(inputLocked())return;
    if(owned.has(pick.index))return;
    owned.add(pick.index);saveAccessories();
    keys.clear();stopJoy();
    const part=hatParts[pick.index], hats=assets['hats.png'];
    const scale=180/Math.max(part.w,part.h), w=part.w*scale,h=part.h*scale;
    const rc=rewardIcon.getContext('2d');
    rc.clearRect(0,0,240,240);rc.imageSmoothingEnabled=false;
    rc.drawImage(hats,part.x,part.y,part.w,part.h,(240-w)/2,(240-h)/2,w,h);
    rewardOverlay.classList.add('open');rewardOverlay.setAttribute('aria-hidden','false');
    playSound(yaySound);
    rewardTimer=setTimeout(dismissReward,5000);
  }
  function pickupAt(x,y){
    if(phase!=='lobby')return;
    const zoom=cameraZoom();
    const wx=player.x+(x-width/2)/zoom, wy=player.y-spriteHeight/2+(y-height/2)/zoom;
    return pickups.find(p=>!owned.has(p.index)&&Math.hypot(player.x-p.x,player.y-p.y)<=interactionRange*roomSettings.interaction&&Math.hypot(wx-p.x,wy-p.y)<=18);
  }
  function drawPickups(now){
    if(phase!=='lobby'||!gameActive||!sparkle.complete||!sparkle.naturalWidth)return;
    const size=9+4*(.5+.5*Math.sin(now/240));
    for(const p of pickups){
      if(owned.has(p.index)||Math.hypot(player.x-p.x,player.y-p.y)>interactionRange*roomSettings.interaction)continue;
      ctx.drawImage(sparkle,p.x-size/2,p.y-size/2,size,size*sparkle.naturalHeight/sparkle.naturalWidth);
    }
  }
  function renderAccessoryGrid() {
    accessoryGrid.replaceChildren();
    const hats = assets['hats.png'];
    hatParts.forEach((part,index) => {
      const entry=document.createElement('div'); entry.className='accessoryEntry';
      const card=document.createElement('button'); card.type='button';
      card.className='accessoryCard'+(currentHat===part?' equipped':'');
      card.setAttribute('aria-label',accessoryNames[index]+(currentHat===part?' 착용됨':''));
      const icon=document.createElement('canvas'); icon.width=72; icon.height=60; icon.className='accessoryIcon';
      if(hats.complete&&hats.naturalWidth){const scale=Math.min(1.5,60/part.w,48/part.h),w=part.w*scale,h=part.h*scale;const ictx=icon.getContext('2d');ictx.imageSmoothingEnabled=false;ictx.drawImage(hats,part.x,part.y,part.w,part.h,(icon.width-w)/2,(icon.height-h)/2,w,h);}
      card.appendChild(icon);
      if(index>=3&&!revealed.has(index)){
        card.classList.add('locked');
        card.setAttribute('aria-disabled','true');
        const chain=document.createElement('img'), closed=document.createElement('img'), open=document.createElement('img');
        for(const [i,img] of [chain,closed,open].entries()){
          img.src=lockImages[i];img.className=['lockChain','lockClosed','lockOpen'][i];img.alt='';card.appendChild(img);
        }
        if(owned.has(index)){
          card.classList.add('unlocking');
          chain.addEventListener('animationend',()=>{
            if(!card.isConnected||!wardrobeOverlay.classList.contains('open'))return;
            revealed.add(index);saveAccessories();
            card.classList.remove('locked','unlocking');card.removeAttribute('aria-disabled');
            chain.remove();closed.remove();open.remove();
          },{once:true});
        }
      }
      card.addEventListener('click',()=>{
        if(card.classList.contains('locked')){playSound(lockedSound);return;}
        currentHat=currentHat===part?null:part;
        saveAccessories();
        for(const [i,other] of [...accessoryGrid.querySelectorAll('.accessoryCard')].entries()){
          const equipped=currentHat===hatParts[i];
          other.classList.toggle('equipped',equipped);
          other.setAttribute('aria-label',accessoryNames[i]+(equipped?' 착용됨':''));
        }
      });
      const label=document.createElement('div');label.className='accessoryName';label.textContent=accessoryNames[index];
      entry.append(card,label);accessoryGrid.appendChild(entry);
    });
  }
  function openWardrobe(petShop=false) {
    if(inputLocked())return;
    if(!petShop&&!nearCloset())return;
    keys.clear();stopJoy();
    wardrobeTitle.textContent=petShop?'펫을 선택하세요':'장신구를 선택하세요';
    accessoryGrid.classList.toggle('petGrid',petShop);
    if(petShop)renderPets();
    else renderAccessoryGrid();
    wardrobeOverlay.classList.add('open');
    wardrobeOverlay.setAttribute('aria-hidden','false');
  }
  function closeWardrobe(){wardrobeOverlay.classList.remove('open');wardrobeOverlay.setAttribute('aria-hidden','true');}
  const mainMenu=document.getElementById('mainMenu'), menuStatus=document.getElementById('menuStatus');

  const mainMusic=document.getElementById('mainMusic');
  const pencilSound=document.getElementById('pencilSound');
  const clickSound=document.getElementById('clickSound');
  const walkSound=document.getElementById('walkSound');
  const grassSound=document.getElementById('grassSound');
  const lockedSound=document.getElementById('lockedSound');
  const voteCountdown=document.getElementById('voteCountdown'),voteCrush=document.getElementById('voteCrush');
  const voteSound=document.getElementById('voteSound');
  const killSound=document.getElementById('killSound');
  const gunshotSound=new Audio(media[55]);
  const gunshotFailedSound=new Audio(media[56]);
  const roleSheet=new Image();roleSheet.src=media[57];
  const successSound=document.getElementById('successSound');
  const trashSound=document.getElementById('trashSound');
  const buttonClickSound=document.getElementById('buttonClickSound');
  const emergencySound=document.getElementById('emergencySound');
  const reportSound=document.getElementById('reportSound');
  const deathSound=document.getElementById('deathSound');
  const mafiaSound=document.getElementById('mafiaSound'),mafiaWinSound=document.getElementById('mafiaWinSound'),innocentWinSound=document.getElementById('innocentWinSound');
  const deathOverlay=document.getElementById('deathOverlay');
  const deathBand=document.getElementById('deathBand');
  const deathEnd=4500;
  let deathAt=null;
  function updateDeath(now){
    if(deathAt===null)return;
    const elapsed=now-deathAt;
    if(elapsed>=deathEnd){
      deathAt=null;
      deathOverlay.hidden=true;
      return;
    }
    const fade=Math.max(0,Math.min(1,(deathEnd-elapsed)/500));
    deathOverlay.style.backdropFilter='grayscale('+fade+')';
    deathBand.style.opacity=elapsed>=2000?fade:0;
  }
  function playSound(sound){sound.currentTime=0;sound.play().catch(()=>{});}
  const entryGate=document.getElementById('entryGate');
  const entryCode=document.getElementById('entryCode');
  const entryError=document.getElementById('entryError');
  const firstName=document.getElementById('firstName');
  function playMusic(){if(entryGate.hidden&&!mainMenu.classList.contains('hidden'))mainMusic.play().catch(()=>{});}
  document.getElementById('entryForm').addEventListener('submit',event=>{
    event.preventDefault();
    if(entryCode.value.trim()!=='99991'){
      entryError.textContent='코드가 올바르지 않습니다.';
      entryCode.focus();
      entryCode.select();
      return;
    }
    if(!nicknameInput.value){
      if(firstName.hidden){
        entryError.textContent='';
        entryCode.hidden=entryCode.disabled=true;
        entryCode.labels[0].hidden=true;
        firstName.hidden=firstName.disabled=false;
        firstName.labels[0].hidden=false;
        firstName.focus();
        return;
      }
      const name=sanitizeNickname(firstName.value);
      if(!name){firstName.focus();return;}
      nicknameInput.value=nicknameInput.defaultValue=name;
      settings.save();
    }
    entryGate.hidden=true;
    mainMenu.inert=false;
    playMusic();
  });
  function animateMenuButtonTap(button,action){
    if(button.disabled)return;
    button.disabled=true;
    button.classList.add('tap');
    setTimeout(()=>{
      button.classList.remove('tap');
      button.disabled=false;
      playSound(clickSound);
      action();
    },65);
  }
  document.addEventListener('pointerdown',playMusic);
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button || button.disabled || button.matches('.accessoryCard,#createRoomButton,#showJoinButton'))return;
    playSound(clickSound);
  });
  document.addEventListener('click',event=>{
    const card=event.target.closest('.accessoryCard');
    if(card&&!card.disabled&&!card.classList.contains('locked'))playSound(pencilSound);
  });
  playMusic();

  const joinDialog=document.getElementById('joinDialog'), joinForm=document.getElementById('joinPanel');
  const roomCodeInput=document.getElementById('roomCodeInput'), joinError=document.getElementById('joinError');
  const nicknameInput=document.getElementById('nicknameInput');
  function sanitizeNickname(value){ return String(value||'').replace(/[\r\n\t]/g,' ').replace(/\s+/g,' ').trim().slice(0,12); }
  function getNickname(){
    nicknameInput.value=sanitizeNickname(nicknameInput.value)||nicknameInput.defaultValue;
    nicknameInput.defaultValue=nicknameInput.value;
  }
  const roomHud=document.getElementById('roomHud');
  const readyButton=document.getElementById('readyButton');
  const endRound=document.getElementById('endRound');
  const paintOverlay=document.getElementById('paintOverlay');
  const paintColors=document.getElementById('paintColors');
  const colors=[
    ['흰색',0xffffff],['빨강',0xe63e43],['파랑',0x3885ff],['노랑',0xffd734],
    ['초록',0x278947],['보라',0x8d53c8],['주황',0xff852f],['하늘색',0x83ddff],
    ['분홍',0xf681b8],['연두',0xa9df48],['갈색',0x8b5637],['회색',0x8c98a5],
    ['남색',0x414777],['청록',0x16ad9f],['살구색',0xf6b88b],['자주색',0xa53068]
  ];
  let myColor=0;
  try {
    const saved=Number(localStorage.getItem('risungColor'));
    if(Number.isInteger(saved)&&saved>=0&&saved<colors.length)myColor=saved;
  } catch {}
  const swatches=colors.map(([name,rgb],color)=>{
    const button=document.createElement('button');
    button.type='button';
    button.ariaLabel=name;
    button.title=name;
    button.style.setProperty('--paint','#'+rgb.toString(16).padStart(6,'0'));
    button.append(document.createElement('span'));
    button.addEventListener('click',()=>{
      if(phase==='lobby'&&multiplayer.socket?.readyState===WebSocket.OPEN){
        multiplayer.socket.send(JSON.stringify({type:'color',color}));
      }
    });
    paintColors.append(button);
    return button;
  });
  function updateColors(){
    const used=new Set([...remotePlayers.values()].map(p=>p.color));
    swatches.forEach((button,color)=>{
      button.disabled=used.has(color);
      button.setAttribute('aria-pressed',String(color===myColor));
    });
  }
  function openPaint(){
    if(inputLocked())return;
    stopJoy();keys.clear();updateColors();
    paintOverlay.hidden=false;
    swatches[myColor].focus();
  }
  document.getElementById('closePaint').addEventListener('click',()=>{paintOverlay.hidden=true;});
  endRound.addEventListener('click',()=>{
    if(isRoomOwner&&phase==='match'&&multiplayer.socket?.readyState===WebSocket.OPEN){
      multiplayer.socket.send(JSON.stringify({type:'endRound'}));
    }
  });
  function updateReady(){
    tokenHud.hidden=!gameActive||phase!=='lobby';
    tokenCount.textContent=': '+tokens;
    endRound.hidden=!gameActive||!isRoomOwner||phase!=='match';
    readyButton.hidden=!gameActive||!multiplayer.id||phase!=='lobby';
    readyButton.textContent=isRoomOwner?'시작':ready?'준비됨':'준비안됨';
    readyButton.classList.toggle('host',isRoomOwner);readyButton.classList.toggle('prepared',!isRoomOwner&&ready);
    readyButton.disabled=isRoomOwner&&(remotePlayers.size<3||roomSettings.mode!=='mafia'||[...remotePlayers.values()].some(p=>!p.ready));
  }
  readyButton.addEventListener('click',()=>{
    if(phase!=='lobby'||pendingMatch||multiplayer.socket?.readyState!==WebSocket.OPEN)return;
    if(inputLocked())return;
    multiplayer.socket.send(JSON.stringify(isRoomOwner?{type:'start'}:{type:'ready',ready:!ready}));
  });
  function syncLobby(message){
    ownerId=message.ownerId;isRoomOwner=ownerId===multiplayer.id;
    const me=(message.players||[]).find(p=>p.id===multiplayer.id);
    if(me){ready=!!me.ready;myColor=me.color??0;try{localStorage.setItem('risungColor',String(myColor));}catch{}}
    if(!paintOverlay.hidden)updateColors();
    updateReady();
  }
  const missions=createMissions({
    assets,
    state(){return {id:multiplayer.id,player,practice:testMode,ghost:bodies.has(multiplayer.id),range:interactionRange*roomSettings.interaction,usable:phase==='match'&&!mafia&&deathAt===null&&!inputLocked()};},
    wallBetween,
    stop(){stopJoy();keys.clear();},
    send(message){if(multiplayer.socket?.readyState!==WebSocket.OPEN)return false;multiplayer.socket.send(JSON.stringify(message));return true;},
    sound(sound){sound.volume=settings.values.sfx/100;playSound(sound);},
    electro(){handleMessage({type:'electro',id:multiplayer.id,x:player.x,y:player.y,color:myColor,pet,frame:0,facing:player.facing,hatIndex:hatParts.indexOf(currentHat)});}
  });
  const shockSound=new Audio('/electric-shock.mp3');
  const skeleton=new Image();skeleton.src='/electro-skeleton.png';
  const ash=new Image();ash.src='/electro-ash.png';
  const emergencyTable=matchProps.find(obj=>obj.image==='MusterTable');
  const emergencyOutline=new Image();
  emergencyOutline.src=media[58];
  const emergencyPanel=document.getElementById('emergencyPanel');
  const emergencyCall=document.getElementById('emergencyCall');
  const emergencyButton=emergencyCall.firstElementChild;
  const emergencyClose=document.getElementById('closeEmergency');
  const emergencyAlert=document.getElementById('emergencyAlert');
  const emergencySlide=document.getElementById('emergencySlide');
  const emergencyHand=document.getElementById('emergencyHand');
  let handImage;
  const reportBody=new Image();
  reportBody.src=media[59];
  const reportBodyCanvas=document.getElementById('reportBodyCanvas');
  const raisedButton=new Image(),pressedButton=new Image();
  raisedButton.src=media[60];
  pressedButton.src=media[61];
  document.getElementById('emergencyStripe').src=media[62];
  emergencyHand.src=media[63];
  handImage=emergencyHand.src;
  let emergencyTimer=null;
  function closeEmergency(){
    emergencyPanel.hidden=true;
    emergencyCall.disabled=false;
    emergencyClose.disabled=false;
  }
  emergencyClose.addEventListener('click',closeEmergency);
  emergencyCall.addEventListener('click',()=>{
    if(emergencyCall.disabled||multiplayer.socket?.readyState!==WebSocket.OPEN)return;
    emergencyCall.disabled=true;
    emergencyClose.disabled=true;
    multiplayer.socket.send(JSON.stringify({type:'emergency'}));
  });
  emergencySlide.addEventListener('animationend',()=>{emergencyAlert.hidden=true;closeEmergency();});
  function showEmergency(message){
    const reported=message.type==='reported';
    meeting={stage:'alert'};
    caseTab.hidden=true;caseTab.classList.remove('open');tracks.clear();
    for(const body of bodies.values())body.removed=true;
    if(missions.busy)missions.close(false);
    closeInspect();caseOverlay.hidden=true;
    keys.clear();stopJoy();
    emergencyHand.src=handImage;
    emergencyHand.hidden=reported;
    reportBodyCanvas.hidden=!reported;
    if(reported){
      const ink=reportBodyCanvas.getContext('2d');
      ink.clearRect(0,0,287,180);
      ink.drawImage(reportBody,0,0);
      const data=ink.getImageData(0,0,287,180),seen=new Uint8Array(287*180),stack=[80+80*287];
      const rgb=colors[message.color]?.[1]??0xffffff;
      const red=rgb>>16,green=rgb>>8&255,blue=rgb&255;
      while(stack.length){
        const index=stack.pop();
        if(seen[index])continue;
        seen[index]=1;
        const at=index*4,r=data.data[at],g=data.data[at+1],b=data.data[at+2],a=data.data[at+3];
        if(!a||Math.max(r,g,b)-Math.min(r,g,b)>18||r<70)continue;
        const shade=r/255;
        data.data[at]=red*shade;data.data[at+1]=green*shade;data.data[at+2]=blue*shade;
        const x=index%287,y=Math.floor(index/287);
        if(x)stack.push(index-1);if(x<286)stack.push(index+1);if(y)stack.push(index-287);if(y<179)stack.push(index+287);
      }
      ink.putImageData(data,0,0);
    }
    if(!reported&&message.id===multiplayer.id&&!emergencyPanel.hidden){
      emergencyButton.src=pressedButton.src;
      playSound(buttonClickSound);
    }
    emergencyAlert.inert=false;
    emergencyTimer=setTimeout(()=>{
      emergencyTimer=null;
      emergencyAlert.hidden=false;
      const conan=playerJob==='detective'&&message.id===multiplayer.id&&conanReady>conanUsed;
      if(conan)conanUsed=conanReady;
      playSound(conan?conanSound:reported?reportSound:emergencySound);
    },100);
  }
  function nearEmergency(){
    if(inputLocked())return;
    if(bodies.has(multiplayer.id))return false;
    const {x,y}=emergencyTable;
    return Math.hypot(player.x-x,player.y-y)<=interactionRange*roomSettings.interaction&&!wallBetween(player.x,player.y,x,y);
  }
  const roleCard=document.getElementById('roleCard');
  const portrait=document.getElementById('rolePortrait').getContext('2d');
  const roleCount=document.getElementById('roleCount');
  function startMatch(message){
    petTracks.clear();tracks.clear();
    playerJob=message.job||'citizen';clues.length=0;clueLast.clear();caseProgress.clear();casePlayers.length=0;clueSeq=0;activeClue=null;conanReady=0;conanUsed=0;caseOverlay.hidden=true;closeInspect();
    casePlayers.push(...message.players.filter(p=>p.id!==multiplayer.id));caseIndex=0;caseTab.hidden=playerJob!=='detective';caseTab.classList.remove('open');
    paintOverlay.hidden=true;
    mafia=message.role==='mafia';
    killAt=performance.now()+(mafia?message.cooldown:0);
    playSound(mafiaSound);
    allies=message.allies||[];
    missions.reset(message.tasks||[]);
    missions.update(0);
    roleCard.classList.toggle('mafia',mafia);
    document.getElementById('roleName').textContent=mafia?'마피아':({doctor:'의사',detective:'탐정',sheriff:'보안관'}[playerJob]||'시민');
    roleCount.hidden=mafia;
    roleCount.textContent='마피아가 '+message.mafiaCount+'명 있습니다';
    roleCard.style.opacity='0';
    keys.clear();stopJoy();closeTable();closeWardrobe();settings.close();closeReward();
    interactId=null;pickupPress=null;resultScreen=null;pendingMatch=message;matchStartFadeAt=performance.now();updateRoomHud();
    fade.style.pointerEvents='auto';
  }

  const stabSound=new Audio('/stab.mp3');
  const village=createVillage({
    speech,
    stab:()=>playSound(stabSound),
    leave:leaveRoom,
    send(data){
      if(multiplayer.socket?.readyState===WebSocket.OPEN)multiplayer.socket.send(JSON.stringify(data));
    }
  });
  const settings=createSettings({
    fitVersion:shirtFitVersion,fit(){return shirtFit;},setFit(value){shirtFit=value;},
    canOpen(){return village.active||!gameActive||!inputLocked();},stop(){stopJoy();keys.clear();},closeFit:closeShirtFit,leave:leaveRoom,
    apply(sfx,music){
      for(const sound of [pencilSound,clickSound,yaySound,walkSound,killSound,successSound,trashSound,buttonClickSound,emergencySound,reportSound,shocked1Sound,conanSound,pageFlipSound,foundSound,dingSound,dripSound,wrongSound,deathSound,mafiaSound,mafiaWinSound,innocentWinSound,grassSound,lockedSound,voteCountdown,voteCrush,voteSound,shockSound,stabSound])sound.volume=sfx;
      mainMusic.volume=music;
      village.volume(music,sfx);
    }
  });
  function getPlayerCount() { return remotePlayers.size + (gameActive ? 1 : 0); }
  function updateRoomHud() { roomHud.textContent = phase==='match'||pendingMatch||resultScreen?'':roomCode ? `CODE: ${roomCode} ${getPlayerCount()}/14` : ''; }
  const tableOverlay=document.getElementById('tableOverlay');
  const tableFields=document.getElementById('tableFields');
  const modeList=document.getElementById('modeList');
  const generalTab=document.getElementById('tableGeneral');
  const modesTab=document.getElementById('tableModes');
  const modeButtons=[...modeList.querySelectorAll('button')];
  let tableTab='general';
  function applyRoomSettings(settings=defaultRoomSettings){
    roomSettings=JSON.parse(JSON.stringify(settings));
    updateReady();
    if(tableOverlay.classList.contains('open'))syncTable();
  }
  function sendSetting(patch){
    if(!isRoomOwner||multiplayer.socket?.readyState!==WebSocket.OPEN)return;
    multiplayer.socket.send(JSON.stringify({type:'settings',...patch}));
  }
  function syncTable(){
    for(const button of modeButtons){button.classList.toggle('selected',button.dataset.mode===roomSettings.mode);button.disabled=!isRoomOwner;}
    for(const input of tableFields.querySelectorAll('input')){
      input.disabled=!isRoomOwner;
      const key=input.dataset.key;
      if(input.type==='checkbox')input.checked=roomSettings.mafia.roles[key];
      else if(document.activeElement!==input){
        input.value=key==='speed'?roomSettings.speed/175:key==='vision'?roomSettings.vision/100:key==='interaction'?roomSettings.interaction:roomSettings.mafia[key];
        input.previousElementSibling.lastElementChild.textContent=input.dataset.unit==='×'?Number(input.value).toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+'×':input.value+input.dataset.unit;
      }
    }
  }
  function renderTable(){
    generalTab.classList.toggle('selected',tableTab==='general');modesTab.classList.toggle('selected',tableTab==='mode');modeList.hidden=tableTab!=='mode';
    tableFields.replaceChildren();
    const fields=tableTab==='general'?[['speed','이동속도',.5,2,.05,roomSettings.speed/175,'×'],['vision','화면 확대',.5,1.25,.05,roomSettings.vision/100,'×'],['interaction','상호작용 거리',.5,2,.05,roomSettings.interaction,'×']]:roomSettings.mode==='mafia'?[['count','마피아 인원',1,15,1,roomSettings.mafia.count,'명'],['cooldown','킬 쿨타임',5,120,5,roomSettings.mafia.cooldown,'초'],['discussionTime','토론 시간',5,120,.1,roomSettings.mafia.discussionTime,'초'],['voteTime','투표 시간',15,120,5,roomSettings.mafia.voteTime,'초'],['missions','미션 개수',1,Math.max(1,missionData.list.filter(Boolean).length),1,roomSettings.mafia.missions,'개']]:[];
    for(const [key,name,min,max,step,value,unit] of fields){
      const label=document.createElement('label'),line=document.createElement('span'),title=document.createElement('span'),number=document.createElement('span'),input=document.createElement('input');
      line.className='valueLine';title.textContent=name;line.append(title,number);input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.dataset.key=key;input.dataset.unit=unit;input.disabled=!isRoomOwner;
      const update=()=>{number.textContent=unit==='×'?Number(input.value).toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+unit:input.value+unit;};update();
      input.addEventListener('input',()=>{update();const v=Number(input.value);sendSetting(key==='speed'?{speed:Math.round(v*175)}:key==='vision'?{vision:Math.round(v*100)}:key==='interaction'?{interaction:v}:{mafia:{[key]:v}});});
      label.append(line,input);tableFields.append(label);
    }
    if(tableTab==='mode'&&roomSettings.mode==='mafia')for(const [key,name] of Object.entries({doctor:'의사',sheriff:'보안관',detective:'탐정',elder:'노약자',child:'어린이'})){
      const label=document.createElement('label'),input=document.createElement('input');label.className='roleRow';label.textContent=name;input.type='checkbox';input.dataset.key=key;input.checked=roomSettings.mafia.roles[key];input.disabled=!isRoomOwner;
      input.addEventListener('change',()=>sendSetting({mafia:{roles:{[key]:input.checked}}}));label.append(input);tableFields.append(label);
    }
    syncTable();
  }
  function openTable(){if(inputLocked())return;stopJoy();keys.clear();tableTab='general';tableOverlay.classList.add('open');tableOverlay.setAttribute('aria-hidden','false');renderTable();}
  function closeTable(){tableOverlay.classList.remove('open');tableOverlay.setAttribute('aria-hidden','true');}
  generalTab.addEventListener('click',()=>{tableTab='general';renderTable();});
  modesTab.addEventListener('click',()=>{tableTab='mode';renderTable();});
  for(const button of modeButtons)button.addEventListener('click',()=>sendSetting({mode:button.dataset.mode}));
  document.getElementById('closeTable').addEventListener('click',closeTable);
  function syncSettingsPermissions(){if(tableOverlay.classList.contains('open'))syncTable();}
  function clearRound(){
    meeting=null;voteHud.hidden=true;voteScene.hidden=true;voteWinner.hidden=true;
    voteScene.getAnimations().forEach(animation=>animation.cancel());
    voteCountdown.pause();voteCrush.pause();
    petTracks.clear();
    paintOverlay.hidden=true;
    keys.clear();stopJoy();
    deathAt=null;deathOverlay.hidden=true;deathSound.pause();
    clearTimeout(emergencyTimer);emergencyTimer=null;
    emergencyAlert.hidden=true;closeEmergency();
    emergencySound.pause();reportSound.pause();
    missions.close(false);missions.hud.hidden=true;caseTab.hidden=true;caseTab.classList.remove('open');caseOverlay.hidden=true;closeInspect();clues.length=0;clueLast.clear();caseProgress.clear();casePlayers.length=0;tracks.clear();conanReady=0;conanUsed=0;
    missions.reset();
    bodies.clear();mafia=false;allies=[];killAt=0;stepId=0;killId=null;
    pendingMatch=null;resultScreen=null;matchStartFadeAt=-1;fade.style.opacity='0';fade.style.pointerEvents='none';
    closeReward();settings.close();closeTable();closeWardrobe();
  }
  function resetToMainMenu() {
    village.close();
    closeVoice();
    clearRound();
    testMode=false;
    gameActive = false; roomCode = null; isRoomOwner = false; phase='lobby';ready=false;ownerId=null;updateReady();
    remotePlayers.clear(); multiplayer.id = null; multiplayer.networkTimer = 0;
    document.body.classList.remove('game-active');
    mainMenu.classList.remove('hidden'); menuStatus.textContent = ''; roomHud.textContent = '';
    playMusic();
    joinDialog.classList.remove('open'); joinDialog.setAttribute('aria-hidden','true');
    settings.close(); closeTable(); closeWardrobe(); applyRoomSettings(defaultRoomSettings); settings.apply(); syncSettingsPermissions();
  }
  function leaveRoom() {
    settings.close();
    const socket = multiplayer.socket; multiplayer.socket = null;
    if (socket && socket.readyState < WebSocket.CLOSING) { try { socket.close(); } catch {} }
    resetToMainMenu();
  }
  async function roomRequest(path,data) {
    if(location.protocol==='file:') throw new Error('방을 만들려면 start-host.bat을 실행하고 http://localhost:8080에서 접속해 주세요.');
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data||{})});
    if(!response.headers.get('Content-Type')?.includes('application/json')) throw new Error('게임 서버에 연결되지 않았습니다. start-host.bat을 실행하고 http://localhost:8080에서 접속해 주세요.');
    const result=await response.json(); if(!response.ok) throw new Error(result.error||'요청을 처리하지 못했습니다.'); return result;
  }
  function enterRoom(code) {
    getNickname();
    phase='lobby';ready=false;ownerId=null;roomCode=String(code).toUpperCase(); gameActive=true; mainMenu.classList.add('hidden');
    mainMusic.pause(); mainMusic.currentTime=0;
    joinDialog.classList.remove('open'); joinDialog.setAttribute('aria-hidden','true');
    document.body.classList.add('game-active'); applyRoomSettings(defaultRoomSettings); settings.apply(); updateRoomHud(); syncSettingsPermissions(); village.open(roomCode); connectRoom(roomCode);
  }
  function createRoom() {
    menuStatus.textContent='방을 만들고 있습니다...';
    roomRequest('/api/rooms/create').then(result=>enterRoom(result.code)).catch(error=>{menuStatus.textContent=error.message.includes('Failed to fetch')?'호스트 서버(start-host.bat)에서 게임을 열어 주세요.':error.message;});
  }
  function joinRoom() {
    const code=roomCodeInput.value.trim().toUpperCase();
    if(code.length!==6){joinError.textContent='6자리 방 코드를 입력하세요.';return;}
    joinError.textContent='방을 찾는 중...';
    roomRequest('/api/rooms/join',{code}).then(result=>enterRoom(result.code)).catch(error=>{joinError.textContent=error.message.includes('Failed to fetch')?'호스트 주소로 게임을 열어 주세요.':error.message;});
  }
  function connectRoom(code) {
    const scheme=location.protocol==='https:'?'wss':'ws';
    const socket=new WebSocket(`${scheme}://${location.host}/ws?code=${encodeURIComponent(code)}&nickname=${encodeURIComponent(nicknameInput.value)}&color=${myColor}`);
    multiplayer.socket=socket;
    socket.addEventListener('open',()=>{
      updateRoomHud();
      if(voiceEnabled)socket.send(JSON.stringify({type:'mic'}));
    });
    socket.addEventListener('message',event=>{
      let message; try{message=JSON.parse(event.data)}catch{return;}
      if(socket!==multiplayer.socket)return;
      if(message.type==='voiceSignal')return receiveVoice(message.from,message.signal);
      if(message.type==='village'){
        multiplayer.id=message.id;
        isRoomOwner=message.ownerId===message.id;
        const me=message.players.find(p=>p.id===message.id);
        if(myColor!==me.color){
          myColor=me.color;
          try{localStorage.setItem('risungColor',String(myColor));}catch{}
        }
        if(typeof RTCPeerConnection!=='undefined'){
          const audible=new Set(message.players.filter(p=>!p.dead&&!p.bot&&(me.mic||p.mic)).map(p=>p.id));
          for(const [id,peer] of voicePeers){
            if(audible.has(id))continue;
            dropVoice(id,peer);
          }
          for(const id of audible)ensureVoicePeer(id);
        }
      }
      village.receive(message);
    });
    socket.addEventListener('close',()=>{
      if(multiplayer.socket===socket){
        multiplayer.socket=null;
        remotePlayers.clear();
        if(gameActive) resetToMainMenu();
      }
    });
    socket.addEventListener('error',()=>{});
  }
  function handleMessage(message){
      if(message.type==='voiceSignal'){receiveVoice(message.from,message.signal);return;}
      if(message.type==='welcome'){
        multiplayer.id=message.id;
        myColor=message.color??0;
        try{localStorage.setItem('risungColor',String(myColor));}catch{}
        isRoomOwner = message.ownerId === multiplayer.id;
        applyRoomSettings(message.settings || defaultRoomSettings);
        if(message.spawn){player.x=message.spawn.x;player.y=message.spawn.y;}
        syncRemotePlayers(message.players||[]);
        syncLobby(message);
        updateRoomHud();
        syncSettingsPermissions();
      } else if(message.type==='roundEnded'){
        clearRound();
        phase='lobby';
        Object.assign(player,message.spawn,{distance:0,facing:1});
        remotePlayers.clear();
        syncRemotePlayers(message.players);
        syncLobby(message);
        updateRoomHud();syncSettingsPermissions();
      } else if(message.type==='started') {
        startMatch(message);
      } else if(message.type==='missionOpen'){
        missions.start(message.id);
      } else if(message.type==='missionDrop'){
        missions.drop(message);
      } else if(message.type==='missionProgress'){
        missions.progress(message);
      } else if(message.type==='investigationResult'){
        const old=caseProgress.get(message.id)?.count||0;
        caseProgress.set(message.id,{count:message.count,role:message.role,job:message.job});
        if(message.count===4){clues.splice(0,clues.length,...clues.filter(item=>item.id!==message.id));if(message.role==='mafia'&&old<4){conanReady++;playSound(shocked1Sound);}}
        caseAnim={id:message.id,from:old,to:message.count,at:performance.now()};
        openCase(message.id);
      } else if(message.type==='meetingStart'){
        beginVote(message);
      } else if(message.type==='meetingVote'){
        meeting.stage='vote';meeting.end=performance.now()+message.remaining;
      } else if(message.type==='meetingShort'){
        meeting.end=performance.now()+message.remaining;
      } else if(message.type==='meetingVoted'){
        meeting.voted.add(message.id);playSound(voteSound);
      } else if(message.type==='meetingReveal'){
        if(!caseOverlay.hidden)closeCase();
        caseTab.hidden=true;
        voteCountdown.pause();
        voteHud.hidden=true;
        meeting.stage='reveal';meeting.votes=message.votes;meeting.interval=message.interval;meeting.start=performance.now();
      } else if(message.type==='meetingResult'){
        beginResult(message.out);
      } else if(message.type==='meetingResume'){
        meeting=null;voteHud.hidden=true;
        if(mafia)killAt=performance.now()+message.cooldown;
        caseTab.hidden=playerJob!=='detective'||bodies.has(multiplayer.id);caseTab.classList.remove('open');tracks.clear();
        voteScene.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease-out'}).onfinish=()=>{
          voteScene.hidden=true;
        };
        bodies.clear();petTracks.clear();keys.clear();stopJoy();
        Object.assign(player,message.spawn,{distance:0});
        for(const p of message.players)if(p.dead)bodies.set(p.id,{ghostAt:0,removed:true});
        if(bodies.has(multiplayer.id)){caseTab.hidden=true;caseOverlay.hidden=true;closeInspect();tracks.clear();clues.length=0;clueLast.clear();}
        remotePlayers.clear();syncRemotePlayers(message.players);
      } else if(message.type==='winner'){
        caseTab.hidden=true;caseTab.classList.remove('open');caseOverlay.hidden=true;closeInspect();
        meeting={stage:'finished'};keys.clear();stopJoy();voteCountdown.pause();
        const title=message.winner==='mafia'?'마피아 승리':'시민 승리';
        roleCard.classList.toggle('mafia',message.winner==='mafia');
        document.getElementById('roleName').textContent=title;
        roleCount.hidden=true;roleCard.style.opacity='0';
        resultScreen={winner:message.winner,players:message.players||[],at:performance.now()};
        matchStartFadeAt=-1;pendingMatch=null;missions.hud.hidden=true;voteHud.hidden=true;
        fade.style.opacity='0';fade.style.pointerEvents='auto';
        playSound(message.winner==='mafia'?mafiaWinSound:innocentWinSound);
        if(message.award){tokens+=message.award;savePets();}
      } else if(message.type==='emergency'||message.type==='reported'){
        showEmergency(message);
      } else if(message.type==='emergencyRejected'){
        emergencyCall.disabled=false;emergencyClose.disabled=false;
      } else if(message.type==='electro'){
        const now=performance.now(),{id,x,y}=message;
        bodies.set(id,{id,x,y,color:message.color,pet:message.pet,frame:message.frame,facing:message.facing,hatIndex:message.hatIndex,ash:true,shockAt:now,ghostAt:now+1500});
        petTracks.delete(id);
        shockSound.volume=settings.values.sfx/100;playSound(shockSound);
        if(id===multiplayer.id){
          missions.close(false);settings.close();keys.clear();stopJoy();
          player.x=x;player.y=y;player.distance=0;
          deathAt=now-deathEnd+1500;deathOverlay.hidden=true;
        }
      } else if(message.type==='killed'){
        const {id,killer,x,y}=message;
        const now=performance.now();
        if(message.job==='sheriff'&&message.sound!==false){const sound=message.shotFailed?gunshotFailedSound:gunshotSound;sound.currentTime=0;sound.play();}
        if(id===multiplayer.id){
          caseTab.hidden=true;caseTab.classList.remove('open');caseOverlay.hidden=true;closeInspect();tracks.clear();clues.length=0;clueLast.clear();
          deathAt=now;
          updateDeath(now);
          deathOverlay.hidden=false;
          playSound(deathSound);
        }else if(killer===multiplayer.id&&message.job!=='sheriff')playSound(killSound);
        bodies.set(id,{id,x,y,color:message.color,pet:message.pet,start:null,ghostAt:now+deathEnd});
        petTracks.delete(id);
        if(killer===multiplayer.id||id===multiplayer.id){
          player.x=killer===multiplayer.id&&message.shotFailed?(message.killerX??x):x;player.y=killer===multiplayer.id&&message.shotFailed?(message.killerY??y):y;player.distance=0;
          if(pendingMatch)pendingMatch.spawn={x:player.x,y:player.y};
          if(killer===multiplayer.id){stepId=message.step;killAt=performance.now()+message.cooldown;}
          else{settings.close();closeEmergency();missions.close(false);keys.clear();stopJoy();}
        }
        const peer=remotePlayers.get(killer);
        if(peer){peer.renderX=peer.targetX=x;peer.renderY=peer.targetY=y;}
      } else if(message.type==='players') {
        if(pendingMatch&&message.phase==='match'){pendingMatch.players=message.players;return;}
        if(message.phase!==phase)return;
        syncRemotePlayers(message.players||[]);
        const wasOwner=isRoomOwner;
        syncLobby(message);
        updateRoomHud();
        if(wasOwner!==isRoomOwner)syncSettingsPermissions();
      } else if (message.type==='settings') {
        const oldMode=roomSettings.mode;
        applyRoomSettings(message.settings);
        if(oldMode!==roomSettings.mode&&tableOverlay.classList.contains('open')&&tableTab==='mode')renderTable();
      }
  }
  function enterFullscreen(){
    if(!isMobile)return;
    const lock=()=>{if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});};
    if(!document.fullscreenElement && document.documentElement.requestFullscreen){
      document.documentElement.requestFullscreen().then(lock).catch(()=>{});
    }else lock();
  }
  document.getElementById('createRoomButton').addEventListener('click',event=>{enterFullscreen();animateMenuButtonTap(event.currentTarget,createRoom);});
  document.getElementById('showJoinButton').addEventListener('click',event=>{enterFullscreen();animateMenuButtonTap(event.currentTarget,()=>{joinError.textContent='';joinDialog.classList.add('open');joinDialog.setAttribute('aria-hidden','false');roomCodeInput.focus();});});
  joinForm.addEventListener('submit',event=>{event.preventDefault();joinRoom();});
  document.getElementById('cancelJoin').addEventListener('click',()=>{joinDialog.classList.remove('open');joinDialog.setAttribute('aria-hidden','true');});
  roomCodeInput.addEventListener('input',()=>{roomCodeInput.value=roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);});
  nicknameInput.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing)nicknameInput.blur();});
  nicknameInput.addEventListener('change',()=>{getNickname();settings.save();});
  mainMenu.addEventListener('mousemove',event=>{ if(mainMenu.classList.contains('hidden')) return; const rect=mainMenu.getBoundingClientRect(); const mx=((event.clientX-rect.left)/rect.width-.5)*2; const my=((event.clientY-rect.top)/rect.height-.5)*2; mainMenu.style.setProperty('--mx', mx.toFixed(4)); mainMenu.style.setProperty('--my', my.toFixed(4)); });
  mainMenu.addEventListener('mouseleave',()=>{ mainMenu.style.setProperty('--mx','0'); mainMenu.style.setProperty('--my','0'); });
  document.addEventListener('selectstart',event=>{
    if(!event.target.closest?.('input,textarea,[contenteditable=true]'))event.preventDefault();
  });


  document.getElementById('closeWardrobe').addEventListener('click',closeWardrobe);

  window.addEventListener('keydown',event=>{if(event.key==='Escape'){if(!caseOverlay.hidden){closeCase();return;}if(!inspectOverlay.hidden){closeInspect();return;}if(!fitPanel.hidden){closeShirtFit();openFit.focus();return;}if(!paintOverlay.hidden){paintOverlay.hidden=true;return;}if(!emergencyAlert.hidden||emergencyTimer!==null)return;if(!emergencyPanel.hidden){if(!emergencyCall.disabled)closeEmergency();return;}if(missions.busy){missions.close();return;}if(tableOverlay.classList.contains('open')){closeTable();return;}if(settings.opened){settings.close(); return;} if(wardrobeOverlay.classList.contains('open'))closeWardrobe();}});
  applyRoomSettings(defaultRoomSettings);
  settings.load();
  nicknameInput.defaultValue=nicknameInput.value;
  settings.apply();
  syncSettingsPermissions();
  function interact(){
    if(inputLocked())return;
    const target=interactionTarget();
    if(!target)return;
    playSound(clickSound);
    if(phase==='match'){
      const site=missions.target();
      if(site){missions.open(site);return;}
      if(nearEmergency()){
        stopJoy();keys.clear();emergencyButton.src=raisedButton.src;emergencyPanel.hidden=false;emergencyCall.focus();
      }
    }else if(target==='옷장')openWardrobe();else if(target==='페인트통')openPaint();else if(target==='개집')openWardrobe(true);else openTable();
  }
  const joy=document.getElementById('joy');
  const joyKnob=document.getElementById('joyKnob');
  let joyId=null,joyX=0,joyY=0,joyDx=0,joyDy=0,interactId=null,killId=null,pickupPress=null;
  function stopJoy(){joyId=null;joyDx=0;joyDy=0;joy.style.display='none';}
  function press(event,capture){
    if(meeting){
      voteClick(event);
      return;
    }
    if(inputLocked())return;
    const rect=canvas.getBoundingClientRect(), x=event.clientX-rect.left, y=event.clientY-rect.top, b=buttonBox(),skill=skillBox(b);
    if(phase==='match'&&!bodies.has(multiplayer.id)&&x>=b.x&&x<=b.x+b.w&&y>=reportY(b)&&y<=reportY(b)+b.h){
      event.preventDefault();report();
      return;
    }
    if(phase==='match'&&x>=skill.x&&x<=skill.x+skill.w&&y>=skill.y&&y<=skill.y+skill.h&&playerJob==='detective'){
      event.preventDefault();if(isMobile){useSkill();return;}skillId=event.pointerId;if(capture)canvas.setPointerCapture(event.pointerId);return;
    }
    const left=width-b.x-b.w;
    if(phase==='match'&&(mafia||playerJob==='sheriff')&&x>=left&&x<=left+b.w&&y>=b.y&&y<=b.y+b.h){
      event.preventDefault();if(isMobile){kill();return;}killId=event.pointerId;if(capture)canvas.setPointerCapture(event.pointerId);return;
    }
    if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){event.preventDefault();if(isMobile){interact();return;}interactId=event.pointerId;if(capture)canvas.setPointerCapture(event.pointerId);return;}
    const pick=pickupAt(x,y);
    if(pick&&!pickupPress){event.preventDefault();pickupPress={id:event.pointerId,pick};if(capture)canvas.setPointerCapture(event.pointerId);return;}
    if(!isMobile || joyId!==null)return;
    event.preventDefault();
    joyId=event.pointerId;joyX=event.clientX;joyY=event.clientY;
    joy.style.left=joyX+'px';joy.style.top=joyY+'px';joy.style.display='block';
    joyDx=0;joyDy=0;joyKnob.style.left='50%';joyKnob.style.top='50%';
    if(capture)canvas.setPointerCapture(event.pointerId);
  }
  canvas.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch')press(event,true);});
  canvas.addEventListener('touchstart',event=>{
    for(const touch of event.changedTouches)press({pointerId:touch.identifier,clientX:touch.clientX,clientY:touch.clientY,preventDefault:()=>event.preventDefault()},false);
  },{passive:false});
  function move(event){
    if(event.pointerId!==joyId)return;
    event.preventDefault();
    const x=event.clientX-joyX,y=event.clientY-joyY,len=Math.hypot(x,y),scale=Math.min(len,45)/(len||1);
    joyDx=x*scale/45;joyDy=y*scale/45;
    joyKnob.style.left=`calc(50% + ${x*scale}px)`;
    joyKnob.style.top=`calc(50% + ${y*scale}px)`;
  }
  canvas.addEventListener('pointermove',event=>{if(event.pointerType!=='touch')move(event);});
  canvas.addEventListener('touchmove',event=>{
    for(const touch of event.changedTouches)if(touch.identifier===joyId)move({pointerId:touch.identifier,clientX:touch.clientX,clientY:touch.clientY,preventDefault:()=>event.preventDefault()});
  },{passive:false});
  function release(event){
    if(inputLocked()){cancel(event);return;}
    if(pickupPress&&event.pointerId===pickupPress.id){
      const {pick}=pickupPress;pickupPress=null;
      const r=canvas.getBoundingClientRect();
      if(!rewardOverlay.classList.contains('open')&&!settings.opened&&!wardrobeOverlay.classList.contains('open')&&!tableOverlay.classList.contains('open')&&pickupAt(event.clientX-r.left,event.clientY-r.top)===pick)collect(pick);
      return;
    }
    if(event.pointerId===killId){
      killId=null;
      const b=buttonBox(),left=width-b.x-b.w,r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
      if(x>=left&&x<=left+b.w&&y>=b.y&&y<=b.y+b.h)kill();
      event.preventDefault();return;
    }
    if(event.pointerId===skillId){skillId=null;event.preventDefault();const b=buttonBox(),q=skillBox(b),r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;if(x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h)useSkill();return;}
    if(event.pointerId===interactId){interactId=null;event.preventDefault();const b=buttonBox(),r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)interact();return;}
    if(event.pointerId===joyId)stopJoy();
  }
  canvas.addEventListener('pointerup',event=>{if(event.pointerType!=='touch')release(event);});
  canvas.addEventListener('touchend',event=>{
    for(const touch of event.changedTouches)release({pointerId:touch.identifier,clientX:touch.clientX,clientY:touch.clientY,preventDefault:()=>event.preventDefault()});
  },{passive:false});
  function cancel(event){if(pickupPress?.id===event.pointerId)pickupPress=null;if(event.pointerId===interactId)interactId=null;if(event.pointerId===skillId)skillId=null;if(event.pointerId===killId)killId=null;if(event.pointerId===joyId)stopJoy();}
  canvas.addEventListener('pointercancel',event=>{if(event.pointerType!=='touch')cancel(event);});
  canvas.addEventListener('touchcancel',event=>{for(const touch of event.changedTouches)cancel({pointerId:touch.identifier});});

  window.addEventListener('keydown',event=>{
    if(event.code==='KeyR'&&playerJob==='detective'&&phase==='match'&&!settings.opened){event.preventDefault();if(!event.repeat)useSkill();}
    if(event.code==='Space'&&(mafia||playerJob==='sheriff')&&phase==='match'&&!settings.opened){
      event.preventDefault();if(!event.repeat)kill();
    }
  });
  window.addEventListener('keydown', event => { if(event.code==='KeyF'&&gameActive&&phase==='match'&&!event.repeat&&!settings.opened){event.preventDefault();report();}if (gameActive && event.key.toLowerCase() === 'e' && !event.repeat) interact(); });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    renderCanvas.width=Math.max(1,Math.round(width*pixelScale));
    renderCanvas.height=Math.max(1,Math.round(height*pixelScale));
    ctx.setTransform(renderCanvas.width/width,0,0,renderCanvas.height/height,0,0);
    if (player.x === 0 && player.y === 0) {
      player.x = mapWidth / 2;
      player.y = mapHeight / 2;
    }
    if(phase==='lobby'){
    player.x = Math.max(wallThickness + footR, Math.min(mapWidth - wallThickness - footR, player.x));
    player.y = Math.max(wallThickness + footR, Math.min(mapHeight - footR, player.y));
    }
  }
  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('keydown', event => {
    if(inputLocked()){keys.clear();return;}
    const key = event.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(key)) {
      event.preventDefault();
      keys.add(key);
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  let previous = performance.now();
  const mask=document.createElement('canvas');
  mask.width=128;mask.height=144;
  const ink=mask.getContext('2d');
  const tints=new Map();
  function tinted(img,color){
    if(!color||!colors[color]||!img.complete||!img.naturalWidth)return img;
    if(!tints.has(img))tints.set(img,new Map());
    const cache=tints.get(img);
    if(cache.has(color))return cache.get(color);
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const paint=canvas.getContext('2d');
    paint.drawImage(img,0,0);
    const pixels=paint.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
    const rgb=colors[color][1];
    for(let i=0;i<data.length;i+=4){
      const shade=data[i];
      if(!data[i+3]||shade<185||shade!==data[i+1]||shade!==data[i+2])continue;
      data[i]=(rgb>>16)*shade/255;
      data[i+1]=((rgb>>8)&255)*shade/255;
      data[i+2]=(rgb&255)*shade/255;
    }
    paint.putImageData(pixels,0,0);
    cache.set(color,canvas);
    return canvas;
  }
  function drawPeer(peer,marked,showName=true) {
      const px=Number.isFinite(peer.renderX)?peer.renderX:peer.x;
      const py=Number.isFinite(peer.renderY)?peer.renderY:peer.y;
      drawFootShadow(px,py);
      const hat=hatParts[peer.hatIndex];
      if(marked){
        ink.clearRect(0,0,mask.width,mask.height);
        drawAvatar(ink,64,140,peer.frame,peer.facing,hat||null,peer.color,defaultShirtFit);
        ink.globalCompositeOperation='source-in';
        ink.fillStyle=marked===true?'#ff2222':marked;ink.fillRect(0,0,mask.width,mask.height);
        ink.globalCompositeOperation='source-over';
        for(const dx of [-2,0,2])for(const dy of [-2,0,2]){
          if(dx||dy)ctx.drawImage(mask,px-64+dx,py-140+dy);
        }
      }
      drawAvatar(ctx,px,py,peer.frame,peer.facing,hat||null,peer.color,defaultShirtFit);
      if(showName&&peer.id!==multiplayer.id)drawName(peer.nickname||peer.id,px,py-spriteHeight-10,nameColor(peer.id,peer.ready),peer.id,peer.ready);
  }
  function drawAvatar(target,x,y,frame,facing=player.facing,visibleHat=currentHat,color=myColor,fit=shirtFit){
    const img=frame===4?assets.votePose:frames[frame];
    if(!img.complete||!img.naturalWidth)return;
    target.save();
    target.translate(x, y);
    target.scale(facing, 1);
    target.imageSmoothingEnabled = false;
    if(frame===4)target.drawImage(img,-spriteWidth/2-0.5,-spriteHeight,spriteWidth*62/61,spriteHeight*73/71);
    else target.drawImage(img,-spriteWidth/2,-spriteHeight,spriteWidth,spriteHeight);
    const frameHatY = frame === 2 ? 1 : 0;
    const shirt=assets.shirt;
    if(shirt.complete&&shirt.naturalWidth){
      target.drawImage(tinted(shirt,color),-spriteWidth/2+fit.x*fitSx,-spriteHeight+fit.y*fitSy+frameHatY,fit.w*fitSx,fit.h*fitSy);
    }
    if (visibleHat) {
      const hats = assets['hats.png'];
      if (hats.complete && hats.naturalWidth) {
        if (hatParts.indexOf(visibleHat) === 5) {
          target.save();
          target.scale(facing, 1);
          const blueDx = visibleHat.dx + (facing === -1 ? 2 : 0);
          target.drawImage(hats, visibleHat.x, visibleHat.y, visibleHat.w, visibleHat.h, -visibleHat.w/2 + blueDx, -spriteHeight + visibleHat.headY - visibleHat.h + frameHatY, visibleHat.w, visibleHat.h);
          target.restore();
        } else {
          target.drawImage(hats, visibleHat.x, visibleHat.y, visibleHat.w, visibleHat.h, -visibleHat.w/2 + visibleHat.dx, -spriteHeight + visibleHat.headY - visibleHat.h + frameHatY, visibleHat.w, visibleHat.h);
        }
      }
    }
    target.restore();
  }
  function drawName(name,x,y,color,id,prepared){
    let text=name.slice(0,12);
    const peer=remotePlayers.get(id);
    if(phase==='match'&&bodies.has(multiplayer.id)&&peer&&!bodies.has(id)&&peer.role){
      const job=peer.role==='mafia'?'마피아':({doctor:'의사',detective:'탐정',sheriff:'보안관',elder:'노약자',child:'어린이'}[peer.job]||'시민');
      text+=' ('+job+')';if(peer.role==='mafia')color='#ff3333';
    }
    ctx.save();
    ctx.fillStyle=color;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.lineWidth=3;
    ctx.font='600 14px system-ui,sans-serif';ctx.textAlign='center';
    ctx.strokeText(text,x,y);ctx.fillText(text,x,y);
    const badge=phase==='lobby'&&id?assets[id===ownerId?'statusCrown':prepared?'statusCheck':'statusX']:null;
    if(badge?.complete&&badge.naturalWidth)ctx.drawImage(badge,x+ctx.measureText(text).width/2+4,y-14,16,14);
    ctx.restore();
  }
  function drawLocal(frame){
    if(frames[frame].complete && frames[frame].naturalWidth){
      drawFootShadow(player.x,player.y);
      drawAvatar(ctx,player.x,player.y,frame);
      if(phase==='lobby')drawName(nicknameInput.value,player.x,player.y-spriteHeight-10,nameColor(multiplayer.id,ready),multiplayer.id,ready);
    }

  }
  function drawWindowDecor(){
    const img = assets['window_fixed.png'];
    if (!img.complete || !img.naturalWidth || !windowMask.complete || !windowMask.naturalWidth) return;
    const {x, y, width:w, height:h} = decor.window;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(windowMask, x-w/2, y, w, h);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#000000';
    ctx.fillRect(x-w/2, y, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(img, x-w/2, y, w, h);
    ctx.restore();
  }
  function drawBear(){
    const img = assets['bear.png'];
    if (img.complete && img.naturalWidth) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, decor.bear.x - decor.bear.width/2, decor.bear.y - decor.bear.height/2, decor.bear.width, decor.bear.height);
      ctx.restore();
    }
  }
  const bottomWall=document.createElement('canvas');
  bottomWall.width=mapWidth;bottomWall.height=wallThickness;
  const wallCtx=bottomWall.getContext('2d');
  function drawBottomWallForeground(){
    const innerX=wallThickness,innerW=mapWidth-wallThickness*2;
    wallCtx.clearRect(0,0,mapWidth,wallThickness);
    wallCtx.imageSmoothingEnabled=false;
    wallCtx.fillStyle=wallPattern||'#795537';
    wallCtx.fillRect(innerX,0,innerW,wallThickness);
    const win=assets['window_fixed.png'], x=bottomWindow.x-bottomWindow.width/2,y=10;
    if(win.complete&&win.naturalWidth&&windowMask.complete&&windowMask.naturalWidth){
      wallCtx.globalCompositeOperation='destination-out';
      wallCtx.drawImage(windowMask,x,y,bottomWindow.width,bottomWindow.height);
      wallCtx.globalCompositeOperation='source-over';
      wallCtx.drawImage(win,x,y,bottomWindow.width,bottomWindow.height);
    }
    const img=assets['door.png'];
    if(img.complete&&img.naturalWidth)wallCtx.drawImage(img,door.x-door.w/2,3,door.w,door.h);
    ctx.drawImage(bottomWall,0,mapHeight-wallThickness);
  }
  function drawCloset(){
    const closetImg = assets['cloth.png'];
    if (closetImg.complete && closetImg.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      if (interactionTarget()==='옷장' && closetOutline) {
        ctx.drawImage(closetOutline, closet.x - closet.width/2 - 2, closet.y - closet.height/2 - 2, closet.width + 4, closet.height + 4);
      }
      ctx.drawImage(closetImg, closet.x - closet.width/2, closet.y - closet.height/2, closet.width, closet.height);
    }
  }
  function drawGhost(x,y,facing,now){
    if(!ghost.complete||!ghost.naturalWidth)return;
    const w=spriteWidth*55/61,h=spriteHeight*70/71;
    ctx.save();
    ctx.translate(x,y+Math.sin(now/240)*3);
    ctx.scale(facing,1);
    ctx.globalAlpha=.52;
    const frame=Math.floor(now/155)%4;
    const pose=frame===3?1:frame;
    ctx.drawImage(ghost,pose*55,0,55,70,-w/2,-h,w,h);
    ctx.restore();
  }
  function drawPet(img,x,y,hop){
    if(!img.complete||!img.naturalWidth)return;
    const w=img.naturalWidth*1.4,h=img.naturalHeight*1.4;
    drawFootShadow(x,y,.55);
    ctx.drawImage(img,x-w/2,y-h-hop,w,h);
  }
  function followPet(items,key,id,x,y,facing,dt,now){
    const item=pets[id];
    if(!item){petTracks.delete(key);return;}
    const tx=x+44*facing,ty=y+6;
    let track=petTracks.get(key);
    if(!track||Math.hypot(track.x-tx,track.y-ty)>220){
      track={x:tx,y:ty};
      petTracks.set(key,track);
    }
    const dx=tx-track.x,dy=ty-track.y;
    const step=Math.min(1,dt*8);
    track.x+=dx*step;track.y+=dy*step;
    const hop=(.5-.5*Math.cos(now/43))*Math.min(9,Math.hypot(dx,dy));
    items.push({y:track.y,order:.5,sight:true,local:key===multiplayer.id,draw:()=>drawPet(item.img,track.x,track.y,hop)});
  }
  const voteHud=document.getElementById('voteHud'),voteFill=document.getElementById('voteFill'),voteLabel=document.getElementById('voteLabel');
  const voteScene=document.getElementById('voteScene'),voteRoom=document.getElementById('voteRoom');
  const voteStage=document.getElementById('voteStage'),voteResult=document.getElementById('voteResult'),voteWinner=document.getElementById('voteWinner');
  const votePerson=document.getElementById('votePerson').getContext('2d');
  const voteCrusher=document.getElementById('voteCrusher'),voteSplash=document.getElementById('voteSplash');
  const voteCenter={x:2268,y:1776};
  const reportMark=new Image();
  reportMark.src=media[64];
  let meeting=null;
  function voteZoom(){return Math.min(baseCameraZoom*100/roomSettings.vision,width/(isMobile?460:505),height/(isMobile?(meeting?.seats?.size>10?470:430):510));}
  function beginVote(message){
    const now=performance.now();
    settings.close();closeWardrobe();closeTable();missions.close(false);closeEmergency();
    keys.clear();stopJoy();petTracks.clear();
    const seats=new Map(message.players.map(p=>[p.id,p]));
    const own=seats.get(multiplayer.id);
    if(own)Object.assign(player,{x:own.x,y:own.y,facing:own.facing,distance:0});
    meeting={stage:'discussion',seats,reporter:message.reporter||null,voted:new Set(),start:now,discuss:message.discussMs,vote:message.voteMs,end:now+message.discussMs+message.voteMs};
    caseTab.hidden=playerJob!=='detective'||bodies.has(multiplayer.id);
    voteHud.hidden=false;
  }
  function voteClick(event){
    const m=meeting;
    if(m.stage!=='vote'||m.sent||!m.seats.has(multiplayer.id)||multiplayer.socket?.readyState!==WebSocket.OPEN)return;
    const rect=canvas.getBoundingClientRect(),zoom=voteZoom();
    const x=voteCenter.x+(event.clientX-rect.left-width/2)/zoom,y=voteCenter.y+(event.clientY-rect.top-height/2)/zoom;
    const target=[...m.seats.values()].filter(p=>p.id!==multiplayer.id&&Math.abs(x-p.x)<=spriteWidth/2&&y>=p.y-spriteHeight&&y<=p.y).sort((a,b)=>b.y-a.y)[0];
    if(!target)return;
    event.preventDefault();
    m.sent=true;
    multiplayer.socket.send(JSON.stringify({type:'vote',id:target.id}));
  }
  document.getElementById('skipVote').addEventListener('click',()=>{
    const m=meeting;
    if(!m||m.stage!=='vote'||m.sent||!m.seats.has(multiplayer.id)||multiplayer.socket?.readyState!==WebSocket.OPEN)return;
    m.sent=true;
    multiplayer.socket.send(JSON.stringify({type:'vote',id:'skip'}));
  });
  function drawVotes(now){
    const m=meeting,counts=new Map();
    for(const [i,[from,to]] of m.votes.entries()){
      const progress=Math.min(1,(now-m.start-i*m.interval)/700);
      if(progress<=0)break;
      const a=m.seats.get(from),b=m.seats.get(to);
      if(!a||!b)continue;
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      const offset=Math.min(22,len/4);
      const angle=Math.atan2(dy,dx);
      const x=a.x+dx/len*offset,y=a.y-44+dy/len*offset;
      const endX=x+Math.cos(angle)*(len-2*offset)*progress,endY=y+Math.sin(angle)*(len-2*offset)*progress;
      ctx.save();
      ctx.strokeStyle='#'+(colors[a.color]?.[1]??0xffffff).toString(16).padStart(6,'0');
      ctx.lineWidth=4;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);
      ctx.moveTo(endX-Math.cos(angle-.55)*12,endY-Math.sin(angle-.55)*12);
      ctx.lineTo(endX,endY);ctx.lineTo(endX-Math.cos(angle+.55)*12,endY-Math.sin(angle+.55)*12);
      ctx.stroke();ctx.restore();
      if(progress===1)counts.set(to,(counts.get(to)||0)+1);
    }
    for(const [id,count] of counts){
      const p=m.seats.get(id);
      drawName(String(count),p.x,p.y-40,'#ff2727');
    }
  }
  function beginResult(out){
    meeting.stage='result';meeting.start=performance.now();meeting.out=out;meeting.crushed=false;
    meeting.text=out?out.nickname+(out.mafia?'은(는) 마피아였습니다.':'은(는) 마피아가 아니었습니다.'):'아무도 처형당하지 않았습니다.';
    voteResult.textContent='';
    voteStage.hidden=!out;voteSplash.hidden=true;votePerson.canvas.hidden=false;
    voteScene.style.opacity='0';voteRoom.style.opacity='0';voteScene.hidden=false;
  }
  function updateVote(now){
    const skipVote=document.getElementById('skipVote');
    skipVote.hidden=!(meeting?.stage==='vote'&&meeting.seats.has(multiplayer.id)&&!meeting.sent);
    if(!meeting)return;
    const m=meeting;
    if(m.stage==='discussion'||m.stage==='vote'){
      const left=Math.max(0,m.end-now);
      const voting=m.stage==='vote';
      const end=voting?20+(184-20)*Math.min(1,left/m.vote):230-(230-184)*Math.min(1,(now-m.start)/m.discuss);
      voteFill.style.clipPath='inset(0 '+(100-end/242*100)+'% 0 0)';
      voteFill.classList.toggle('urgent',voting&&left<=5000);
      voteLabel.style.visibility=voting?'visible':'hidden';
      if(voting&&left<=5000&&!m.countdown){
        m.countdown=true;playSound(voteCountdown);
      }
    }
    if(m.stage!=='result')return;
    const t=now-m.start,out=m.out,total=out?7500:5350;
    voteScene.style.opacity=String(Math.min(1,t/330));
    voteRoom.style.opacity=String(Math.max(0,Math.min(1,(t-670)/420,(total-390-t)/460)));
    if(out){
      const down=Math.min(1,Math.max(0,(t-1840)/150));
      const up=Math.min(1,Math.max(0,(t-2520)/460));
      const lift=voteStage.clientHeight*.73*(1-down+up);
      voteCrusher.style.transform='translate(-50%, '+(-lift)+'px)';
      if(t>=1990&&!m.crushed){
        m.crushed=true;
        votePerson.clearRect(0,0,150,145);
        votePerson.canvas.hidden=true;voteSplash.hidden=false;playSound(voteCrush);
      }
      if(!m.crushed){
        votePerson.clearRect(0,0,150,145);
        drawAvatar(votePerson,75,138,0,1,hatParts[out.hatIndex]||null,out.color,defaultShirtFit);
      }
    }
    voteResult.textContent=m.text.slice(0,Math.max(0,Math.floor((t-(out?3100:1150))/75)));
  }
  function drawPortraitName(name,x,y){
    portrait.font='600 11px system-ui,sans-serif';portrait.textAlign='center';portrait.textBaseline='top';portrait.lineWidth=3;portrait.strokeStyle='#000';portrait.fillStyle='#fff';
    portrait.strokeText(name||'',x,y);portrait.fillText(name||'',x,y);
  }
  function drawResult(now){
    const players=resultScreen.players.filter(p=>resultScreen.winner!=='mafia'||p.role==='mafia');
    portrait.clearRect(0,0,900,230);
    const paint=(p,x,y,scale)=>{
      portrait.save();portrait.translate(x,y);portrait.scale(scale,scale);
      if(p.dead){
        if(ghost.complete&&ghost.naturalWidth){portrait.globalAlpha=.55;portrait.drawImage(ghost,0,0,55,70,-spriteWidth/2,-spriteHeight,spriteWidth,spriteHeight);}
      }else drawAvatar(portrait,0,0,0,1,hatParts[p.hatIndex]||null,p.color,p.id===multiplayer.id?shirtFit:defaultShirtFit);
      portrait.restore();drawPortraitName(p.nickname||p.id,x,y+3);
    };
    if(resultScreen.winner==='mafia'){
      const scale=Math.min(1.8,840/(players.length*120));
      players.forEach((p,i)=>paint(p,450+(i-(players.length-1)/2)*118*scale,210,scale));
    }else{
      const own=players.find(p=>p.id===multiplayer.id),crowd=players.filter(p=>p.id!==multiplayer.id);
      for(let i=crowd.length-1;i>=0;i--){
        const rank=Math.floor(i/2)+1,side=i%2?1:-1;
        paint(crowd[i],450+side*(110+(rank-1)*41),210-rank*10,Math.max(.65,1.8-rank*.15));
      }
      if(own)paint(own,450,210,2.2);
    }
  }
  let walkingSound=null;
  function loop(now) {    const dt = Math.min((now - previous) / 1000, 0.04);
    previous = now;
    if(village.active){
      updateVoice();
      village.draw(now);
      requestAnimationFrame(loop);
      return;
    }
    updateDeath(now);
    updateVote(now);
    updateVoice();
    if(!fitPanel.hidden)drawShirtFit();
    if(matchStartFadeAt>=0||resultScreen){
      const result=!!resultScreen,start=result?resultScreen.at:matchStartFadeAt;
      const elapsed=Math.max(0,now-start),showUntil=result?6700:2700,duration=result?7200:3450,fadeAt=result?6700:2800;
      if(elapsed>=300&&elapsed<showUntil){
        if(result)drawResult(now);
        else{
          portrait.clearRect(0,0,900,230);
          const crowd=mafia?pendingMatch.players.filter(p=>allies.includes(p.id)&&p.id!==multiplayer.id):pendingMatch.players.filter(p=>p.id!==multiplayer.id);
          if(mafia){
            const group=[...crowd,{id:multiplayer.id,color:myColor,hatIndex:hatParts.indexOf(currentHat)}];
            const scale=Math.min(1.8,840/(group.length*120));
            group.forEach((p,i)=>{
              const x=450+(i-(group.length-1)/2)*118*scale;
              portrait.save();portrait.translate(x,210);portrait.scale(scale,scale);
              drawAvatar(portrait,0,0,0,1,p.id===multiplayer.id?currentHat:hatParts[p.hatIndex]||null,p.color,p.id===multiplayer.id?shirtFit:defaultShirtFit);
              portrait.restore();
              drawPortraitName(p.nickname||(p.id===multiplayer.id?nicknameInput.value:p.id),x,213);
            });
          }else{
            for(let i=crowd.length-1;i>=0;i--){
              const rank=Math.floor(i/2)+1,side=i%2?1:-1,scale=Math.max(.65,1.8-rank*.15),x=450+side*(110+(rank-1)*41),y=210-rank*10;
              const p=crowd[i];
              portrait.save();portrait.translate(x,y);portrait.scale(scale,scale);
              drawAvatar(portrait,0,0,0,1,hatParts[p.hatIndex]||null,p.color,defaultShirtFit);
              portrait.restore();
              drawPortraitName(p.nickname||p.id,x,y+3);
            }
            portrait.save();portrait.translate(450,210);portrait.scale(2.2,2.2);
            drawAvatar(portrait,0,0,0,1,currentHat,myColor);
            portrait.restore();
            drawPortraitName(nicknameInput.value,450,213);
          }
        }
        roleCard.style.opacity=String(Math.min(1,(elapsed-300)/250,(showUntil-elapsed)/350));
      }else roleCard.style.opacity='0';
      if(!result&&pendingMatch&&elapsed>=2800){
        phase='match';missions.hud.hidden=false;player.x=pendingMatch.spawn.x;player.y=pendingMatch.spawn.y;player.distance=0;
        remotePlayers.clear();syncRemotePlayers(pendingMatch.players||[]);pendingMatch=null;keys.clear();stopJoy();updateReady();updateRoomHud();
      }
      fade.style.opacity=String(elapsed<300?elapsed/300:Math.min(1,Math.max(0,1-(elapsed-fadeAt)/(duration-fadeAt))));
      if(elapsed>=duration){if(result)resultScreen=null;else matchStartFadeAt=-1;fade.style.pointerEvents='none';}
    }

    let dx = 0, dy = 0;
    if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
    if (keys.has('arrowright') || keys.has('d')) dx += 1;
    if (keys.has('arrowup') || keys.has('w')) dy -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dy += 1;
    dx += joyDx;dy += joyDy;

    updateRemotePlayers(dt);
    const dead=bodies.has(multiplayer.id);
    const moving = !inputLocked() && (dx !== 0 || dy !== 0);
    const oldX=player.x,oldY=player.y;
    if (moving) {
      const length = Math.hypot(dx, dy);
      dx /= Math.max(1,length);
      dy /= Math.max(1,length);
      const step=roomSettings.speed*dt, count=Math.max(1,Math.ceil(step/5));
      for(let i=0;i<count;i++){
        const nx=player.x+dx*step/count,ny=player.y+dy*step/count;
        if(!blocked(nx,player.y))player.x=nx;
        if(!blocked(player.x,ny))player.y=ny;
      }
      if (dx < 0) player.facing = 1;
      else if (dx > 0) player.facing = -1;
      player.angle = Math.atan2(dy, dx);
      player.distance += roomSettings.speed * dt;
    }

    // Keep the player inside the map boundaries.
    if(phase==='lobby'){
    player.x = Math.max(wallThickness + footR, Math.min(mapWidth - wallThickness - footR, player.x));
    player.y = Math.max(wallThickness + footR, Math.min(mapHeight - footR, player.y));
    }

    // The area outside the map is gray.
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Camera follows the player: the player stays at the center of the screen.
    ctx.save();
    ctx.translate(width / 2, height / 2);
    const zoom=meeting?.seats?voteZoom():cameraZoom();
    ctx.scale(zoom,zoom);
    const camera=meeting?.seats?voteCenter:{x:player.x,y:player.y-spriteHeight/2};
    ctx.translate(-camera.x,-camera.y);
    // Repeat alternating normal and horizontally mirrored plank tiles.
    ctx.imageSmoothingEnabled = false;
    const view=meeting?.seats?{left:voteCenter.x-450,right:voteCenter.x+450,top:voteCenter.y-420,bottom:voteCenter.y+420}:phase==='match'?matchView():null;
    let sight=null;
    if(testMode){
      ctx.fillStyle=floorPattern||'#b98550';ctx.fillRect(0,0,1012,missionData.testHeight);
      ctx.strokeStyle='#594630';ctx.lineWidth=8;ctx.strokeRect(8,8,996,missionData.testHeight-16);
    }else if(phase==='match')drawMatchBack(view);
    else{
    ctx.fillStyle = floorPattern || '#b98550';
    ctx.fillRect(0, 0, mapWidth, mapHeight);

    // Top wall uses the wall texture. Left and right edges stay dark, bottom wall is drawn later as foreground.
    ctx.imageSmoothingEnabled = false;
    if (wallPattern) {
      ctx.fillStyle = wallPattern;
      ctx.fillRect(0, 0, mapWidth, wallThickness);
    }
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, wallThickness, mapHeight);
    ctx.fillRect(mapWidth-wallThickness, 0, wallThickness, mapHeight);
    ctx.imageSmoothingEnabled = false;
    for (const picture of wallPictures) {
      const pictureImg = assets[picture.image];
      if (pictureImg.complete && pictureImg.naturalWidth) {
        ctx.drawImage(pictureImg, picture.x-picture.width/2, picture.y, picture.width, picture.height);
      }
    }
    drawWindowDecor();
    const rugImg=assets['rug.png'];
    if(rugImg.complete&&rugImg.naturalWidth)ctx.drawImage(rugImg,rug.x-rug.w/2,rug.y-rug.h/2,rug.w,rug.h);
    }
    const walking=moving&&Math.hypot(player.x-oldX,player.y-oldY)>.001;
    for(const group of testMode?[]:doorGroups){
      const state=doorState.get(group[0])||{open:0,near:false,side:1},obj=group[0],y=obj.doorSide==='v'?obj.y-obj.h/2:obj.y;
      const near=phase==='match'&&!meeting?.seats&&!dead&&group.some(item=>Math.hypot(player.x-item.x,player.y-(item.doorSide==='v'?item.y-item.h/2:item.y))<120);
      const peer=phase==='match'&&!meeting?.seats?[...remotePlayers.values()].find(p=>!bodies.has(p.id)&&group.some(item=>Math.hypot(p.targetX-item.x,p.targetY-(item.doorSide==='v'?item.y-item.h/2:item.y))<120)):null;
      if(near&&!state.near){doorSound.currentTime=0;doorSound.play().catch(()=>{});}
      if((near||peer)&&!state.open){
        const x=near?player.x:peer.targetX,pY=near?player.y:peer.targetY;
        state.side=(obj.doorSide==='v'?x<obj.x:pY<y)?1:-1;
      }
      state.near=near;
      state.open=near||peer?1:0;
      for(const item of group)doorState.set(item,state);
    }
    if(phase==='match'&&!testMode&&!meeting?.seats&&!dead)sight=matchSight(camera,zoom);
    const ground=phase==='match'&&!testMode?tileAt(player.x,player.y):'';
    const nextSound=walking&&!dead?(['yard','garden','court'].includes(ground)?grassSound:walkSound):null;
    if(nextSound!==walkingSound){walkingSound?.pause();walkingSound=nextSound;walkingSound?.play().catch(()=>{});}
    const frame = walking ? Math.floor(player.distance / 30) % 4 : 0;
    multiplayer.networkTimer+=dt;
    if(!testMode&&!meeting&&!pendingMatch&&multiplayer.socket&&multiplayer.socket.readyState===WebSocket.OPEN&&multiplayer.networkTimer>=0.05){
      multiplayer.networkTimer=0;
      const hatIndex=hatParts.indexOf(currentHat);
      multiplayer.socket.send(JSON.stringify({type:'state',step:stepId,phase,x:player.x,y:player.y,facing:player.facing,frame,hatIndex,pet}));
    }
    const target=killTarget(), report=reportTarget();
    if(phase==='match'&&!bodies.has(multiplayer.id)&&playerJob==='detective'&&!meeting?.seats){
      const time=performance.now();
      for(const peer of remotePlayers.values())if(!bodies.has(peer.id)){
        let list=tracks.get(peer.id);if(!list){list=[];tracks.set(peer.id,list);}
        const last=list[list.length-1];
        if(!last||Math.hypot(peer.targetX-last.x,peer.targetY-last.y)>18)list.push({x:peer.targetX,y:peer.targetY,at:time});
        while(list.length&&time-list[0].at>6000)list.shift();
      }
    }
    const items=dead||meeting?.seats?[]:[{y:player.y,order:.5,sight:true,local:true,draw:()=>drawLocal(frame)}];
    if(phase==='match'&&!bodies.has(multiplayer.id)&&playerJob==='detective'&&!meeting?.seats){const time=performance.now();for(const [id,list] of tracks)if(id!==multiplayer.id)for(const point of list){const alpha=Math.max(0,1-(time-point.at)/6000);items.push({y:point.y,order:-2,back:true,sight:true,draw:()=>{ctx.save();ctx.globalAlpha=alpha*.75;ctx.fillStyle='#f4e7a3';ctx.beginPath();ctx.ellipse(point.x-5,point.y-2,3,6,-.3,0,Math.PI*2);ctx.ellipse(point.x+5,point.y+3,3,6,.3,0,Math.PI*2);ctx.fill();ctx.restore();}});}}
    if(phase==='match'&&!bodies.has(multiplayer.id)&&playerJob==='detective'&&!meeting?.seats){
      for(const clue of clues){
        const red=clue.kind==='blood',foot=clue.kind==='footprint',img=clueArt[foot?9:red?7:0];
        if(!img.complete||!img.naturalWidth)continue;
        items.push({y:clue.y,order:-2,back:true,sight:true,draw:()=>{
          ctx.save();ctx.imageSmoothingEnabled=false;
          if(foot)ctx.drawImage(img,clue.x-36,clue.y-25,72,51);
          else ctx.drawImage(img,red?10:26,red?14:5,red?50:54,red?30:38,clue.x-36,clue.y-25,72,51);
          ctx.restore();
        }});
      }
    }
    if(!dead&&!meeting?.seats)followPet(items,multiplayer.id,pet,player.x,player.y,player.facing,dt,now);
    if(phase==='match'){
      if(deathSprite.complete&&deathSprite.naturalWidth){
        for(const body of bodies.values()){
          if(body.removed||meeting?.seats)continue;
          if(body.ash){
            items.push({y:body.y,order:-1,sight:true,draw:()=>{
              const frame=Math.floor((now-body.shockAt)/120);
              const img=now-body.shockAt>=1500?ash:skeleton;
              if(now-body.shockAt<1500&&frame%2===0)drawAvatar(ctx,body.x,body.y,body.frame,body.facing,hatParts[body.hatIndex]||null,body.color,defaultShirtFit);
              else if(img.complete&&img.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,body.x-spriteWidth/2,body.y-spriteHeight,spriteWidth,spriteHeight);ctx.restore();}
            }});
            continue;
          }
          const pet=pets[body.pet];
          if(pet)items.push({y:body.y+4,sight:true,draw:()=>drawPet(pet.sit,body.x-52,body.y+4,0)});
          if(body.start===null)body.start=now;
          const frame=Math.min(8,Math.floor((now-body.start)/100));
          items.push({y:body.y,order:-1,sight:true,draw:()=>{
            const w=52*spriteWidth/61,h=65*spriteHeight/71;
            const ring=assets.bodyRing;
            if(body===report&&ring.complete&&ring.naturalWidth){
              ctx.drawImage(ring,frame*56,0,56,69,body.x-w/2-2*spriteWidth/61,body.y-h-8*spriteHeight/71,56*spriteWidth/61,69*spriteHeight/71);
            }
            ctx.drawImage(deathSprite,frame*52,0,52,65,body.x-w/2,body.y-h-6*spriteHeight/71,w,h);
            const shirt=assets.droppedShirt;
            if(shirt.complete&&shirt.naturalWidth){
              const sw=shirt.naturalWidth*spriteWidth/61,sh=shirt.naturalHeight*spriteHeight/71;
              ctx.drawImage(tinted(shirt,body.color),body.x+w/2+3,body.y-sh-6*spriteHeight/71,sw,sh);
            }
          }});
        }
      }
    }
    if(testMode){
      for(const site of missionData.testSites)items.push({y:site.y-10,back:true,draw:()=>{
        drawMatchProp(site.obj);
        ctx.font='bold 15px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.lineWidth=4;ctx.strokeStyle='#302419';ctx.fillStyle='#fff';
        ctx.strokeText(site.name,site.x,site.y+12);ctx.fillText(site.name,site.x,site.y+12);
      }});
    }else if(phase==='match'){
      for(const obj of matchProps)if(!obj.ground&&!obj.mount&&matchVisible(obj.x-obj.w/2,obj.y-obj.h,obj.w,obj.h,view)){
        const line=obj.door?(obj.doorSide==='v'?[obj.x,obj.y-obj.h/2-obj.w/2,obj.x,obj.y-obj.h/2+obj.w/2]:[obj.x-obj.w/2,obj.y,obj.x+obj.w/2,obj.y]):null;
        let lit=false;
        if(sight){
          if(line)lit=wallVisible(line);
          else lit=pointVisible(sight,obj.x,obj.y-1)||rectView(sight,obj.x-obj.w/2,obj.y-obj.h,obj.x+obj.w/2,obj.y)>0;
        }
        items.push({y:obj.group?groupY.get(obj.group):obj.y,order:obj.group?obj.layer||0:0,back:!obj.solid&&(!obj.group||!groupSolid.has(obj.group)),lit,draw:dark=>drawMatchProp(obj,dark)});
      }
      for(const obj of matchProps)if(obj.image==='LobbyWindow'&&obj.mount&&matchVisible(obj.x-obj.w/2,obj.y-obj.h,obj.w,obj.h,view))items.push({y:obj.mount.y+(obj.mount.side==='north'?0:matchTile),order:2.5,window:obj,draw:dark=>drawMatchProp(obj,dark)});
      const first=Math.max(0,Math.floor(view.top/matchTile)-1);
      const last=Math.min(matchGrid.length,Math.floor(view.bottom/matchTile)+1);
      for(let row=first;row<=last;row++){
        for(const wall of wallsByRow.get(row)||[]){
          const {x,y,w,h}=wall.bounds;
          if(matchVisible(x-6,y,w+12,h,view))items.push(wall);
        }
      }
    }else{
    items.push({y:closet.y+closet.height/2,draw:drawCloset},{y:decor.bear.ySort,draw:drawBear});
    for(const obj of furniture)items.push({y:obj.y,back:!obj.solid,draw:()=>{
      const img=assets[obj.image];
      if(img.complete&&img.naturalWidth){if(obj===kennel&&interactionTarget()==='개집'&&assets.kennelRing.naturalWidth){
        ctx.drawImage(assets.kennelRing,obj.x-obj.w/2-3,obj.y-obj.h-3,obj.w+6,obj.h+6);
      }if(obj===paint&&interactionTarget()==='페인트통'&&assets.paintRing.naturalWidth){
        ctx.drawImage(assets.paintRing,obj.x-obj.w/2-1.5,obj.y-obj.h-1.5,obj.w+3,obj.h+3);
      }if(obj===table&&interactionTarget()==='테이블'){const outline=assets['tableOutline.png'];if(outline.complete&&outline.naturalWidth)ctx.drawImage(outline,obj.x-obj.w/2-1,obj.y-obj.h-1,obj.w+2,obj.h+2);}ctx.drawImage(img,obj.x-obj.w/2,obj.y-obj.h,obj.w,obj.h);}
    }});
    }
    if(meeting?.seats){
      for(const seat of meeting.seats.values()){
        const frame=meeting.voted.has(seat.id)?4:0;
        const marked=meeting.stage==='vote'&&meeting.seats.has(multiplayer.id)&&!meeting.sent&&seat.id!==multiplayer.id?'#fff':false;
        items.push({y:seat.y,order:.5,draw:()=>drawPeer({...seat,frame},marked)});
        if(seat.id===meeting.reporter)items.push({y:seat.y-spriteHeight-40,order:1,draw:()=>{
          if(!reportMark.complete||!reportMark.naturalWidth)return;
          ctx.save();ctx.globalAlpha=.55;ctx.drawImage(reportMark,seat.x-17,seat.y-spriteHeight-39,34,37);ctx.restore();
        }});
      }
    }
    for(const peer of remotePlayers.values()){
      if(meeting?.seats||bodies.has(peer.id))continue;
      items.push({y:peer.renderY,order:.5,peer,sight:true,draw:()=>drawPeer(peer,peer===target,!sight)});
      followPet(items,peer.id,peer.pet,peer.renderX,peer.renderY,peer.facing,dt,now);
    }
    drawItems(ctx,items,sight,{width:spriteWidth,height:spriteHeight,tile:matchTile,wallVisible,name(peer){drawName(peer.nickname||peer.id,peer.renderX,peer.renderY-spriteHeight-10,nameColor(peer.id,peer.ready),peer.id,peer.ready);}});
    if(sight){
      ctx.save();ctx.clip(sight.path);
      ctx.translate(player.x,player.y-spriteHeight/2);
      ctx.scale(width/(2*zoom)*1.25,height/(2*zoom)*1.25);
      const shade=ctx.createRadialGradient(0,0,0,0,0,1);
      shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(.35,'rgba(0,0,0,.01)');shade.addColorStop(1,'rgba(0,0,0,.16)');
      ctx.fillStyle=shade;ctx.fillRect(-2,-2,4,4);ctx.restore();
    }
    if(meeting?.stage==='reveal')drawVotes(now);
    if(dead&&deathAt===null&&!meeting?.seats){
      ctx.save();
      drawGhost(player.x,player.y,player.facing,now);
      for(const peer of remotePlayers.values()){
        if(!(now>=bodies.get(peer.id)?.ghostAt))continue;
        drawGhost(peer.renderX,peer.renderY,peer.facing,now);
        drawName(peer.nickname||peer.id,peer.renderX,peer.renderY-spriteHeight-10,nameColor(peer.id,peer.ready),peer.id,peer.ready);
      }
      ctx.restore();
    }
    if(phase==='lobby'){drawBottomWallForeground();drawPickups(now);}
    ctx.restore();
    if(phase==='match'&&!testMode&&!meeting&&missions.arrow.complete&&missions.arrow.naturalWidth){
      const zoom=cameraZoom();
      for(const site of missions.sites){
        const {id,obj}=site;
        if(!missions.tasks.includes(id)||missions.done.has(id)||!missions.available(site))continue;
        const x=width/2+(obj.x-player.x)*zoom;
        const y=height/2+(obj.y-obj.h/2-player.y+spriteHeight/2)*zoom;
        const inside=x>=40&&x<=width-40&&y>=60&&y<=height-40;
        const ax=inside?x:Math.max(38,Math.min(width-38,x));
        const ay=inside?Math.max(26,y-obj.h*zoom/2-30):Math.max(38,Math.min(height-38,y));
        ctx.save();
        ctx.imageSmoothingEnabled=false;
        ctx.translate(ax,ay);
        if(!inside)ctx.rotate(Math.atan2(y-ay,x-ax)-Math.PI/2);
        ctx.drawImage(missions.arrow,-23,-25,46,51);
        ctx.restore();
      }
    }
    if(!meeting){
    const button = buttonBox(); const hand = assets['interect.png'];
    if (hand.complete && hand.naturalWidth) {
      ctx.save(); ctx.filter = interactionTarget() ? 'brightness(1)' : 'brightness(0.38)'; ctx.imageSmoothingEnabled = false;
      ctx.drawImage(hand, 7, 6, 62, 62, button.x, button.y, button.w, button.h); ctx.restore();
    }
    if(phase==='match'&&!dead){
      const y=reportY(button),img=assets.report,key=assets.reportKey;
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.globalAlpha=report?1:0.45;
      if(img.complete&&img.naturalWidth)ctx.drawImage(img,button.x,y+button.h*3/62,button.w,button.h*56/62);
      ctx.globalAlpha=1;
      if(!isMobile&&key.complete&&key.naturalWidth){
        const w=Math.min(20,button.w*.23);
        ctx.drawImage(key,button.x+(button.w-w)/2,y-w*1.4,w,w*1.4);
      }
      ctx.restore();
    }
    if(phase==='match'&&!dead&&(mafia||playerJob==='sheriff')){
      const x=width-button.x-button.w, img=assets['kill.png'], space=assets['space.png'];
      ctx.save();ctx.imageSmoothingEnabled=false;
      const onCooldown=playerJob==='sheriff'&&performance.now()<killAt;
      ctx.globalAlpha=onCooldown||target?1:0.45;
      ctx.filter=onCooldown?'brightness(.38)':'none';
      if(mafia&&img.complete&&img.naturalWidth)ctx.drawImage(img,x,button.y+button.h*3/62,button.w,button.h*56/62);
      if(playerJob==='sheriff'&&roleSheet.complete&&roleSheet.naturalWidth)ctx.drawImage(roleSheet,173,20,62,56,x,button.y+button.h*3/62,button.w,button.h*56/62);
      ctx.filter='none';ctx.globalAlpha=1;
      if(!isMobile&&space.complete&&space.naturalWidth)ctx.drawImage(space,x+button.w*.1,button.y-button.w*.28,button.w*.8,button.w*.272);
      if(performance.now()<killAt){ctx.fillStyle='#fff';ctx.font='bold '+Math.max(15,button.w*.2)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.ceil((killAt-performance.now())/1000),x+button.w/2,button.y+button.h/2);}
      ctx.restore();
    }
    if (!isMobile) {
      const keyIcon = assets['keyE.png'];
      if (keyIcon.complete && keyIcon.naturalWidth) {
        ctx.save(); ctx.imageSmoothingEnabled = false;
        ctx.drawImage(keyIcon, 0, 0, 18, 28, button.x+button.w/2-18, button.y-16, 36, 56);
        ctx.restore();
      }
    }
    if(phase==='match'&&!dead&&(playerJob==='doctor'||playerJob==='detective')){
      const q=skillBox(button),regions={doctor:[13,18,62,56],detective:[93,20,62,56]},r=regions[playerJob],near=!!nearestClue();
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.filter=playerJob==='doctor'||!near?'brightness(.38)':'none';
      if(roleSheet.complete&&roleSheet.naturalWidth)ctx.drawImage(roleSheet,r[0],r[1],r[2],r[3],q.x,q.y+q.h*3/62,q.w,q.h*56/62);
      ctx.filter='none';
      if(!isMobile&&roleSheet.complete&&roleSheet.naturalWidth){const rw=q.w*.22,rh=rw*21/15;ctx.drawImage(roleSheet,257,37,15,21,q.x+(q.w-rw)/2,q.y-rh*.82,rw,rh);}
      ctx.restore();
    }
    if (interactionTarget()) { ctx.fillStyle='#ffffff'; ctx.font='14px sans-serif'; ctx.textAlign='right'; ctx.fillText(interactionTarget(), button.x+button.w, button.y-8); }
    }
    outputCtx.setTransform(1,0,0,1,0,0);
    outputCtx.imageSmoothingEnabled=false;
    outputCtx.clearRect(0,0,canvas.width,canvas.height);
    outputCtx.drawImage(renderCanvas,0,0,canvas.width,canvas.height);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

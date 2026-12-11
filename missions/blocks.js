export const size = {w: 900, h: 600};

export const events = {
  open: ['열렸을 때'],
  down: ['눌렀을 때', 'object'],
  drag: ['드래그할 때', 'object'],
  up: ['놓았을 때', 'object'],
  enter: ['영역에 들어갔을 때', 'object', 'other'],
  leave: ['영역에서 나갔을 때', 'object', 'other'],
  tick: ['매 프레임'],
  physics: ['이동 계산 직후'],
  cancel: ['입력이 취소됐을 때', 'object'],
  animationEnd: ['애니메이션이 끝났을 때', 'object'],
  signal: ['신호를 받았을 때', 'key']
};

export const groups = {
  '흐름': {
    if: ['만약', 'test:expr'],
    repeat: ['반복', 'count:expr'],
    after: ['기다린 뒤 실행', 'seconds:expr'],
    emit: ['신호 보내기', 'key:text']
  },
  '변수': {
    assign: ['값 저장', 'scope:scope', 'key:text', 'value:expr'],
    change: ['숫자 더하기', 'scope:scope', 'key:text', 'value:expr'],
    append: ['목록에 추가', 'scope:scope', 'key:text', 'value:expr'],
    clear: ['값 지우기', 'scope:scope', 'key:text'],
    put: ['목록 항목 바꾸기', 'scope:scope', 'key:text', 'index:expr', 'value:expr'],
    shuffle: ['목록 섞기', 'scope:scope', 'key:text'],
    removeAt: ['목록에서 빼기', 'scope:scope', 'key:text', 'index:expr']
  },
  '물체': {
    set: ['속성 바꾸기', 'object:object', 'prop:prop', 'value:expr'],
    move: ['좌표로 이동', 'object:object', 'x:expr', 'y:expr'],
    follow: ['잡은 지점 따라가기', 'object:object', 'axis:axis'],
    snap: ['물체 위치에 맞추기', 'object:object', 'other:object'],
    velocity: ['속도 설정', 'object:object', 'x:expr', 'y:expr'],
    impulse: ['속도 더하기', 'object:object', 'x:expr', 'y:expr'],
    bounce: ['튕기기', 'object:object', 'axis:axis', 'factor:expr'],
    ink: ['펜으로 선 긋기', 'object:object', 'color:expr', 'width:expr'],
    erase: ['펜 그림 비우기', 'object:object'],
    constrain: ['이동 범위 제한', 'object:object', 'left:expr', 'top:expr', 'right:expr', 'bottom:expr'],
    clone: ['물체 복제해서 생성', 'object:object', 'seconds:expr'],
    destroy: ['생성한 물체 지우기', 'object:object'],
    segment: ['선의 시작점과 끝점 설정', 'object:object', 'x:expr', 'y:expr', 'toX:expr', 'toY:expr'],
    paintLine: ['그림판에 좌표로 선 긋기', 'object:object', 'x:expr', 'y:expr', 'toX:expr', 'toY:expr', 'color:expr', 'width:expr'],
    paintFill: ['그림판에 색 채우기', 'object:object', 'color:expr'],
    tween: ['속성을 시간에 따라 변경', 'object:object', 'prop:metric', 'value:expr', 'seconds:expr', 'ease:ease']
  },
  '애니메이션': {
    play: ['애니메이션 재생', 'object:object', 'clip:clip'],
    stop: ['애니메이션 멈추기', 'object:object'],
    frame: ['애니메이션 프레임 지정', 'object:object', 'clip:clip', 'index:expr']
  },
  '미션': {
    sound: ['소리 재생', 'sound:sound'],
    stage: ['다음 단계 지정', 'stage:stage'],
    close: ['화면 닫기'],
    finish: ['미션 완료']
  }
};

export const values = {
  value: ['직접 입력', 'value:literal'],
  asset: ['이미지 고르기', 'value:asset'],
  var: ['변수 읽기', 'scope:scope', 'key:text'],
  event: ['입력과 시간', 'prop:eventProp'],
  prop: ['물체 속성', 'object:object', 'prop:prop'],
  overlaps: ['물체가 겹치는가', 'object:object', 'other:object'],
  distance: ['두 물체 거리', 'object:object', 'other:object'],
  math: ['계산', 'a:expr', 'op:math', 'b:expr'],
  compare: ['비교', 'a:expr', 'op:compare', 'b:expr'],
  logic: ['논리', 'a:expr', 'op:logic', 'b:expr'],
  not: ['반대', 'value:expr'],
  random: ['무작위 정수', 'a:expr', 'b:expr'],
  length: ['길이', 'value:expr'],
  at: ['목록에서 가져오기', 'value:expr', 'index:expr'],
  capture: ['펜 그림 이미지', 'object:object'],
  coverage: ['그림 채운 비율 (0~1)', 'object:object'],
  hitAt: ['좌표가 물체 안에 있는가', 'object:object', 'x:expr', 'y:expr'],
  pixel: ['이미지의 좌표 색상', 'object:object', 'x:expr', 'y:expr'],
  objectId: ['물체 고르기', 'object:object'],
  join: ['텍스트 이어 붙이기', 'a:expr', 'b:expr'],
  calc: ['값 변환', 'op:calc', 'value:expr']
};

const commands = Object.assign({}, ...Object.values(groups));

export const props = {
  x: 'X', y: 'Y', w: '가로', h: '세로', angle: '각도 (°)', opacity: '불투명도 (0~1)',
  image: '이미지', text: '문구', color: '색상', visible: '표시', hit: '입력 영역',
  clip: '가릴 영역', layer: '레이어', vx: 'X 속도', vy: 'Y 속도', ax: 'X 가속도', ay: 'Y 가속도',
  pivotX: '가로 기준점 (0~1)', pivotY: '세로 기준점 (0~1)',
  tint: '이미지 착색', flipX: '좌우 반전', flipY: '상하 반전', hitAlpha: '투명 픽셀 제외',
  toX: '끝점 X', toY: '끝점 Y', bend: '선 휘는 정도', width: '선 굵기',
  oldX: '이동 직전 X', oldY: '이동 직전 Y', sx: '자를 영역 왼쪽', sy: '자를 영역 위', sw: '자를 영역 너비', sh: '자를 영역 높이'
};

export const input = {
  x: '포인터 X', y: '포인터 Y', dx: '포인터 X 이동량', dy: '포인터 Y 이동량',
  vx: '포인터 X 속도', vy: '포인터 Y 속도', startX: '처음 누른 X', startY: '처음 누른 Y',
  dt: '프레임 시간 (초)', time: '화면이 열린 시간 (초)', target: '누른 물체',
  speed: '포인터 속력', travel: '이번 입력 이동 거리', held: '입력을 누르는 중',
  drop: '포인터 아래 놓을 물체', motion: '애니메이션이 끝난 물체', clip: '끝난 애니메이션 이름'
};

export const sounds = {
  click: '/Click.mp3', ding: '/Ding.mp3', wrong: '/Wrong.mp3',
  water: '/small-water-drop.mp3', wire: '/wire-connect.mp3', trash: '/Trash.mp3',
  pencil: '/Pencil.mp3', flip: '/PageFlip.mp3', drop: '/Drip.mp3'
};

export const stockImages = {
  '미션 배선판': '/mission-wiring.png', '미션 분수·동전': '/mission-fountain-effects.png',
  '미션 물걸레': '/mission-mop-kit.png', '미션 그림 보드': '/mission-board.png',
  '미션 캔버스': '/mission-canvas.png', '미션 그림': '/mission-paintings.png'
};

export const metrics = Object.keys(props).filter(key=>!['image','text','color','clip','tint','visible','hit','flipX','flipY','hitAlpha','oldX','oldY'].includes(key));
const pointerEvents = ['down','drag','up','cancel'];
const pixels = new WeakMap(), tints = new WeakMap();

const num = value => Number(value) || 0;
const bound = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createBlocks(scene, ui) {
  const {state, assets, draw} = ui;
  const local = new Map(), pictures = new Map(), timers = new Set(), inks = new Map();
  const items = new Map(scene.objects.map(obj => [obj.id, {...obj}]));
  const clips = new Map(), tweens = new Map();
  const event = {x:0,y:0,dx:0,dy:0,vx:0,vy:0,startX:0,startY:0,time:0,dt:0,target:'',
    speed:0,travel:0,held:false,drop:'',motion:'',clip:'',clone:''};
  let serial=0;
  let drag = null, stopped = false, budget = 0;
  const pairs = scene.events.filter(block => block.type === 'enter' || block.type === 'leave');
  const touching = new Map(pairs.map(block => [block, false]));
  const item = key => items.get(key==='@'?event.target:key==='@drop'?event.drop:key==='@clone'?event.clone:key==='@motion'?event.motion:key);
  const loops = scene.events.some(block=>block.type==='physics');
  const vars = scope => scope === 'saved' ? state.vars : local;

  function corner(p, x, y) {
    const angle = num(p.angle) * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
    return {x:p.x+x*c-y*s,y:p.y+x*s+y*c};
  }

  function rect(p) {
    const x = -p.w*(p.pivotX ?? .5), y = -p.h*(p.pivotY ?? .5);
    return [corner(p,x,y),corner(p,x+p.w,y),corner(p,x+p.w,y+p.h),corner(p,x,y+p.h)];
  }

  function overlap(a,b) {
    if(!a||!b) return false;
    const ar=rect(a), br=rect(b);
    return [ar,br].every(r=>[0,1].every(i=>{
      const dx=r[i+1].x-r[i].x,dy=r[i+1].y-r[i].y;
      const project=points=>points.map(p=>p.x*dy-p.y*dx);
      const A=project(ar),B=project(br);
      return Math.min(...A)<=Math.max(...B)&&Math.min(...B)<=Math.max(...A);
    }));
  }

  function play(p, name, index) {
    if(!p)return;
    const clip=p.clips?.find(c=>c.id===name||c.name===name);
    if(!clip?.frames.length)return;
    clips.set(p.id,{clip,at:0,index:index===undefined?0:bound(Math.floor(index),0,clip.frames.length-1),paused:index!==undefined});
  }

  function frame(p) {
    const run=clips.get(p.id);
    return run?.clip.frames[run.index]||p;
  }

  function source(p) {
    const f=frame(p),key=f.image;
    if(!assets[key]&&typeof key==='string'&&key.startsWith('data:image/png;base64,')&&!pictures.has(key)){
      const img=new Image();img.src=key;pictures.set(key,img);
    }
    const img=assets[key]||pictures.get(key);
    if(!img?.naturalWidth)return null;
    return {img,x:num(f.sx),y:num(f.sy),w:f.sw||img.naturalWidth,h:f.sh||img.naturalHeight};
  }

  function localPoint(p,x,y) {
    const q=corner({x:0,y:0,angle:-num(p.angle)},x-p.x,y-p.y);
    return {x:q.x*(p.flipX?-1:1)/p.w+(p.pivotX??.5),y:q.y*(p.flipY?-1:1)/p.h+(p.pivotY??.5)};
  }

  function inside(p,x,y) {
    if(!p)return false;
    const pos=localPoint(p,x,y);
    return pos.x>=0&&pos.x<1&&pos.y>=0&&pos.y<1;
  }

  function pixel(p,x,y) {
    if(!p||!inside(p,x,y))return '';
    const src=source(p);
    if(!src)return '';
    const {img}=src;
    if(!pixels.has(img)){
      const sheet=document.createElement('canvas');sheet.width=img.naturalWidth;sheet.height=img.naturalHeight;
      const c=sheet.getContext('2d',{willReadFrequently:true});
      c.drawImage(img,0,0);pixels.set(img,c.getImageData(0,0,sheet.width,sheet.height).data);
    }
    const {x:u,y:v}=localPoint(p,x,y),sx=Math.floor(src.x+u*src.w),sy=Math.floor(src.y+v*src.h);
    if(sx<0||sy<0||sx>=img.naturalWidth||sy>=img.naturalHeight)return '';
    const bytes=pixels.get(img),i=(sy*img.naturalWidth+sx)*4;
    return bytes[i+3]<16?'':'#'+Array.from(bytes.subarray(i,i+3),b=>b.toString(16).padStart(2,'0')).join('');
  }

  function sprite(c,p,x,y) {
    const src=source(p);
    if(!src)return;
    const {img,w,h}=src;
    if(!p.tint){c.drawImage(img,src.x,src.y,w,h,x,y,p.w,p.h);return;}
    if(!tints.has(img))tints.set(img,new Map());
    const cache=tints.get(img),key=[src.x,src.y,w,h,p.tint].join(':');
    if(!cache.has(key)){
      const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
      const z=sheet.getContext('2d');z.drawImage(img,src.x,src.y,w,h,0,0,w,h);
      z.globalCompositeOperation='source-in';z.fillStyle=p.tint;z.fillRect(0,0,w,h);
      if(cache.size>=32)cache.delete(cache.keys().next().value);
      cache.set(key,sheet);
    }
    c.drawImage(cache.get(key),x,y,p.w,p.h);
  }

  for(const p of items.values())if(p.animation)play(p,p.animation);

  function ink(p) {
    if(!p||p.kind!=='ink') return null;
    if(!inks.has(p.id)){
      const surface=document.createElement('canvas');
      surface.width=bound(Math.ceil(p.w),1,size.w);
      surface.height=bound(Math.ceil(p.h),1,size.h);
      inks.set(p.id,{surface,ctx:surface.getContext('2d',{willReadFrequently:true})});
    }
    return inks.get(p.id);
  }

  function stroke(p,art,x,y,toX,toY,color,width) {
    const a=localPoint(p,x,y),b=localPoint(p,toX,toY),c=art.ctx;
    const w=art.surface.width,h=art.surface.height;
    c.strokeStyle=c.fillStyle=color;c.lineWidth=bound(width,1,100);c.lineCap='round';
    c.beginPath();
    if(x===toX&&y===toY){c.arc(a.x*w,a.y*h,c.lineWidth/2,0,Math.PI*2);c.fill();}
    else{c.moveTo(a.x*w,a.y*h);c.lineTo(b.x*w,b.y*h);c.stroke();}
  }

  function read(v, depth=0) {
    if(!v||depth>20) return 0;
    const next = expr => read(expr,depth+1);
    switch(v.type){
      case 'asset':
      case 'value': return v.value;
      case 'var': return vars(v.scope).get(v.key) ?? 0;
      case 'event': return event[v.prop];
      case 'prop': return item(v.object)?.[v.prop] ?? 0;
      case 'overlaps': return overlap(item(v.object),item(v.other));
      case 'hitAt': return inside(item(v.object),num(next(v.x)),num(next(v.y)));
      case 'pixel': return pixel(item(v.object),num(next(v.x)),num(next(v.y)));
      case 'objectId': return item(v.object)?.id??'';
      case 'join': return String(next(v.a)??'')+String(next(v.b)??'');
      case 'calc': {
        const n=num(next(v.value)),r=n*Math.PI/180;
        return ({'절댓값':()=>Math.abs(n),'반올림':()=>Math.round(n),'내림':()=>Math.floor(n),'제곱근':()=>Math.sqrt(Math.max(n,0)),
          '사인':()=>Math.sin(r),'코사인':()=>Math.cos(r),'부호':()=>Math.sign(n)})[v.op]?.()??n;
      }
      case 'distance': {
        const a=item(v.object),b=item(v.other);
        return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
      }
      case 'math': {
        const a=num(next(v.a)),b=num(next(v.b));
        return ({'+':()=>a+b,'−':()=>a-b,'×':()=>a*b,'÷':()=>b?a/b:0,'%':()=>b?a%b:0,
          '최솟값':()=>Math.min(a,b),'최댓값':()=>Math.max(a,b),'각도':()=>Math.atan2(b,a)*180/Math.PI,'거리':()=>Math.hypot(a,b)})[v.op]?.() ?? 0;
      }
      case 'compare': {
        const a=next(v.a),b=next(v.b);
        return ({'=':()=>a===b,'≠':()=>a!==b,'>':()=>a>b,'≥':()=>a>=b,'<':()=>a<b,'≤':()=>a<=b})[v.op]?.() ?? false;
      }
      case 'logic': return v.op==='그리고'?!!next(v.a)&&!!next(v.b):!!next(v.a)||!!next(v.b);
      case 'not': return !next(v.value);
      case 'random': {
        const a=Math.ceil(num(next(v.a))),b=Math.floor(num(next(v.b)));
        return a+Math.floor(Math.random()*Math.max(1,b-a+1));
      }
      case 'length': return next(v.value)?.length ?? 0;
      case 'at': return next(v.value)?.[Math.floor(num(next(v.index)))] ?? 0;
      case 'capture': {
        const p=item(v.object),art=ink(p);
        if(!art)return '';
        if(!p.color)return art.surface.toDataURL();
        const photo=document.createElement('canvas');photo.width=art.surface.width;photo.height=art.surface.height;
        const c=photo.getContext('2d');c.fillStyle=p.color;c.fillRect(0,0,photo.width,photo.height);c.drawImage(art.surface,0,0);
        return photo.toDataURL();
      }
      case 'coverage': {
        const art=ink(item(v.object));
        if(!art) return 0;
        const {width,height}=art.surface,pixels=art.ctx.getImageData(0,0,width,height).data;
        let filled=0;
        for(let i=3;i<pixels.length;i+=4) if(pixels[i]) filled++;
        return filled/(width*height);
      }
    }
    return 0;
  }

  function execute(blocks, depth=0) {
    if(depth>20||!blocks) return;
    for(const b of blocks){
      if(stopped||++budget>1600) return;
      if(!Object.hasOwn(commands,b.type)) continue;
      const p=item(b.object),other=item(b.other),n=v=>num(read(v));
      switch(b.type){
        case 'if': execute(read(b.test)?b.do:b.else,depth+1);break;
        case 'repeat':
          for(let i=0,length=bound(Math.floor(n(b.count)),0,200);i<length&&!stopped&&budget<1600;i++) execute(b.do,depth+1);
          break;
        case 'after': {
          if(timers.size>=80) break;
          const current={...event};
          const timer=setTimeout(()=>{
            timers.delete(timer);const prev={...event};
            Object.assign(event,current);budget=0;execute(b.do);Object.assign(event,prev);
          },bound(n(b.seconds)*1000,0,300000));
          timers.add(timer);
          break;
        }
        case 'emit': dispatch('signal',b.key,depth+1);break;
        case 'assign': vars(b.scope).set(b.key,read(b.value));break;
        case 'change': vars(b.scope).set(b.key,num(vars(b.scope).get(b.key))+n(b.value));break;
        case 'append': {
          const list=vars(b.scope).get(b.key);
          vars(b.scope).set(b.key,[...(Array.isArray(list)?list:[]),read(b.value)]);
          break;
        }
        case 'clear': vars(b.scope).delete(b.key);break;
        case 'put':
        case 'shuffle':
        case 'removeAt': {
          const stored=vars(b.scope).get(b.key);
          if(!Array.isArray(stored))break;
          const list=[...stored],i=Math.floor(n(b.index));
          if(b.type==='shuffle'){
            for(let j=list.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[list[j],list[k]]=[list[k],list[j]];}
          }else if(i>=0&&i<list.length){
            if(b.type==='put')list[i]=read(b.value);else list.splice(i,1);
          }
          vars(b.scope).set(b.key,list);
          break;
        }
        case 'set':
          if(p&&Object.hasOwn(props,b.prop)){
            const value=read(b.value);
            if(['image','text','color','clip','tint'].includes(b.prop)) p[b.prop]=String(value??'');
            else if(['visible','hit','flipX','flipY','hitAlpha'].includes(b.prop)) p[b.prop]=!!value;
            else p[b.prop]=['w','h'].includes(b.prop)?bound(num(value),1,4000):num(value);
            if(b.prop==='image'){clips.delete(p.id);delete p.sw;delete p.sh;delete p.sx;delete p.sy;}
            tweens.get(p.id)?.delete(b.prop);
          }
          break;
        case 'move': if(p){p.x=n(b.x);p.y=n(b.y);}break;
        case 'follow':
          if(p&&drag){
            const offset=corner({x:0,y:0,angle:p.angle},drag.u*p.w,drag.v*p.h);
            if(b.axis!=='y')p.x=event.x-offset.x;
            if(b.axis!=='x')p.y=event.y-offset.y;
          }
          break;
        case 'snap': if(p&&other){p.x=other.x;p.y=other.y;p.vx=0;p.vy=0;}break;
        case 'velocity': if(p){p.vx=n(b.x);p.vy=n(b.y);}break;
        case 'impulse': if(p){p.vx=num(p.vx)+n(b.x);p.vy=num(p.vy)+n(b.y);}break;
        case 'bounce':
          if(p){
            if(b.axis!=='y')p.vx=-num(p.vx)*n(b.factor);
            if(b.axis!=='x')p.vy=-num(p.vy)*n(b.factor);
          }
          break;
        case 'constrain':
          if(p){p.x=bound(p.x,n(b.left),n(b.right));p.y=bound(p.y,n(b.top),n(b.bottom));}
          break;
        case 'clone':
          if(p&&items.size<scene.objects.length+200){
            const key='$'+(++serial),seconds=n(b.seconds);
            items.set(key,{...p,id:key,spawned:true,until:seconds>0?event.time+seconds:Infinity});
            event.clone=key;
            const run=clips.get(p.id);
            if(run)clips.set(key,{...run});
          }
          break;
        case 'destroy':
          if(p?.spawned){items.delete(p.id);clips.delete(p.id);tweens.delete(p.id);inks.delete(p.id);}
          break;
        case 'segment':
          if(p?.kind==='line')Object.assign(p,{x:n(b.x),y:n(b.y),toX:n(b.toX),toY:n(b.toY)});
          break;
        case 'ink':
        case 'paintLine': {
          const art=ink(p);
          if(!art||b.type==='ink'&&!drag)break;
          const coords=b.type==='ink'?[event.x-event.dx,event.y-event.dy,event.x,event.y]:[n(b.x),n(b.y),n(b.toX),n(b.toY)];
          stroke(p,art,...coords,String(read(b.color)),n(b.width));
          break;
        }
        case 'paintFill': {
          const art=ink(p);
          if(art){
            art.ctx.fillStyle=String(read(b.color));art.ctx.fillRect(0,0,art.surface.width,art.surface.height);
          }
          break;
        }
        case 'tween':
          if(p&&metrics.includes(b.prop)){
            if(!tweens.has(p.id))tweens.set(p.id,new Map());
            tweens.get(p.id).set(b.prop,{from:num(p[b.prop]),to:n(b.value),age:0,seconds:Math.max(.001,n(b.seconds)),ease:b.ease});
          }
          break;
        case 'play': play(p,b.clip);break;
        case 'stop': if(clips.has(p?.id))clips.get(p.id).paused=true;break;
        case 'frame': play(p,b.clip,n(b.index));break;
        case 'erase': {
          const art=ink(p);
          art?.ctx.clearRect(0,0,art.surface.width,art.surface.height);
          break;
        }
        case 'sound': if(Object.hasOwn(sounds,b.sound)) ui.sound(b.sound);break;
        case 'stage': if(ui.stage(b.stage)) state.stage=b.stage;break;
        case 'close': stopped=true;ui.close();break;
        case 'finish': stopped=true;ui.finish();break;
      }
    }
  }

  function dispatch(type,key,depth=0) {
    if(depth>20) return;
    for(const block of scene.events){
      if(block.type!==type) continue;
      if(type==='signal'&&block.key!==key || (pointerEvents.includes(type)||type==='animationEnd')&&block.object&&block.object!==key) continue;
      execute(block.do,depth);
    }
  }

  function sorted(){return [...items.values()].sort((a,b)=>(a.layer||0)-(b.layer||0));}

  function paint(c) {
    c.save();c.beginPath();c.rect(0,0,size.w,size.h);c.clip();
    c.fillStyle=scene.background||'#18222e';c.fillRect(0,0,size.w,size.h);
    c.imageSmoothingEnabled=false;
    for(const p of sorted()){
      if(p.visible===false||p.kind==='zone')continue;
      const x=-p.w*(p.pivotX??.5),y=-p.h*(p.pivotY??.5);
      c.save();
      const mask=item(p.clip);
      if(mask){
        const points=rect(mask);c.beginPath();c.moveTo(points[0].x,points[0].y);
        for(const point of points.slice(1))c.lineTo(point.x,point.y);
        c.closePath();c.clip();
      }
      c.globalAlpha=bound(p.opacity??1,0,1);
      if(p.kind==='line'){
        const toX=p.toX??p.x,toY=p.toY??p.y;
        c.beginPath();c.moveTo(p.x,p.y);
        c.bezierCurveTo(p.x+(toX-p.x)*.36,p.y+num(p.bend),p.x+(toX-p.x)*.64,toY+num(p.bend),toX,toY);
        c.strokeStyle=p.color||'#fff';c.lineWidth=Math.max(1,num(p.width));c.lineCap='round';c.stroke();c.restore();continue;
      }
      c.translate(p.x,p.y);c.rotate(num(p.angle)*Math.PI/180);c.scale(p.flipX?-1:1,p.flipY?-1:1);
      if(p.kind==='text'){
        c.fillStyle=p.color||'#fff';c.font=`600 ${Math.max(1,p.h*.65)}px system-ui`;
        c.textBaseline='middle';c.fillText(p.text||'',x,y+p.h/2,p.w);
      }else if(p.kind==='rect'||p.kind==='ink'&&p.color){
        c.fillStyle=p.color||'#507087';c.fillRect(x,y,p.w,p.h);
      }
      if(p.kind==='ink'&&inks.has(p.id))c.drawImage(inks.get(p.id).surface,x,y,p.w,p.h);
      else if(p.kind==='sprite')sprite(c,p,x,y);
      c.restore();
    }
    c.restore();
  }

  function hit(x,y,exclude) {
    return sorted().reverse().find(p=>
      p.id!==exclude&&p.hit!==false&&p.visible!==false&&p.kind!=='zone'&&p.kind!=='line'&&
      inside(p,x,y)&&(!p.clip||inside(item(p.clip),x,y))&&(!p.hitAlpha||!!pixel(p,x,y)));
  }

  function pointer(type,e){
    if(stopped||drag&&e.pointerId!==drag.id||type!=='down'&&!drag)return;
    const p=ui.point(e),now=performance.now();
    const dx=type==='down'?0:p.x-event.x,dy=type==='down'?0:p.y-event.y;
    const dt=Math.max(.008,(now-(drag?.time??now))/1000);
    let vx=dx/dt,vy=dy/dt;
    if(type==='up'&&!dx&&!dy){
      const decay=bound(1-(now-drag.time)/140,0,1);vx=drag.vx*decay;vy=drag.vy*decay;
    }
    Object.assign(event,{...p,dx,dy,vx,vy,speed:Math.hypot(vx,vy),held:type!=='up'&&type!=='cancel'});
    budget=0;
    if(type==='down'){
      if(drag||p.x<0||p.y<0||p.x>size.w||p.y>size.h)return;
      const obj=hit(p.x,p.y),q=obj?corner({x:0,y:0,angle:-num(obj.angle)},p.x-obj.x,p.y-obj.y):{x:0,y:0};
      drag={id:e.pointerId,time:now,u:obj?q.x/obj.w:0,v:obj?q.y/obj.h:0,vx:0,vy:0};
      Object.assign(event,{startX:p.x,startY:p.y,target:obj?.id||'',drop:'',travel:0});
      ui.capture(e);
    }
    if(dx||dy)Object.assign(drag,{time:now,vx,vy});
    event.travel+=Math.hypot(dx,dy);
    event.drop=hit(p.x,p.y,event.target)?.id||'';
    dispatch(type,event.target);
    if(type==='up'||type==='cancel'){drag=null;event.held=false;}
  }

  return {
    start(){budget=0;dispatch('open');}, paint,
    get running(){return !stopped;},
    draw(){paint(draw());},
    tick(dt){
      if(stopped)return;
      budget=0;event.dt=dt;event.time+=dt;
      for(const p of items.values()){
        if(p.spawned&&event.time>=p.until){
          items.delete(p.id);clips.delete(p.id);tweens.delete(p.id);inks.delete(p.id);continue;
        }
        const run=clips.get(p.id);
        if(run&&!run.paused){
          const {clip}=run,last=clip.frames.length-1;
          run.at+=dt;
          const i=Math.floor(run.at*bound(num(clip.fps)||8,1,60));
          if(clip.mode==='once'&&i>last){
            run.index=last;run.paused=true;event.motion=p.id;event.clip=clip.name;
            dispatch('animationEnd',p.id);
          }else if(clip.mode==='pingpong'&&last){
            const phase=i%(last*2);run.index=phase>last?last*2-phase:phase;
          }else run.index=i%(last+1);
        }
        const track=tweens.get(p.id);
        if(track)for(const [key,t] of track){
          t.age+=dt;
          const f=bound(t.age/t.seconds,0,1),mix=t.ease==='smooth'?f*f*(3-2*f):t.ease==='out'?1-(1-f)**2:f;
          p[key]=t.from+(t.to-t.from)*mix;
          if(f===1)track.delete(key);
        }
      }
      const steps=loops?Math.max(1,Math.ceil(dt*240)):1,step=dt/steps;
      for(let i=0;i<steps&&!stopped;i++){
        for(const p of items.values()){
          p.oldX=p.x;p.oldY=p.y;
          p.vx=num(p.vx)+num(p.ax)*step;p.vy=num(p.vy)+num(p.ay)*step;
          p.x+=p.vx*step;p.y+=p.vy*step;
        }
        if(loops){event.dt=step;dispatch('physics');}
        for(const block of pairs){
          const now=overlap(item(block.object),item(block.other)),prev=touching.get(block);
          if(now===prev)continue;
          touching.set(block,now);
          if(now===(block.type==='enter'))execute(block.do);
        }
      }
      event.dt=dt;
      dispatch('tick');
    },
    down(e){pointer('down',e);},
    move(e){pointer('drag',e);},
    up(e){pointer('up',e);},
    cancel(e){pointer('cancel',e);},
    close(){stopped=true;for(const id of timers)clearTimeout(id);timers.clear();},
    inspect(){return {임시:Object.fromEntries(local),저장:Object.fromEntries(state.vars)};}
  };
}

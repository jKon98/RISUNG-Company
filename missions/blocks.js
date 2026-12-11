export const size = {w: 900, h: 600};

export const events = {
  open: ['열렸을 때'],
  down: ['눌렀을 때', 'object'],
  drag: ['드래그할 때', 'object'],
  up: ['놓았을 때', 'object'],
  enter: ['영역에 들어갔을 때', 'object', 'other'],
  leave: ['영역에서 나갔을 때', 'object', 'other'],
  tick: ['매 프레임'],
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
    clear: ['값 지우기', 'scope:scope', 'key:text']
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
    erase: ['펜 그림 비우기', 'object:object']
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
  coverage: ['그림 채운 비율 (0~1)', 'object:object']
};

const commands = Object.assign({}, ...Object.values(groups));

export const props = {
  x: 'X', y: 'Y', w: '가로', h: '세로', angle: '각도 (°)', opacity: '불투명도 (0~1)',
  image: '이미지', text: '문구', color: '색상', visible: '표시', hit: '입력 영역',
  clip: '가릴 영역', layer: '레이어', vx: 'X 속도', vy: 'Y 속도', ax: 'X 가속도', ay: 'Y 가속도',
  pivotX: '가로 기준점 (0~1)', pivotY: '세로 기준점 (0~1)'
};

export const input = {
  x: '포인터 X', y: '포인터 Y', dx: '포인터 X 이동량', dy: '포인터 Y 이동량',
  vx: '포인터 X 속도', vy: '포인터 Y 속도', startX: '처음 누른 X', startY: '처음 누른 Y',
  dt: '프레임 시간 (초)', time: '화면이 열린 시간 (초)', target: '누른 물체'
};

export const sounds = {
  click: '/Click.mp3', ding: '/Ding.mp3', wrong: '/Wrong.mp3',
  water: '/small-water-drop.mp3', wire: '/wire-connect.mp3'
};

const num = value => Number(value) || 0;
const bound = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createBlocks(scene, ui) {
  const {state, assets, draw} = ui;
  const local = new Map(), pictures = new Map(), timers = new Set(), inks = new Map();
  const items = new Map(scene.objects.map(obj => [obj.id, {...obj}]));
  const event = {x:0,y:0,dx:0,dy:0,vx:0,vy:0,startX:0,startY:0,time:0,dt:0,target:''};
  let drag = null, stopped = false, budget = 0;
  const pairs = scene.events.filter(block => block.type === 'enter' || block.type === 'leave');
  const touching = new Map(pairs.map(block => [block, false]));
  const item = key => items.get(key === '@' ? event.target : key);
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
      case 'distance': {
        const a=item(v.object),b=item(v.other);
        return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
      }
      case 'math': {
        const a=num(next(v.a)),b=num(next(v.b));
        return ({'+':()=>a+b,'−':()=>a-b,'×':()=>a*b,'÷':()=>b?a/b:0,'%':()=>b?a%b:0,
          '최솟값':()=>Math.min(a,b),'최댓값':()=>Math.max(a,b),'각도':()=>Math.atan2(b,a)*180/Math.PI})[v.op]?.() ?? 0;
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
      case 'capture': return ink(item(v.object))?.surface.toDataURL() ?? '';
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
        case 'set':
          if(p&&Object.hasOwn(props,b.prop)){
            const value=read(b.value);
            if(['image','text','color','clip'].includes(b.prop)) p[b.prop]=String(value??'');
            else if(b.prop==='visible'||b.prop==='hit') p[b.prop]=!!value;
            else p[b.prop]=['w','h'].includes(b.prop)?bound(num(value),1,4000):num(value);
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
        case 'ink': {
          const art=ink(p);
          if(!art||!drag) break;
          const toInk=(x,y)=>{
            const q=corner({x:0,y:0,angle:-num(p.angle)},x-p.x,y-p.y);
            return [(q.x/p.w+(p.pivotX??.5))*art.surface.width,(q.y/p.h+(p.pivotY??.5))*art.surface.height];
          };
          const a=toInk(event.x-event.dx,event.y-event.dy),z=toInk(event.x,event.y);
          const c=art.ctx;
          c.strokeStyle=c.fillStyle=String(read(b.color));c.lineWidth=bound(n(b.width),1,100);c.lineCap='round';
          c.beginPath();c.moveTo(...a);c.lineTo(...z);c.stroke();
          if(!event.dx&&!event.dy){c.beginPath();c.arc(...z,c.lineWidth/2,0,Math.PI*2);c.fill();}
          break;
        }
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
      if(type==='signal'&&block.key!==key || ['down','drag','up'].includes(type)&&block.object&&block.object!==key) continue;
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
      c.translate(p.x,p.y);c.rotate(num(p.angle)*Math.PI/180);c.globalAlpha=bound(p.opacity??1,0,1);
      if(p.kind==='text'){
        c.fillStyle=p.color||'#fff';c.font=`600 ${Math.max(1,p.h*.65)}px system-ui`;
        c.textBaseline='middle';c.fillText(p.text||'',x,y+p.h/2,p.w);
      }else if(p.kind==='rect'||p.kind==='ink'&&p.color){
        c.fillStyle=p.color||'#507087';c.fillRect(x,y,p.w,p.h);
      }
      let img=assets[p.image];
      if(!img&&typeof p.image==='string'&&p.image.startsWith('data:image/png;base64,')){
        if(!pictures.has(p.image)){const image=new Image();image.src=p.image;pictures.set(p.image,image);}
        img=pictures.get(p.image);
      }
      if(p.kind==='ink')c.drawImage(ink(p).surface,x,y,p.w,p.h);
      else if(p.kind==='sprite'&&img?.naturalWidth){
        if(p.sw)c.drawImage(img,p.sx||0,p.sy||0,p.sw,p.sh,x,y,p.w,p.h);
        else c.drawImage(img,x,y,p.w,p.h);
      }
      c.restore();
    }
    c.restore();
  }

  function hit(x,y) {
    return sorted().reverse().find(p=>{
      if(p.hit===false||p.visible===false||p.kind==='zone')return false;
      const q=corner({x:0,y:0,angle:-num(p.angle)},x-p.x,y-p.y);
      const u=q.x/p.w+(p.pivotX??.5),v=q.y/p.h+(p.pivotY??.5);
      return u>=0&&u<=1&&v>=0&&v<=1;
    });
  }

  function pointer(type,e){
    if(stopped||drag&&e.pointerId!==drag.id||type!=='down'&&!drag)return;
    const p=ui.point(e),now=performance.now();
    const dx=type==='down'?0:p.x-event.x,dy=type==='down'?0:p.y-event.y;
    const dt=Math.max(.008,(now-(drag?.time??now))/1000);
    Object.assign(event,{...p,dx,dy,vx:dx/dt,vy:dy/dt});
    budget=0;
    if(type==='down'){
      if(drag||p.x<0||p.y<0||p.x>size.w||p.y>size.h)return;
      const obj=hit(p.x,p.y),q=obj?corner({x:0,y:0,angle:-num(obj.angle)},p.x-obj.x,p.y-obj.y):{x:0,y:0};
      drag={id:e.pointerId,time:now,u:obj?q.x/obj.w:0,v:obj?q.y/obj.h:0};
      Object.assign(event,{startX:p.x,startY:p.y,target:obj?.id||''});
      ui.capture(e);
    }
    drag.time=now;dispatch(type,event.target);
    if(type==='up')drag=null;
  }

  return {
    start(){budget=0;dispatch('open');}, paint,
    get running(){return !stopped;},
    draw(){paint(draw());},
    tick(dt){
      if(stopped)return;
      budget=0;event.dt=dt;event.time+=dt;
      for(const p of items.values()){
        p.vx=num(p.vx)+num(p.ax)*dt;p.vy=num(p.vy)+num(p.ay)*dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;
      }
      for(const block of pairs){
        const now=overlap(item(block.object),item(block.other)),prev=touching.get(block);
        if(now===prev)continue;
        touching.set(block,now);
        if(now===(block.type==='enter'))execute(block.do);
      }
      dispatch('tick');
    },
    down(e){pointer('down',e);},
    move(e){pointer('drag',e);},
    up(e){pointer('up',e);},
    cancel(){drag=null;},
    close(){stopped=true;for(const id of timers)clearTimeout(id);timers.clear();},
    inspect(){return {임시:Object.fromEntries(local),저장:Object.fromEntries(state.vars)};}
  };
}

import {size,events,groups,values,props,input,sounds,createBlocks} from './missions/blocks.js';

const el = (tag, text='', css='') => {
  const node=document.createElement(tag);node.className=css;node.textContent=text;return node;
};
const btn = (text, run) => {
  const node=el('button',text);node.type='button';node.onclick=run;return node;
};
const literal = value => ({type:'value',value});
const stage = (id,name) => ({id,name,background:'#18222e',objects:[],events:[]});
const uid = prefix => prefix+'_'+crypto.randomUUID().slice(0,8);
const labels = {
  x:'X',y:'Y',w:'가로',h:'세로',object:'물체',other:'대상 영역·물체',scope:'저장 범위',key:'이름',
  value:'값',a:'왼쪽 값',b:'오른쪽 값',op:'연산',index:'순번 (0부터)',stage:'단계',prop:'속성',
  axis:'축',factor:'반발력 (0~1)',test:'조건',count:'횟수',seconds:'초',sound:'소리',width:'굵기'
};
const kinds = {sprite:'이미지',rect:'사각형',text:'텍스트',zone:'감지 영역',ink:'그림판'};
const pool = Object.assign({},...Object.values(groups));

export function missionEditor(env){
  const $=id=>document.getElementById(id);
  const pane=$('missionMode'), stageCanvas=$('stageCanvas'), previewCanvas=$('previewCanvas');
  const history=$('missionHistory'), preview=$('missionPreview'), map=$('mapMode');
  let id='',stepId='',objectId='',tab='scene',eventIndex=0,drag=null,paintId=0,runner=null,session=null,last=0;
  const defs=()=>env.data().missions||{};
  const mission=()=>defs()[id];
  const scene=()=>mission()?.stages.find(step=>step.id===stepId);
  const object=()=>scene()?.objects.find(p=>p.id===objectId);
  const edit=(fn,refresh=true)=>{
    env.edit(fn);
    if(refresh)render();
    else{historyButtons();drawStage();}
  };
  const select=(choices,value,change)=>{
    const node=el('select');node.replaceChildren(...choices.map(([key,name])=>new Option(name,key)));
    if(value!==undefined&&node.value!==String(value)){
      if(!choices.some(([key])=>String(key)===String(value)))node.add(new Option(value||'선택',value));
      node.value=value;
    }
    node.onchange=()=>change(node.value);return node;
  };
  const entry=(value,change,type='text',step='any')=>{
    const node=el('input');node.type=type;node.step=step;
    if(type==='checkbox')node.checked=!!value;
    else node.value=value??'';
    node.onchange=()=>{if(type==='number'&&node.value==='')return;change(type==='number'?Number(node.value):type==='checkbox'?node.checked:node.value);};
    return node;
  };
  const label=(name,node)=>{
    const row=el('label',name,'field');row.append(node);return row;
  };
  const objects=()=>scene().objects.map(p=>[p.id,p.name]);
  const stages=()=>mission().stages.map(p=>[p.id,p.name]);
  const names=()=>env.images().map(key=>[key,key]);

  function syncLink(){
    const prop=env.prop(), key=prop?.mission?.id||'', m=defs()[key];
    $('linkMission').replaceChildren(new Option('연결 없음',''),...Object.entries(defs()).map(([key,value])=>new Option(value.name,key)));
    $('linkMission').value=m?key:'';
    $('linkStage').replaceChildren(...(m?.stages||[]).map(p=>new Option(p.name,p.id)));
    $('linkStage').value=prop?.mission?.stage||'';
    $('linkStage').disabled=!m;
    $('linkRange').value=prop?.mission?.range??116;$('linkRange').disabled=!m;
  }
  $('linkMission').onchange=()=>{
    const p=env.prop(),key=$('linkMission').value;
    edit(data=>{
      if(key){
        p.mission={id:key,stage:defs()[key].stages[0].id};
        id=key;
      }else delete p.mission;
    });
  };
  $('linkStage').onchange=()=>edit(()=>env.prop().mission.stage=$('linkStage').value);
  $('linkRange').onchange=()=>edit(()=>env.prop().mission.range=Math.max(1,Math.min(720,Number($('linkRange').value)||116)));

  function open(key){
    if(key&&defs()[key]){id=key;stepId=env.prop()?.mission?.stage||'';}
    pane.hidden=false;map.hidden=true;document.body.classList.remove('left-open','right-open');
    $('showMap').classList.remove('active');$('showMissions').classList.add('active');render();
  }
  $('showMissions').onclick=()=>open();
  $('editLinkedMission').onclick=()=>open(env.prop()?.mission?.id);
  $('showMap').onclick=()=>{
    pane.hidden=true;map.hidden=false;$('showMap').classList.add('active');$('showMissions').classList.remove('active');
  };

  function make(example){
    const key=uid('mission'),first=stage(uid('step'),'시작');
    const name=example?'물체 옮기기':'새 미션';
    if(example){
      first.objects=[
        {id:'target',name:'도착 지점',kind:'rect',x:640,y:300,w:172,h:172,hit:false,color:'#227764'},
        {id:'piece',name:'옮길 물체',kind:'rect',x:240,y:300,w:90,h:90,hit:true,color:'#f4c66a'}
      ];
      first.events=[
        {type:'drag',object:'piece',do:[{type:'follow',object:'@',axis:'both'}]},
        {type:'up',object:'piece',do:[{type:'if',test:{type:'overlaps',object:'piece',other:'target'},do:[
          {type:'snap',object:'piece',other:'target'},{type:'sound',sound:'ding'},
          {type:'after',seconds:literal(.25),do:[{type:'finish'}]}
        ],else:[{type:'move',object:'piece',x:literal(240),y:literal(300)}]}]}
      ];
    }
    edit(data=>{
      (data.missions??={})[key]={name,stages:[first]};
      if(env.prop()&&!env.prop().mission)env.prop().mission={id:key,stage:first.id};
      id=key;stepId=first.id;objectId='';tab='scene';eventIndex=0;
    });
  }

  $('newMission').onclick=()=>make(false);
  $('exampleMission').onclick=()=>make(true);
  $('missionUndo').onclick=()=>{env.undo();render();};
  $('missionRedo').onclick=()=>{env.redo();render();};

  function historyButtons(){
    history.querySelectorAll('button').forEach((b,i)=>b.disabled=!env.history()[i]);
  }

  function render(){
    if(pane.hidden){syncLink();return;}
    if(!mission()){id=Object.keys(defs())[0]||'';stepId='';}
    const m=mission();
    if(m&&!scene()){stepId=m.stages[0].id;objectId='';eventIndex=0;}
    const records=$('missionRecords');
    records.replaceChildren(...Object.entries(defs()).map(([key,value])=>{
      const b=btn(value.name,()=>{id=key;stepId='';render();});b.classList.toggle('active',id===key);return b;
    }));
    $('missionWork').hidden=!m;$('missionEmpty').hidden=!!m;
    historyButtons();
    if(!m)return;
    $('missionName').replaceChildren(label('미션 이름',entry(m.name,value=>edit(()=>m.name=value.trim()||'새 미션'))));
    $('missionId').textContent=id;
    const links=env.data().props.filter(p=>p.mission?.id===id);
    $('stageLinks').textContent=links.some(p=>p.mission.stage===stepId)?'맵 연결됨':'맵에 이 단계 연결 필요';
    $('missionStages').replaceChildren(...m.stages.map(p=>{
      const b=btn(p.name,()=>{stepId=p.id;objectId='';eventIndex=0;render();});
      b.classList.toggle('active',p.id===stepId);return b;
    }));
    $('addStage').onclick=()=>edit(()=>{
      const step=stage(uid('step'),'단계 '+(m.stages.length+1));m.stages.push(step);
      stepId=step.id;objectId='';eventIndex=0;
    });
    $('removeMission').onclick=()=>{
      if(!confirm(m.name+' 미션을 삭제하시겠습니까?'))return;
      edit(()=>{
        for(const p of env.data().props)if(p.mission?.id===id)delete p.mission;
        delete defs()[id];
      });
    };
    $('removeStage').disabled=m.stages.length<2;
    $('removeStage').onclick=()=>{
      if(!confirm(scene().name+' 단계를 삭제하시겠습니까?'))return;
      edit(()=>{
        m.stages=m.stages.filter(p=>p.id!==stepId);
        for(const p of env.data().props)if(p.mission?.id===id&&p.mission.stage===stepId)delete p.mission;
        stepId='';
      });
    };
    $('sceneTab').classList.toggle('active',tab==='scene');
    $('blocksTab').classList.toggle('active',tab==='blocks');
    $('scenePane').hidden=tab!=='scene';$('blocksPane').hidden=tab!=='blocks';
    if(tab==='scene')renderScene();else renderBlocks();
  }

  $('sceneTab').onclick=()=>{tab='scene';render();};
  $('blocksTab').onclick=()=>{tab='blocks';render();};
  $('newObject').onchange=e=>{
    const kind=e.target.value;
    if(!kinds[kind])return;
    const p={id:uid('obj'),kind,name:kinds[kind]+' '+(scene().objects.length+1),x:450,y:300,w:140,h:kind==='text'?44:100,
      layer:scene().objects.length,visible:true,hit:kind!=='zone',color:kind==='ink'?'#ffffff':kind==='rect'?'#467e83':'#f3f7fc'};
    if(kind==='sprite')p.image=env.prop()?.image||env.images()[0];
    if(kind==='text')p.text='텍스트';
    edit(()=>{scene().objects.push(p);objectId=p.id;});
    e.target.value='';
  };
  $('objectFile').onchange=async e=>{
    const file=e.target.files[0],p=object();
    e.target.value='';
    if(!file||!p)return;
    await env.upload(file,name=>{p.image=name;p.kind='sprite';});render();
  };

  function renderScene(){
    const s=scene(),p=object();
    $('stageFields').replaceChildren(
      label('단계 이름',entry(s.name,v=>edit(()=>s.name=v.trim()||'단계'))),
      label('배경색',entry(s.background,v=>edit(()=>s.background=v,false),'color'))
    );
    $('sceneObjects').replaceChildren(...s.objects.map(item=>{
      const b=btn(item.name,()=>{objectId=item.id;renderScene();});
      b.classList.toggle('active',item===p);return b;
    }));
    const fields=$('sceneFields');fields.replaceChildren();
    $('objectFileLabel').hidden=p?.kind!=='sprite';
    $('objectActions').hidden=!p;
    if(p){
      fields.append(label('물체 이름',entry(p.name,v=>edit(()=>p.name=v.trim()||kinds[p.kind]))));
      if(p.kind==='sprite')fields.append(label('그림',select(names(),p.image,v=>edit(()=>p.image=v,false))));
      if(p.kind==='text')fields.append(label('문구',entry(p.text,v=>edit(()=>p.text=v,false))));
      if(['rect','text','ink'].includes(p.kind))fields.append(label('색상',entry(p.color,v=>edit(()=>p.color=v,false),'color')));
      const grid=el('div','','fields');
      for(const key of ['x','y','w','h','angle','layer','pivotX','pivotY','opacity','vx','vy','ax','ay']){
        const value=p[key]??({pivotX:.5,pivotY:.5,opacity:1}[key]??0);
        grid.append(label(props[key],entry(value,v=>edit(()=>p[key]=['w','h'].includes(key)?Math.max(1,v):v), 'number')));
      }
      fields.append(grid,label(props.clip,select([['','없음'],...objects().filter(([key])=>key!==p.id)],p.clip||'',v=>edit(()=>p.clip=v,false))));
      for(const key of ['visible','hit'])fields.append(label(props[key],entry(p[key]!==false,v=>edit(()=>p[key]=v,false),'checkbox')));
      $('copyObject').onclick=()=>edit(()=>{
        const copy={...p,id:uid('obj'),name:p.name+' 복제',x:p.x+20,y:p.y+20};s.objects.push(copy);objectId=copy.id;
      });
      $('removeObject').onclick=()=>edit(()=>{s.objects=s.objects.filter(item=>item!==p);objectId='';});
    }
    drawStage();
  }

  function framePoint(canvas,e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*size.w/r.width,y:(e.clientY-r.top)*size.h/r.height};
  }
  function drawStage(){
    if(!scene()||pane.hidden||tab!=='scene')return;
    const c=stageCanvas.getContext('2d');
    createBlocks(scene(),{assets:env.assets,state:{vars:new Map()}}).paint(c);
    for(const o of scene().objects){
      if(o.kind!=='zone'&&o.id!==objectId)continue;
      c.save();c.translate(o.x,o.y);c.rotate((o.angle||0)*Math.PI/180);
      c.setLineDash(o.kind==='zone'?[7,4]:[]);c.strokeStyle=o.id===objectId?'#81f0da':'#d6b0ff';
      c.lineWidth=2;c.strokeRect(-o.w*(o.pivotX??.5),-o.h*(o.pivotY??.5),o.w,o.h);c.restore();
    }
  }
  stageCanvas.onpointerdown=e=>{
    const p=framePoint(stageCanvas,e);
    const obj=[...scene().objects].reverse().sort((a,b)=>(b.layer||0)-(a.layer||0)).find(o=>{
      const a=-(o.angle||0)*Math.PI/180,dx=p.x-o.x,dy=p.y-o.y;
      const x=dx*Math.cos(a)-dy*Math.sin(a)+o.w*(o.pivotX??.5),y=dx*Math.sin(a)+dy*Math.cos(a)+o.h*(o.pivotY??.5);
      return x>=0&&y>=0&&x<=o.w&&y<=o.h;
    });
    objectId=obj?.id||'';renderScene();
    if(obj){drag={p:obj,x:obj.x,y:obj.y,start:p};stageCanvas.setPointerCapture(e.pointerId);}
  };
  stageCanvas.onpointermove=e=>{
    if(!drag)return;
    const p=framePoint(stageCanvas,e);
    drag.p.x=Math.round(drag.x+p.x-drag.start.x);drag.p.y=Math.round(drag.y+p.y-drag.start.y);drawStage();
  };
  function stopDrag(){
    if(!drag)return;
    const {p,x,y}=drag;drag=null;
    const next={x:p.x,y:p.y};
    Object.assign(p,{x,y});
    if(next.x!==x||next.y!==y)edit(()=>Object.assign(p,next));else renderScene();
  }
  stageCanvas.onpointerup=stageCanvas.onpointercancel=stopDrag;

  function options(type){
    switch(type){
      case 'object':return [['','선택'],['@','방금 누른 물체'],...objects()];
      case 'stage':return stages();
      case 'scope':return [['local','화면 임시 변수'],['saved','이 미션에 저장']];
      case 'prop':return Object.entries(props);
      case 'eventProp':return Object.entries(input);
      case 'axis':return [['both','X와 Y'],['x','X'],['y','Y']];
      case 'asset':return [['','없음'],...names()];
      case 'sound':return Object.keys(sounds).map(key=>[key,({click:'클릭',ding:'성공',wrong:'실패',water:'물',wire:'배선'})[key]]);
      case 'math':return ['+','−','×','÷','%','최솟값','최댓값','각도'].map(k=>[k,k]);
      case 'compare':return ['=','≠','>','≥','<','≤'].map(k=>[k,k]);
      case 'logic':return ['그리고','또는'].map(k=>[k,k]);
    }
    return [];
  }

  function defaults(type, schema){
    const b={type};
    for(const field of schema.slice(1)){
      const [key,kind]=field.split(':');
      b[key]=kind==='expr'?literal(key==='test'?true:key==='factor'?.65:key==='seconds'?.5:key==='count'?3:key==='color'?'#111111':key==='width'?8:0):
        kind==='literal'?0:kind==='text'?'':options(kind)[0]?.[0]||'';
    }
    if(['if','repeat','after'].includes(type))b.do=[];
    if(type==='if')b.else=[];
    return b;
  }

  function field(b,key,type,changed=renderBlocks){
    const update=(value,resolve=false)=>edit(()=>{
      b[key]=value;
      if(key==='prop'&&b.type==='set'){
        b.value=literal(['image','text','color','clip'].includes(value)?'':['visible','hit'].includes(value)?true:0);
      }
    },resolve);
    let node;
    if(type==='expr'){
      const box=el('div','','expr'),expr=b[key]||literal(0);
      box.append(select(Object.entries(values).map(([k,v])=>[k,v[0]]),expr.type,v=>{
        update(defaults(v,values[v]));
        changed();
      }));
      for(const spec of values[expr.type].slice(1)){
        const [part,kind]=spec.split(':');box.append(field(expr,part,kind,changed));
      }
      node=box;
    }else if(type==='literal'){
      const box=el('div','','literal'),value=b[key],kind=typeof value;
      box.append(select([['number','숫자'],['string','텍스트'],['boolean','참·거짓']],kind,v=>{update({number:0,string:'',boolean:true}[v]);changed();}));
      if(kind==='boolean')box.append(select([['true','참'],['false','거짓']],String(value),v=>update(v==='true')));
      else box.append(entry(value,v=>update(v),kind==='number'?'number':'text'));
      node=box;
    }else if(type==='text')node=entry(b[key],v=>update(v));
    else node=select(options(type),b[key],v=>{update(v);if(key==='prop'&&b.type==='set')changed();});
    return label(labels[key]||key,node);
  }

  let blockDrag=null;
  function blockList(array,title='',owner=null){
    const list=el('div','','blockList');
    if(title)list.append(el('div',title,'branchLabel'));
    function dropAt(e,i){
      if(!blockDrag)return;
      e.preventDefault();e.stopPropagation();
      const {from,block}=blockDrag;
      const includes=(b,target)=>b===target||[...(b.do||[]),...(b.else||[])].some(child=>includes(child,target));
      if(owner&&includes(block,owner))return;
      edit(()=>{
        const index=from.indexOf(block);if(index<0)return;
        from.splice(index,1);array.splice(from===array&&index<i?i-1:i,0,block);
      });
      blockDrag=null;
    }
    list.ondragover=e=>{if(blockDrag)e.preventDefault();};
    list.ondrop=e=>dropAt(e,array.length);
    array.forEach((b,i)=>{
      if(!pool[b.type])return;
      const root=el('article','','block'),head=el('div','','blockHead'),title=el('strong',pool[b.type][0]);
      root.dataset.kind=Object.keys(groups).find(key=>Object.hasOwn(groups[key],b.type));
      title.draggable=true;
      title.ondragstart=e=>{blockDrag={from:array,block:b};e.dataTransfer.setData('text/plain',b.type);e.dataTransfer.effectAllowed='move';};
      title.ondragend=()=>blockDrag=null;
      root.ondrop=e=>dropAt(e,i);
      const shift=offset=>edit(()=>{const target=i+offset;[array[i],array[target]]=[array[target],b];});
      const up=btn('↑',()=>shift(-1)),down=btn('↓',()=>shift(1));
      up.disabled=i===0;down.disabled=i===array.length-1;
      up.title='위로';down.title='아래로';
      head.append(title,up,down,btn('복제',()=>edit(()=>array.splice(i+1,0,structuredClone(b)))),btn('삭제',()=>edit(()=>array.splice(i,1))));
      root.append(head);
      for(const spec of pool[b.type].slice(1)){
        const [key,type]=spec.split(':');root.append(field(b,key,type));
      }
      if(b.do)root.append(blockList(b.do,b.type==='if'?'조건이 참일 때':'실행',b));
      if(b.else)root.append(blockList(b.else,'그 외',b));
      list.append(root);
    });
    const add=el('select','','addBlock');add.append(new Option('+ 블록 추가',''));
    for(const [name,group] of Object.entries(groups)){
      const opt=el('optgroup');opt.label=name;
      opt.append(...Object.entries(group).map(([key,s])=>new Option(s[0],key)));add.append(opt);
    }
    add.onchange=()=>{if(add.value)edit(()=>array.push(defaults(add.value,pool[add.value])));};
    list.append(add);
    return list;
  }

  function renderBlocks(){
    const s=scene(),step=$('eventList');
    eventIndex=Math.max(0,Math.min(eventIndex,s.events.length-1));
    step.replaceChildren(...s.events.map((b,i)=>{
      const name=events[b.type][0],p=s.objects.find(p=>p.id===b.object);
      const button=btn(name+(p?' · '+p.name:b.key?' · '+b.key:''),()=>{eventIndex=i;renderBlocks();});
      button.classList.toggle('active',i===eventIndex);return button;
    }));
    $('addEvent').onchange=e=>{
      const type=e.target.value;if(!events[type])return;
      edit(()=>{s.events.push({type,do:[],object:'',other:'',key:''});eventIndex=s.events.length-1;});
      e.target.value='';
    };
    const root=$('scriptList');root.replaceChildren();
    const b=s.events[eventIndex];
    if(!b){root.append(el('p','이벤트를 추가해 블록 실행을 시작하세요.','note'));return;}
    const head=el('div','','eventHead');head.append(el('strong',events[b.type][0]),btn('이벤트 삭제',()=>edit(()=>s.events.splice(eventIndex,1))));
    root.append(head);
    for(const key of events[b.type].slice(1)){
      if(key==='key')root.append(label('신호 이름',entry(b.key,v=>edit(()=>b.key=v))));
      else root.append(label(key==='other'?'감지할 영역':'물체',select([['',key==='object'&&['down','drag','up'].includes(b.type)?'화면 전체':'선택'],...objects()],b[key],v=>edit(()=>b[key]=v))));
    }
    root.append(blockList(b.do));
  }

  const audio=new Map();
  function runPreview(next){
    cancelAnimationFrame(paintId);runner?.close();runner=null;
    const s=mission().stages.find(p=>p.id===next);
    if(!s)return;
    session.stage=next;
    $('previewState').textContent=s.name+' 실행 중';$('previewNext').disabled=true;
    const c=previewCanvas.getContext('2d');
    const stop=message=>{
      $('previewState').textContent=message;$('previewNext').disabled=false;cancelAnimationFrame(paintId);runner?.close();
    };
    runner=createBlocks(s,{assets:env.assets,state:session,draw:()=>c,point:e=>framePoint(previewCanvas,e),
      capture:e=>previewCanvas.setPointerCapture(e.pointerId),
      sound:key=>{
        if(!audio.has(key))audio.set(key,new Audio(sounds[key]));
        const a=audio.get(key);a.currentTime=0;a.play().catch(()=>{});
      },
      stage:key=>{
        const step=mission().stages.find(p=>p.id===key);
        if(!step)return false;
        $('previewState').textContent='다음에 열릴 단계 · '+step.name;$('previewNext').disabled=false;return true;
      },
      finish:()=>stop('미션 완료'),close:()=>stop('화면 닫힘')});
    const active=runner;last=performance.now();
    const draw=now=>{
      paintId=0;active.tick(Math.min(.05,(now-last)/1000));last=now;active.draw();
      const summary=JSON.stringify(active.inspect(),(_,v)=>typeof v==='string'&&v.startsWith('data:image/')?'[그림 이미지]':v);
      if($('previewVars').textContent!==summary)$('previewVars').textContent=summary;
      if(active.running)paintId=requestAnimationFrame(draw);
    };
    active.start();draw(last);
  }
  $('previewMission').onclick=()=>{
    session={stage:stepId,vars:new Map()};
    preview.showModal();runPreview(stepId);
  };
  $('previewNext').onclick=()=>runPreview(session.stage);
  $('previewReset').onclick=()=>{session.vars.clear();runPreview(stepId);};
  $('previewClose').onclick=()=>preview.close();
  preview.onclose=()=>{cancelAnimationFrame(paintId);runner?.close();runner=null;};
  for(const [type,method] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','cancel']]){
    previewCanvas.addEventListener(type,e=>runner?.[method](e));
  }
  let scheduled=false;
  function schedule(){
    if(scheduled||pane.hidden||tab!=='scene')return;
    scheduled=true;requestAnimationFrame(()=>{scheduled=false;drawStage();});
  }
  return {render,syncLink,schedule};
}

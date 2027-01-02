import {createSquare,palette} from './square.js';

export function createVillage({send,leave,stab,speech}){
  const el=id=>document.getElementById(id);
  const root=el('village'),hall=el('hall'),town=el('town');
  const talk=el('talk'),input=talk.querySelector('input'),lines=el('lines');
  const notice=el('hallNotice'),clock=el('dayBar');
  const badge=el('badge'),pot=el('paintPot');
  const button=el('startSkip'),count=el('skipCount');
  const square=createSquare(el('square'),badge,send,stab,punch,panel=>{
    if(stick!==null||keys.size)release();
    el(panel).showModal();
  },speech);
  let state,code,start,toast,canTalk=false,nightIds;
  const levels={weasel:.54,builder:.23,crusade:.15,snitch:.25,chase:.62};
  const tracks=new Map();
  let audio,bus,current,volume=.55,sound=1;
  const hits=[];
  let effects;
  function punch(){
    if(!hits.length)return;
    const source=audio.createBufferSource();
    source.buffer=hits[Math.floor(Math.random()*hits.length)];
    source.connect(effects);
    source.start();
  }
  function unlock(){
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      bus=audio.createGain();
      bus.gain.value=volume;
      bus.connect(audio.destination);
      effects=audio.createGain();
      effects.gain.value=sound;
      effects.connect(audio.destination);
      for(const n of [1,2,3]){
        fetch('/kick'+n+'.mp3').then(r=>r.arrayBuffer()).then(data=>audio.decodeAudioData(data)).then(b=>hits.push(b));
      }
    }
    if(audio.state==='suspended')audio.resume();
    if(current?.player.paused)current.player.play().catch(()=>{});
  }
  document.addEventListener('click',unlock);
  function fade(track,value){
    clearTimeout(track.stop);
    const now=audio.currentTime;
    const gain=track.gain;
    const start=gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(start,now);
    gain.linearRampToValueAtTime(value,now+1.4);
    if(!value)track.stop=setTimeout(()=>{
      track.player.pause();
      if(!current)track.player.currentTime=0;
    },1450);
  }
  function music(name){
    if(name===current?.name)return;
    if(name&&!tracks.has(name)){
      if(!audio)unlock();
      const player=new Audio('/'+name+'.mp3');
      player.loop=true;
      const gain=audio.createGain();
      gain.gain.value=0;
      audio.createMediaElementSource(player).connect(gain).connect(bus);
      tracks.set(name,{name,player,gain:gain.gain});
    }
    current=tracks.get(name);
    if(!current){
      for(const t of tracks.values()){
        if(t.player.paused)t.player.currentTime=0;
        else fade(t,0);
      }
      return;
    }
    const track=current;
    clearTimeout(track.stop);
    track.player.onplaying=()=>{
      if(track!==current)return;
      track.player.onplaying=null;
      for(const t of tracks.values()){
        if(t!==track&&!t.player.paused)fade(t,0);
      }
      fade(track,levels[name]);
    };
    if(track.player.paused)track.player.play().catch(()=>{});
    else track.player.onplaying();
  }
  function notify(body){
    notice.textContent=body;
    notice.hidden=false;
    clearTimeout(toast);
    toast=setTimeout(()=>notice.hidden=true,2700);
  }
  const test=el('testMenu'),pick=el('testPick'),skip=el('testSkip');
  const names={doctor:'의사',illusion:'정신병자',citizen:'시민',impostor:'임포스터',watcher:'감시자',spy:'감시자',police:'경찰',rogue:'경찰'};
  const enemy=job=>job==='impostor'||job==='spy'||job==='rogue';
  let digits='',role='',solo=false;
  function testButtons(){
    const home=state.phase==='lobby';
    el('testLobby').hidden=!home;
    el('testPlay').hidden=home;
    if(home){
      const {doctor,random,impostor,watcher=0,illusion=0,spy=0,police=0,rogue=0}=state.settings;
      const counts={
        doctor:doctor+random,watcher:watcher+random,illusion:illusion+random,police:police+random,
        impostor,spy:spy+impostor,rogue:rogue+impostor,
        citizen:state.players.length-doctor-random-impostor-watcher-illusion-spy-police-rogue
      };
      if(counts[role]<=0)role='';
      for(const button of pick.children){
        const key=button.dataset.role;
        button.disabled=counts[key]<=0;
        button.setAttribute('aria-pressed',String(key===role));
      }
    }else{
      skip.disabled=state.phase!=='vote'&&state.phase!=='night';
      skip.textContent=skip.disabled?'시간 넘기기':state.phase==='vote'?'투표 넘기기':'밤 넘기기';
    }
  }
  document.addEventListener('keydown',event=>{
    if(!solo||event.repeat)return;
    if(event.target.matches('input,textarea,select')||event.target.isContentEditable||
      event.ctrlKey||event.altKey||event.metaKey||!/^Numpad[69]$/.test(event.code)){
      digits='';
      return;
    }
    event.preventDefault();
    digits=(digits+event.code.at(-1)).slice(-5);
    if(digits!=='99969')return;
    digits='';
    if(test.open)return test.close();
    testButtons();
    if(stick!==null||keys.size)release();
    test.showModal();
    if(state.phase!=='lobby'){
      el('testJobs').replaceChildren();
      send({type:'testRoles'});
    }
  });
  el('testClose').onclick=()=>test.close();
  pick.onclick=event=>{
    if(event.target.dataset.role===undefined)return;
    role=event.target.dataset.role;
    testButtons();
  };
  skip.onclick=()=>{
    send({type:'testSkip',phase:state.phase,day:state.day});
    test.close();
  };
  function guests(){
    const box=el('guests');
    box.replaceChildren();
    for(const p of state.players){
      const row=document.createElement('div');
      row.className='guest';
      const icon=document.createElement('i');
      icon.style.backgroundColor=palette[p.color];
      const name=document.createElement('span');
      name.textContent=p.nickname;
      row.append(icon,name);
      if(p.bot&&state.ownerId===state.id)row.insertAdjacentHTML('beforeend','<button data-remove="'+p.id+'" aria-label="봇 제거">−</button>');
      box.append(row);
    }
  }
  function card(key,count){
    if(count===0)return '';
    const add=count===undefined;
    const name=key==='random'||key==='impostor'?'무작위':names[key];
    const title=(enemy(key)?'임포스터 ':'시민 ')+name;
    return '<div class="card '+key+(enemy(key)?' enemy':'')+'">'+
      '<i></i><span>'+name+(count>1?' <b>×'+count+'</b>':'')+'</span>'+
      '<button class="host '+(add?'plus':'minus')+'" data-key="'+key+'" data-step="'+(add?1:-1)+'" aria-label="'+title+(add?' 추가':' 제거')+'">'+(add?'+':'−')+'</button></div>';
  }
  function dual(green,red){
    const name=names[green];
    return '<div class="card '+green+' dual"><i></i><span>'+name+'</span><div>'+
      '<button class="host minus" data-key="'+red+'" data-step="1" aria-label="임포스터 '+name+' 추가">+</button>'+
      '<button class="host plus" data-key="'+green+'" data-step="1" aria-label="시민 '+name+' 추가">+</button></div></div>';
  }
  el('available').innerHTML=card('doctor')+card('illusion')+dual('watcher','spy')+dual('police','rogue');
  function lobby(roster){
    const {players,settings,id,ownerId}=state;
    const {doctor,random,impostor,watcher=0,illusion=0,spy=0,police=0,rogue=0,seconds,night}=settings;
    el('guestCount').textContent=players.length+' / 14';
    el('addBot').hidden=ownerId!==id;
    el('addBot').disabled=players.length>=14;
    if(roster)guests();
    el('roleTotal').textContent=doctor+random+impostor+watcher+illusion+spy+police+rogue;
    el('townCount').textContent=doctor+random+watcher+illusion+police;
    el('enemyCount').textContent=impostor+spy+rogue;
    el('civilRoles').innerHTML=card('doctor',doctor)+card('illusion',illusion)+card('random',random)+card('watcher',watcher)+card('police',police);
    el('enemyRoles').innerHTML=card('impostor',impostor)+card('spy',spy)+card('rogue',rogue);
    el('seconds').textContent=seconds+'초';
    el('night').textContent=night+'초';
    for(const button of hall.querySelectorAll('.host')){
      const {key,step}=button.dataset;
      const timer=key==='seconds'||key==='night';
      const max=timer?300:enemy(key)?6:13;
      button.disabled=ownerId!==id||step==='-1'&&settings[key]<=(timer?10:0)||
        step==='1'&&settings[key]>=max;
    }
    if(!roster)return;
    const box=el('swatches');
    box.replaceChildren();
    for(const [i,color] of palette.entries()){
      const button=document.createElement('button');
      const taken=players.find(p=>p.color===i);
      button.style.backgroundColor=color;
      button.dataset.color=i;
      button.setAttribute('aria-label','색상 '+(i+1));
      button.disabled=!!taken;
      if(taken){
        button.className=taken.id===id?'mine':'taken';
        button.textContent=taken.id===id?'✓':'×';
      }
      box.append(button);
    }
  }
  el('addBot').onclick=el('voteAddBot').onclick=()=>send({type:'addBot'});
  el('guests').onclick=e=>{
    const id=e.target.dataset.remove;
    if(id)send({type:'removeBot',id});
  };
  el('closeHall').onclick=()=>hall.close();
  el('closePot').onclick=()=>pot.close();
  el('swatches').onclick=e=>{
    const color=e.target.dataset.color;
    if(color!==undefined)send({type:'color',color:+color});
  };
  el('reveal').onclick=()=>{
    const label=el('secret');
    label.textContent=label.textContent===code?'******':code;
  };
  el('copyCode').onclick=async()=>{
    try{await navigator.clipboard.writeText(code);}
    catch{el('secret').textContent=code;}
  };
  button.onclick=()=>{
    if(state.phase==='lobby')send(solo&&role?{type:'start',role}:{type:'start'});
    else if(state.phase==='vote'&&!state.vote)send({type:'vote',id:'skip'});
  };
  hall.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled)return;
    const data=button.dataset;
    if(button.id==='exitHall')return leave();
    if(data.do)send({type:data.do});
    if(data.key)send({type:'adjust',key:data.key,step:+data.step});
  };
  const news=el('news');
  el('exitMatch').onclick=leave;
  el('returnHall').onclick=()=>{
    if(state.phase==='end')send({type:'lobby'});
    news.close();
  };
  news.oncancel=e=>{
    e.preventDefault();
    el('returnHall').click();
  };
  function results(){
    const {players,result,role}=state;
    const won=job=>enemy(job)===(result.winner==='임포스터');
    news.className=result.winner==='임포스터'?'red':'green';
    el('outcome').textContent=won(role)?'승리':'패배';
    const rows=el('standings');
    rows.replaceChildren();
    for(const p of [...players].sort((a,b)=>won(b.role)-won(a.role))){
      const row=document.createElement('div');
      const face=document.createElement('canvas'),icon=document.createElement('canvas');
      const name=document.createElement('span'),job=document.createElement('b');
      const win=won(p.role);
      row.className=enemy(p.role)?'enemy':'citizen';
      if(win)row.classList.add('crowned');
      name.textContent=p.nickname;
      if(p.id===state.mayor)name.className='mayor';
      job.textContent=names[p.role];
      square.result(face,icon,p,win);
      row.append(face,name,icon,job);
      rows.append(row);
    }
    news.showModal();
    rows.scrollTop=0;
  }
  const toggle=el('toggleTalk'),slot=el('talkSlot');
  toggle.onclick=()=>{
    slot.hidden=!slot.hidden;
    toggle.setAttribute('aria-expanded',String(!slot.hidden));
    toggle.classList.remove('unread');
    if(!slot.hidden){lines.scrollTop=lines.scrollHeight;if(!input.hidden)input.focus();}
  };
  talk.onsubmit=event=>{
    event.preventDefault();
    if(!input.hidden&&input.value.trim())send({type:'chat',body:input.value});
    input.value='';
  };
  const joy=el('joy'),knob=el('joyKnob');
  let stick=null;
  const keys=new Set();
  function move(x,y){
    const scale=Math.max(1,Math.hypot(x,y));
    x/=scale;y/=scale;
    knob.style.left=(50+x*37)+'%';
    knob.style.top=(50+y*37)+'%';
    send({type:'move',x,y});
  }
  function release(){
    stick=null;
    keys.clear();
    move(0,0);
  }
  joy.onpointerdown=e=>{
    if(stick!==null||!joy.classList.contains('running'))return;
    stick=e.pointerId;
    joy.setPointerCapture(stick);
    joy.onpointermove(e);
  };
  joy.onpointermove=e=>{
    if(e.pointerId!==stick)return;
    const box=joy.getBoundingClientRect();
    move(((e.clientX-box.left)/box.width-.5)/.37,((e.clientY-box.top)/box.height-.5)/.37);
  };
  joy.onlostpointercapture=e=>{
    if(e.pointerId===stick)release();
  };
  for(const event of ['keydown','keyup']){
    document.addEventListener(event,e=>{
      if(!joy.classList.contains('running')||e.repeat)return;
      const key=e.key.toLowerCase();
      if(!['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(key))return;
      if(event==='keydown'){
        if(e.target.matches('input,textarea,select')||test.open||news.open||pot.open||hall.open||el('settingsOverlay').classList.contains('open'))return;
        keys.add(key);
      }else keys.delete(key);
      const down=(a,b)=>keys.has(a)||keys.has(b);
      move(down('d','arrowright')-down('a','arrowleft'),down('s','arrowdown')-down('w','arrowup'));
    });
  }
  window.addEventListener('blur',()=>{if(stick!==null||keys.size)release();});
  function controls(run){
    const player=run?.[state.id];
    const active=(state?.phase==='chase'||state?.phase==='lobby')&&player&&player.down==null;
    joy.classList.toggle('running',!!active);
    if(!active&&(stick!==null||keys.size))release();
  }
  function append(line){
    lines.append(line);
    if(lines.childElementCount>100)lines.firstChild.remove();
    if(slot.hidden)toggle.classList.add('unread');
    else lines.scrollTop=lines.scrollHeight;
  }
  function receive(msg){
    if(msg.type==='run'){
      if(state?.phase==='chase'||state?.phase==='lobby'){
        state.at=performance.now();
        if(state.phase==='lobby')Object.assign(state.run,msg.run);
        else{
          state.run=msg.run;
          controls(msg.run);
        }
      }
      return;
    }
    if(msg.type==='notice')return notify(msg.body);
    if(msg.type==='testRoles'){
      if(!test.open)return;
      const jobs=el('testJobs');
      jobs.replaceChildren();
      for(const job of msg.jobs){
        const row=document.createElement('div'),label=document.createElement('b');
        label.dataset.role=job.role;
        label.textContent=names[job.role];
        row.append(job.name,label);
        jobs.append(row);
      }
      return;
    }
    if(msg.type==='chat'){
      const line=document.createElement('div'),name=document.createElement('strong');
      name.textContent=msg.name;
      if(msg.mayor)name.className='mayor';
      if(state.mates?.includes(msg.id))name.classList.add('mate');
      const face=document.createElement('canvas'),text=document.createElement('span');
      line.dataset.id=msg.id;
      if(msg.dead)line.className='dead';
      square.portrait(face,msg.color,msg.dead);
      line.style.backgroundColor=palette[msg.color]+'b8';
      text.textContent=msg.body;
      line.append(face,name,text);
      append(line);
      return;
    }
    const changed=state?.phase!==msg.phase;
    const wasHome=state?.phase==='lobby';
    const previous=state?.players;
    state=msg;
    if(msg.run)state.at=performance.now();
    const {phase,players,id}=msg;
    const me=players.find(p=>p.id===id);
    const home=phase==='lobby';
    solo=id===msg.ownerId&&players.every(p=>p.id===id||p.bot);
    if(!solo||home!==wasHome){
      role=digits='';
      if(test.open)test.close();
    }else if(test.open||home&&role)testButtons();
    el('voteAddBot').hidden=!home||id!==msg.ownerId;
    el('voteAddBot').disabled=players.length>=14;
    el('voteAddBot').textContent='봇 추가 ('+players.length+'/14)';
    const privateChat=phase==='night'&&(me.dead||enemy(msg.role));
    nightIds=privateChat?players.filter(p=>me.dead?p.dead:!p.dead&&msg.mates.includes(p.id)).map(p=>p.id):null;
    canTalk=home||phase==='vote'&&!me.dead||privateChat;
    el('voiceToggle').hidden=!canTalk;
    input.hidden=!home&&phase!=='vote'&&!privateChat;
    if(changed){
      controls(msg.run);
      el('matchFade').classList.toggle('opening',phase==='out'&&msg.day===1);
      if(phase==='out'){
        if(news.open)news.close();
        if(pot.open)pot.close();
        if(hall.open)hall.close();
        const alive=players.filter(p=>!p.dead).length;
        const late=alive<=Math.max(3,players.length*.4);
        const middle=alive<=players.length*.7||msg.day>=3;
        music(msg.day===1?'weasel':late?'crusade':middle?'builder':'weasel');
      }else if(phase==='in')music('snitch');
      else if(phase==='chase')music('chase');
      else if(home||phase==='end'&&msg.run)music();
      clock.hidden=home||phase==='end';
      const timed=phase==='vote'||phase==='night'||phase==='chase';
      clock.classList.toggle('glass',!clock.hidden&&!timed);
      if(!timed)clock.textContent='';
      notice.hidden=true;
      town.hidden=false;
      el('invite').hidden=el('players').hidden=!home;
      town.classList.toggle('waiting',home);
      town.classList.toggle('chasing',phase==='chase');
      if(!previous){
        slot.append(talk);
        slot.hidden=false;
        toggle.setAttribute('aria-expanded','true');
        toggle.classList.remove('unread');
      }
      if(phase==='out'&&msg.day===1||phase==='end'){
        const line=document.createElement('div');
        line.className='round';
        line.textContent=phase==='end'?'라운드 종료':'라운드 시작';
        append(line);
      }
      lines.scrollTop=lines.scrollHeight;
    }
    if(!home&&previous){
      for(const p of players){
        if(!p.dead||previous.find(old=>old.id===p.id)?.dead)continue;
        for(const line of lines.children){
          if(line.dataset.id!==p.id)continue;
          line.className='dead';
          square.portrait(line.firstChild,p.color,true);
        }
      }
    }
    if(home){
      const roster=changed||previous.length!==players.length||players.some((p,i)=>
        p.id!==previous[i].id||p.nickname!==previous[i].nickname||p.color!==previous[i].color);
      lobby(roster);
    }
    const voting=phase==='vote';
    button.hidden=home?id!==msg.ownerId:!voting;
    button.disabled=voting&&(me.dead||!!msg.vote);
    button.className=home||!me.dead&&!msg.vote?'available':msg.vote==='skip'?'selected':'';
    el('actionText').textContent=home?'시작':'건너뛰기';
    count.hidden=!voting;
    count.textContent=Math.floor(msg.votes?.skip||0);
    start=performance.now()-msg.elapsed;
    square.update(msg,changed);
    if(changed&&phase==='end')results();
  }
  return {
    volume(value,sfx){
      sound=sfx;
      if(effects)effects.gain.value=sfx;
      volume=value;
      if(bus)bus.gain.value=value;
    },
    get active(){return !root.hidden;},
    get canTalk(){return canTalk;},
    hear(id){return canTalk&&(!nightIds||nightIds.includes(id));},
    open(value){
      code=value;
      el('secret').textContent='******';
      document.body.classList.add('inVillage');
      root.hidden=false;
      town.hidden=true;
    },
    close(){
      solo=false;
      if(hall.open)hall.close();
      if(pot.open)pot.close();
      if(news.open)news.close();
      role=digits='';
      if(test.open)test.close();
      current=null;
      for(const track of tracks.values()){
        clearTimeout(track.stop);
        track.player.pause();
        track.player.currentTime=0;
        track.gain.cancelScheduledValues(audio.currentTime);
        track.gain.value=0;
      }
      root.hidden=true;
      el('voteAddBot').hidden=true;
      document.body.classList.remove('inVillage');
      el('voiceToggle').hidden=false;
      controls(null);
      state=null;
      square.clear();
      input.value='';
      lines.replaceChildren();
    },
    receive,
    draw(now){
      if(!state||town.hidden)return;
      const elapsed=Math.max(0,now-start);
      const opening=state.phase==='out'&&state.day===1;
      if(opening&&elapsed<340)return;
      square.draw(opening?Math.max(0,elapsed-720):elapsed,now);
      if(clock.hidden||clock.classList.contains('glass'))return;
      const seconds=Math.max(0,Math.ceil(((square.duration??state.span)-elapsed)/1000));
      if(clock.textContent!==String(seconds)){
        clock.textContent=String(seconds);
        clock.style.color=seconds<=5?'#ff3030':'';
      }
    }
  };
}

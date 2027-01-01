import {createSquare,palette} from './square.js';

const labels={citizen:'시민',doctor:'의사',impostor:'임포스터'};
const phases={out:'아침',vote:'투표',verdict:'투표 결과',in:'귀가',night:'밤',dawn:'아침',end:'게임 종료'};

export function createVillage({send,leave}){
  const el=id=>document.getElementById(id);
  const root=el('village'),hall=el('hall'),town=el('town');
  const talk=el('talk'),input=talk.querySelector('input'),lines=el('lines');
  const notice=el('hallNotice'),clock=el('dayBar').querySelector('time');
  const square=createSquare(el('square'),send,()=>{if(state?.phase==='lobby')guests();});
  let state,code,start,toast,canTalk=false;
  function notify(body){
    notice.textContent=body;
    notice.hidden=false;
    clearTimeout(toast);
    toast=setTimeout(()=>notice.hidden=true,2700);
  }
  function guests(){
    const box=el('guests');
    box.replaceChildren();
    for(const p of state.players){
      const row=document.createElement('div');
      row.className='guest';
      const icon=document.createElement('canvas');
      icon.width=icon.height=88;
      square.portrait(icon,p.color);
      const name=document.createElement('span');
      name.textContent=p.nickname;
      row.append(icon,name);
      if(p.id===state.ownerId)row.insertAdjacentHTML('beforeend','<svg viewBox="0 0 40 34" aria-label="방장"><path d="M3 8L13 13 20 2 28 13 38 7 34 30H8Z" stroke="#271d20" stroke-width="3" fill="#ffce13" stroke-linejoin="round"/></svg>');
      if(p.bot&&state.ownerId===state.id)row.insertAdjacentHTML('beforeend','<button data-remove="'+p.id+'" aria-label="봇 제거">−</button>');
      box.append(row);
    }
  }
  function card(key,count){
    if(count===0)return '';
    const add=count===undefined;
    const enemy=key==='impostor';
    const name=key==='doctor'?'의사':'무작위';
    const amount=count>1?' <b>x'+count+'</b>':'';
    const title=key==='doctor'?name:(enemy?'임포스터':'시민')+' 무작위';
    return '<div class="card '+(enemy?'enemy':'')+'">'+
      '<i><i class="symbol '+(key==='doctor'?'doctor':'impostor')+'"></i></i><span>'+name+amount+'</span>'+
      '<button class="host '+(add?'plus':'minus')+'" data-key="'+key+'" data-step="'+(add?1:-1)+'" aria-label="'+title+(add?' 추가':' 제거')+'">'+(add?'+':'−')+'</button></div>';
  }
  el('available').innerHTML=card('doctor');
  function lobby(){
    const {players,settings,id,ownerId}=state;
    const {doctor,random,impostor,seconds}=settings;
    el('guestCount').textContent=players.length;
    el('roleTotal').textContent=doctor+random+impostor;
    el('seconds').textContent=seconds;
    guests();
    el('roster').innerHTML='<div class="strip"><b>'+(doctor+random)+'</b>시민<button class="host" data-key="random" data-step="1" aria-label="시민 무작위 추가">+</button></div>'+
      card('doctor',doctor)+card('random',random)+
      '<div class="strip enemy"><b>'+impostor+'</b>임포스터<button class="host" data-key="impostor" data-step="1" aria-label="임포스터 무작위 추가">+</button></div>'+
      card('impostor',impostor);
    for(const button of hall.querySelectorAll('.host')){
      button.disabled=ownerId!==id||button.dataset.do==='addBot'&&players.length===16;
    }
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
  el('voteAddBot').onclick=()=>send({type:'addBot'});
  hall.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled)return;
    const data=button.dataset;
    if(button.id==='exitHall')return leave();
    if(button.id==='reveal'){
      const label=el('secret');
      label.textContent=label.textContent===code?'******':code;
    }
    if(button.id==='copyCode'){
      try{await navigator.clipboard.writeText(code);notify('로비 코드를 복사했습니다.');}
      catch{el('secret').textContent=code;}
    }
    if(data.do)send({type:data.do});
    if(data.color)send({type:'color',color:+data.color});
    if(data.remove)send({type:'removeBot',id:data.remove});
    if(data.key)send({type:'adjust',key:data.key,step:+data.step});
  };
  const toggle=el('toggleTalk'),slot=el('talkSlot');
  toggle.onclick=()=>{
    slot.hidden=!slot.hidden;
    toggle.setAttribute('aria-expanded',String(!slot.hidden));
    toggle.textContent='채팅';
    if(!slot.hidden){lines.scrollTop=lines.scrollHeight;input.focus();}
  };
  talk.onsubmit=event=>{
    event.preventDefault();
    if(canTalk&&input.value.trim())send({type:'chat',body:input.value});
    input.value='';
  };
  function receive(msg){
    if(msg.type==='notice')return notify(msg.body);
    if(msg.type==='chat'){
      const line=document.createElement('div'),name=document.createElement('strong');
      name.textContent=msg.name;
      line.append(name,msg.body);
      lines.append(line);
      if(lines.childElementCount>100)lines.firstChild.remove();
      lines.scrollTop=lines.scrollHeight;
      if(!town.hidden&&slot.hidden)toggle.textContent='채팅 •';
      return;
    }
    const changed=state?.phase!==msg.phase;
    state=msg;
    const {phase,players,id,day,role,result}=msg;
    const me=players.find(p=>p.id===id);
    const home=phase==='lobby';
    el('voteAddBot').hidden=!home||id!==msg.ownerId;
    el('voteAddBot').disabled=players.length>=16;
    el('voteAddBot').textContent='봇 추가 ('+players.length+'/16)';
    el('personalName').disabled=!home;
    canTalk=home||phase==='vote'&&!me.dead;
    el('voiceToggle').hidden=!canTalk;
    input.disabled=!canTalk;
    if(changed){
      notice.hidden=true;
      hall.hidden=!home;
      town.hidden=home;
      slot.hidden=true;
      toggle.setAttribute('aria-expanded','false');
      toggle.textContent='채팅';
      (home?el('chatSlot'):slot).append(talk);
      lines.scrollTop=lines.scrollHeight;
    }
    if(home)return lobby();
    start=performance.now()-msg.elapsed;
    toggle.hidden=phase!=='vote';
    el('dayBar').firstElementChild.textContent=day+'일차 · '+phases[phase];
    clock.hidden=phase!=='vote'&&phase!=='night';
    el('badge').firstElementChild.className='symbol '+role;
    el('badge').lastElementChild.textContent=labels[role]+(me.dead?' · 관전':'');
    const news=el('news');
    const out=players.find(p=>p.id===result?.id);
    news.textContent=phase==='end'?result.winner+' 승리':
      phase==='verdict'?(out?out.nickname+' 님이 추방됩니다.':'추방된 사람이 없습니다.'):
      phase==='dawn'?(result.victim?result.victim+' 님이 밤사이 사망했습니다.':'모두 무사합니다.'):
      phase==='night'&&!me.dead?(role==='citizen'?'밤이 지나기를 기다리세요.':msg.action?'':role==='doctor'?'치료할 집을 선택하세요.':'공격할 집을 선택하세요.'):'';
    news.hidden=!news.textContent;
    news.classList.toggle('center',phase==='night');
    square.update(msg,changed);
  }
  return {
    get active(){return !root.hidden;},
    get canTalk(){return canTalk;},
    open(value){
      code=value;
      el('secret').textContent='******';
      document.body.classList.add('inVillage');
      root.hidden=false;
      hall.hidden=true;
      town.hidden=true;
      el('chatSlot').append(talk);
    },
    close(){
      root.hidden=true;
      el('voteAddBot').hidden=true;
      el('personalName').disabled=false;
      document.body.classList.remove('inVillage');
      el('voiceToggle').hidden=false;
      state=null;
      square.clear();
      input.value='';
      lines.replaceChildren();
    },
    receive,
    draw(now){
      if(!state||town.hidden)return;
      const elapsed=now-start;
      if(!clock.hidden){
        const time=Math.max(0,Math.ceil((state.span-elapsed)/1000))+'초';
        if(time!==clock.textContent)clock.textContent=time;
      }
      square.draw(elapsed);
    }
  };
}

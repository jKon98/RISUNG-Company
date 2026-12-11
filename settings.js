export function createSettings(env){
  const key='risungPersonalSettings',values={sfx:70,music:45};
  const overlay=document.getElementById('settingsOverlay'),effects=document.getElementById('effectsVolumeSlider'),music=document.getElementById('musicVolumeSlider');
  function save(){try{localStorage.setItem(key,JSON.stringify({...values,shirtFit:env.fit(),shirtFitVersion:env.fitVersion}));}catch{}}
  function apply(next={}){
    for(const name of ['sfx','music'])if(Number.isFinite(Number(next[name])))values[name]=Math.max(0,Math.min(100,Number(next[name])));
    effects.value=String(Math.round(values.sfx));music.value=String(Math.round(values.music));
    document.getElementById('effectsVolumeValue').textContent=Math.round(values.sfx)+'%';document.getElementById('musicVolumeValue').textContent=Math.round(values.music)+'%';
    env.apply(values.sfx/100,values.music/100);
  }
  function load(){
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'{}');
      if(saved&&typeof saved==='object'){
        const fit=saved.shirtFitVersion===env.fitVersion?saved.shirtFit:null;
        if(fit&&Number.isInteger(fit.x)&&Number.isInteger(fit.y)&&Number.isInteger(fit.w)&&Number.isInteger(fit.h)&&fit.x>=-16&&fit.y>=-12&&fit.w>=4&&fit.h>=4&&fit.x+fit.w<=85&&fit.y+fit.h<=80)env.setFit({x:fit.x,y:fit.y,w:fit.w,h:fit.h});
        apply(saved);
      }
    }catch{}
    apply();
  }
  function open(){if(!env.canOpen())return;env.stop();apply();overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');}
  function close(){env.closeFit();overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');}
  document.getElementById('settingsButton').addEventListener('click',open);document.getElementById('closeSettings').addEventListener('click',close);
  effects.addEventListener('input',()=>{apply({sfx:effects.value});save();});music.addEventListener('input',()=>{apply({music:music.value});save();});
  document.getElementById('leaveRoomButton').addEventListener('click',env.leave);document.getElementById('testMapButton').addEventListener('click',env.test);
  return {values,save,apply,load,open,close,practice(value){document.getElementById('testMapButton').textContent=value?'테스트맵 나가기':'테스트맵 가기';},get opened(){return overlay.classList.contains('open');}};
}

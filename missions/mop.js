export function createMop(ui){
  const img=ui.assets.MissionMop,m={x:350,y:190,wet:false,floor:false,water:false,stain:1,drops:[],drag:null};
  let waiting=false;
  return {
    draw(){
      const c=ui.surface();
      if(!img.complete||!img.naturalWidth)return;
      c.drawImage(img,20,229,130,143,110,338,150,148);
      c.globalAlpha=m.stain;c.drawImage(img,145,373,409,89,470,497,350,76);c.globalAlpha=1;
      const sx=m.floor?347:216;
      const draw=()=>{
        c.drawImage(img,sx,20,106,307,m.x,m.y,88,250);
        if(m.wet&&!m.floor){c.save();c.beginPath();c.rect(m.x,m.y+187,88,63);c.clip();c.filter='brightness(.68)';c.drawImage(img,sx,20,106,307,m.x,m.y,88,250);c.restore();}
      };
      if(m.water){c.save();c.beginPath();c.rect(0,0,900,355);c.clip();draw();c.restore();}else draw();
      for(const drop of m.drops)if(drop.age>=0){c.globalAlpha=Math.max(0,1-drop.age/.65);c.drawImage(img,65,138,17,28,drop.x,drop.y,13,22);}
      c.globalAlpha=1;ui.title('걸레로 바닥 청소하기',42);
    },
    down(event){
      if(waiting||m.drag||event.button!==0)return;
      const p=ui.point(event);
      if(p.x<m.x||p.x>m.x+88||p.y<m.y||p.y>m.y+250)return;
      m.drag={id:event.pointerId,holdX:p.x-m.x,holdY:p.y-m.y};ui.capture(event);
    },
    move(event){
      if(m.drag?.id!==event.pointerId)return;
      const p=ui.point(event),x=Math.max(0,Math.min(812,p.x-m.drag.holdX)),y=Math.max(45,Math.min(285,p.y-m.drag.holdY));
      const water=x+44>116&&x+44<252&&y+187<475&&y+250>355;
      if(water)m.wet=true;
      if(m.water&&!water&&m.wet)m.drops=Array.from({length:4},(_,i)=>({x:x+41,y:y+238,vy:0,age:-i*.22}));
      m.floor=m.wet&&!water&&y+250>=535;
      if(m.floor&&x+74>470&&x+14<820){
        m.stain=Math.max(0,m.stain-Math.min(30,Math.abs(x-m.x))/6000);
        if(m.stain===0&&!waiting){waiting=true;ui.submit();}
      }
      m.x=x;m.y=y;m.water=water;
    },
    up(event){if(m.drag?.id===event.pointerId)m.drag=null;},
    cancel(event){if(m.drag?.id===event.pointerId)m.drag=null;},
    tick(dt){
      for(const drop of m.drops){const age=drop.age;drop.age+=dt;if(age<0&&drop.age>=0){drop.x=m.x+41;drop.y=m.y+238;}if(drop.age>0){drop.vy+=680*dt;drop.y+=drop.vy*dt;}}
      m.drops=m.drops.filter(drop=>drop.age<.65&&drop.y<535);
    }
  };
}

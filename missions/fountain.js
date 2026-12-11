const cache=new WeakMap();
export function createFountain(ui){
  const img=ui.images.fountain;
  let coin={x:180,y:360,vx:0,vy:0},drag=null,fly=false,splash=null,waiting=false;
  function pixel(x,y){
    const pixels=cache.get(img);
    if(!pixels||x<520||x>=820||y<105||y>=459)return 0;
    const sx=Math.floor(530+(x-520)*294/300),sy=Math.floor(84+(y-105)*347/354),i=(sy*img.naturalWidth+sx)*4;
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(r===0&&g===162&&b===232&&pixels[i+3]>200)return 1;
    return r===82&&g===82&&b===82&&pixels[i+3]>200?2:0;
  }
  return {
    draw(now){
      const c=ui.surface();
      if(!img.complete||!img.naturalWidth)return;
      if(!cache.has(img)){
        const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
        const paint=canvas.getContext('2d');paint.drawImage(img,0,0);cache.set(img,paint.getImageData(0,0,canvas.width,canvas.height).data);
      }
      c.drawImage(img,530,84,294,347,520,105,300,354);
      if(!splash)c.drawImage(img,159,314,39,34,coin.x-19.5,coin.y-17,39,34);
      if(splash){const t=(now-splash.at)/650;c.save();c.globalAlpha=Math.max(0,1-t);c.drawImage(img,152,180,47,82,splash.x-24,splash.y-65,48,82);c.restore();}
      ui.title('분수대에 동전 던지기',58);
    },
    down(event){
      const p=ui.point(event);
      if(waiting||fly||splash||drag||event.button!==0||Math.hypot(p.x-coin.x,p.y-coin.y)>29)return;
      drag={id:event.pointerId,holdX:p.x-coin.x,holdY:p.y-coin.y,...p,t:performance.now(),vx:0,vy:0};ui.capture(event);
    },
    move(event){
      if(drag?.id!==event.pointerId)return;
      const p=ui.point(event),now=performance.now(),dt=Math.max(.016,(now-drag.t)/1000),x=Math.max(45,Math.min(340,p.x-drag.holdX)),y=Math.max(80,Math.min(520,p.y-drag.holdY));
      drag.vx=(x-drag.x)/dt;drag.vy=(y-drag.y)/dt;drag.x=x;drag.y=y;drag.t=now;coin.x=x;coin.y=y;
    },
    up(event){
      if(drag?.id!==event.pointerId)return;
      const p=ui.point(event),age=performance.now()-drag.t;
      coin.x=Math.max(45,Math.min(340,p.x-drag.holdX));coin.y=Math.max(80,Math.min(520,p.y-drag.holdY));
      coin.vx=Math.max(-1250,Math.min(1250,drag.vx*Math.max(0,1-age/140)));coin.vy=Math.max(-1250,Math.min(1250,drag.vy*Math.max(0,1-age/140)));
      coin.at=performance.now();fly=Math.hypot(coin.vx,coin.vy)>260;
      if(!fly)coin={x:180,y:360,vx:0,vy:0};
      drag=null;
    },
    cancel(event){if(drag?.id===event.pointerId){drag=null;coin={x:180,y:360,vx:0,vy:0};}},
    tick(dt,now){
      if(fly){
        const steps=Math.max(1,Math.ceil(Math.hypot(coin.vx,coin.vy)*dt/6)),step=dt/steps;
        for(let i=0;i<steps;i++){
          coin.vy+=850*step;
          const nx=coin.x+coin.vx*step,ny=coin.y+coin.vy*step;
          if(pixel(nx,ny+8)===1||pixel(nx,ny)===1){fly=false;splash={x:nx,y:ny,at:now};ui.sound('water');break;}
          if(pixel(nx,ny+Math.sign(coin.vy)*8)===2){coin.vy*=-.58;coin.vx*=.82;}
          else if(pixel(nx+Math.sign(coin.vx)*12,ny)===2)coin.vx*=-.58;
          else{coin.x=nx;coin.y=ny;}
        }
        if(coin.y>560||coin.x<0||coin.x>900||now-coin.at>3800){fly=false;coin={x:180,y:360,vx:0,vy:0};}
      }
      if(splash&&now-splash.at>480&&!waiting){waiting=true;ui.submit();}
    }
  };
}

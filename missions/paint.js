const parts=[[500,445,222,126],[258,445,224,126],[16,447,180,123]];
export function createPaint(ui){
  const drawing=ui.type==='draw',board=ui.images.board,canvasArt=ui.images.canvas,part=parts[ui.index];
  let stage=drawing?0:1,drag=null,pull=0,angle=0,x=450,y=190,bagAt=0,fromX=450,fromY=190,waiting=false;
  let art=null,mask=null,count=0,percent=0,color='#e62735',slide=null,slideAt=0;
  function newCanvas(){art=document.createElement('canvas');art.width=397;art.height=255;const c=art.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,397,255);mask=new Uint8Array(397*255);count=0;percent=0;}
  if(drawing){ui.gallery.length=0;newCanvas();}
  function stroke(px,py,fromX,fromY){
    const c=art.getContext('2d'),dx=px-fromX,dy=py-fromY,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
    c.strokeStyle=color;c.fillStyle=color;c.lineWidth=15;c.lineCap='round';
    if(dx||dy){c.beginPath();c.moveTo(fromX,fromY);c.lineTo(px,py);c.stroke();}else{c.beginPath();c.arc(px,py,7.5,0,Math.PI*2);c.fill();}
    for(let i=0;i<=steps;i++){
      const ax=Math.round(fromX+dx*i/steps),ay=Math.round(fromY+dy*i/steps);
      for(let oy=-8;oy<=8;oy++)for(let ox=-8;ox<=8;ox++){
        if(ox*ox+oy*oy>56)continue;
        const cx=ax+ox,cy=ay+oy;
        if(cx<0||cy<0||cx>=397||cy>=255)continue;
        const pos=cy*397+cx;
        if(!mask[pos]){mask[pos]=1;count++;}
      }
    }
    percent=Math.min(100,count/(397*255*.32)*100);
    if(percent>=100){slide=art;slideAt=performance.now();art=null;drag=null;}
  }
  function studio(c,now){
    const index=ui.gallery.length;
    if(canvasArt.complete&&canvasArt.naturalWidth)c.drawImage(canvasArt,0,0,316,236,161,69,586,438);
    for(let i=0;i<index;i++){
      const img=ui.gallery[i];c.fillStyle='#74563a';c.fillRect(16,140+i*118,142,94);
      const scale=Math.min(134/img.width,86/img.height);c.drawImage(img,20,144+i*118,img.width*scale,img.height*scale);
    }
    if(art)c.drawImage(art,222,210,397,255);
    if(slide){
      const t=Math.min(1,(now-slideAt)/550),ease=t*t*(3-2*t),w=397+(134-397)*ease,h=255+(86-255)*ease;
      c.fillStyle='#74563a';c.fillRect(218+(16-218)*ease,206+(140+index*118-206)*ease,w+8,h+8);
      c.drawImage(slide,222+(20-222)*ease,210+(144+index*118-210)*ease,w,h);
    }
    ui.title('가짜 그림을 그리세요 ('+Math.min(index+1,3)+'/3)',38);
    c.fillStyle='#393939';c.fillRect(220,535,410,18);c.fillStyle='#f4df36';c.fillRect(220,535,410*percent/100,18);
    c.fillStyle='#fff';c.font='bold 18px system-ui';c.textAlign='center';c.fillText(Math.floor(percent)+'%',425,525);
  }
  function position(p){const cos=Math.cos(angle),sin=Math.sin(angle);x=p.x-(drag.holdX*cos-drag.holdY*sin);y=p.y-(drag.holdX*sin+drag.holdY*cos);}
  return {
    draw(now){
      const c=ui.surface();
      if(drawing){studio(c,now);return;}
      if(!board.complete||!board.naturalWidth)return;
      c.drawImage(board,14,7,592,340,150,45,600,340);c.fillStyle='rgba(20,20,20,.4)';c.fillRect(360,135,180,110);
      if(stage>=5){
        if(stage===6)c.drawImage(ui.gallery[ui.index],360,135,180,110);
        else c.drawImage(ui.gallery[ui.index],drag?drag.x-drag.holdX:370,drag?drag.y-drag.holdY:420,160,102);
        ui.title('그림을 바꿔치기하세요 ('+(ui.index+1)+'/3)',34);return;
      }
      c.drawImage(board,645,208,230,170,700,392,175,145);
      const w=180,h=w*part[3]/part[2];
      if(stage===1){c.save();c.translate(450,135);c.rotate(angle);c.drawImage(board,...part,-w/2,0,w,h);c.restore();c.fillStyle='#262626';c.beginPath();c.arc(450,135,4,0,Math.PI*2);c.fill();}
      if(stage===2){c.save();c.translate(x,y);c.rotate(angle);c.drawImage(board,...part,-w/2,-h/2,w,h);c.restore();}
      if(stage===3){
        const t=Math.min(1,(now-bagAt)/500),ease=t*t*(3-2*t);
        c.save();c.globalAlpha=1-ease;c.translate(fromX+(775-fromX)*ease,fromY+(460-fromY)*ease);c.rotate(angle+ease*.7);c.scale(1-ease*.9,1-ease*.9);c.drawImage(board,...part,-w/2,-h/2,w,h);c.restore();
        c.save();c.globalAlpha=ease;c.drawImage(board,645,208,230,170,700,392,175,145);c.restore();
      }
      if(stage<3)ui.title('그림을 훔치세요',34);
    },
    down(event){
      if(waiting||drag||event.button!==0)return;
      const p=ui.point(event);
      if(drawing){
        if(p.x>=638&&p.x<=730&&p.y>=245&&p.y<=479){const py=(p.y-69)*236/438,i=py<120?0:py<140?1:py<160?2:py<182?3:py<205?4:5;color=['#f1253b','#a30030','#ff7620','#f5e600','#13b66d','#21a9e4'][i];return;}
        if(slide||!art||p.x<222||p.x>619||p.y<210||p.y>465)return;
        drag={id:event.pointerId,lastX:p.x-222,lastY:p.y-210};ui.capture(event);stroke(drag.lastX,drag.lastY,drag.lastX,drag.lastY);return;
      }
      if(stage===5){
        if(p.x<370||p.x>530||p.y<420||p.y>522)return;
        drag={id:event.pointerId,...p,holdX:p.x-370,holdY:p.y-420};ui.capture(event);return;
      }
      const cos=Math.cos(angle),sin=Math.sin(angle),dx=p.x-(stage===1?450:x),dy=p.y-(stage===1?135:y),localX=dx*cos+dy*sin,localY=-dx*sin+dy*cos,h=180*part[3]/part[2];
      if(stage===1?(Math.abs(localX)>90||localY<0||localY>h):stage!==2||Math.abs(localX)>90||Math.abs(localY)>h/2)return;
      drag={id:event.pointerId,...p,holdX:localX,holdY:localY};ui.capture(event);
    },
    move(event){
      if(drag?.id!==event.pointerId)return;
      const p=ui.point(event);
      if(drawing){
        if(!art)return;
        const px=Math.max(0,Math.min(397,p.x-222)),py=Math.max(0,Math.min(255,p.y-210)),lastX=drag.lastX,lastY=drag.lastY;
        drag.lastX=px;drag.lastY=py;stroke(px,py,lastX,lastY);return;
      }
      Object.assign(drag,p);
      if(stage===2)position(p);
    },
    up(event){
      if(drag?.id!==event.pointerId)return;
      const p=ui.point(event);
      if(drawing){if(art)stroke(Math.max(0,Math.min(397,p.x-222)),Math.max(0,Math.min(255,p.y-210)),drag.lastX,drag.lastY);drag=null;return;}
      if(stage===5){
        const cx=p.x-drag.holdX+80,cy=p.y-drag.holdY+51;
        if(cx>=350&&cx<=550&&cy>=130&&cy<=265){stage=6;waiting=true;ui.submit();}
      }else if(stage===2){
        position(p);
        if(p.x>=700&&p.x<=875&&p.y>=392&&p.y<=550){waiting=true;stage=3;bagAt=performance.now();fromX=x;fromY=y;}
      }
      drag=null;
    },
    cancel(event){if(drag?.id===event.pointerId)drag=null;},
    tick(dt,now){
      if(drawing){
        if(slide&&now-slideAt>=550){
          ui.gallery.push(slide);slide=null;ui.update();
          if(ui.gallery.length===3){waiting=true;percent=100;ui.submit();}else newCanvas();
        }
        return;
      }
      if(stage===1){
        if(drag){
          angle=Math.max(-1.15,Math.min(1.15,Math.atan2(drag.y-135,drag.x-450)-Math.PI/2));pull=Math.hypot(drag.x-450,drag.y-135)>125?pull+dt:Math.max(0,pull-dt*2);
          if(pull>.28){stage=2;ui.removed.add(ui.index);drag.holdY-=180*part[3]/part[2]/2;position(drag);}
        }else pull=Math.max(0,pull-dt*2);
      }else if(stage===3&&now-bagAt>=500){stage=5;waiting=false;}
    },
    close(){if(!ui.done.has(ui.id))ui.removed.delete(ui.index);}
  };
}

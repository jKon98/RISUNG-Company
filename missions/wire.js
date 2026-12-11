export function createWire(ui){
  const img=ui.images.wire,left=[132,226,334,427],right=[118,225,339,442];
  const colors=['#f12b37','#238aff','#ffe025','#42df56'];
  for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[colors[i],colors[j]]=[colors[j],colors[i]];}
  const order=[...colors];
  do{for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}}while(order.every((color,i)=>color===colors[i]));
  const links=[-1,-1,-1,-1];
  let drag=null,screen=null,waiting=false;
  function color(){
    if(!img.complete||!img.naturalWidth||screen)return;
    screen=document.createElement('canvas');screen.width=img.naturalWidth;screen.height=img.naturalHeight;
    const c=screen.getContext('2d');c.drawImage(img,0,0);
    const image=c.getImageData(0,0,screen.width,screen.height),data=image.data,rows=[[99,184,289,376],[90,179,288,384]];
    for(let y=0;y<screen.height;y++)for(let x=0;x<screen.width;x++){
      const i=(y*screen.width+x)*4;
      if(data[i+3]<180||data[i]<235||data[i+1]<235||data[i+2]<235)continue;
      const side=x<170?0:x>400?1:-1;
      if(side<0)continue;
      const row=rows[side].findIndex(top=>y>=top&&y<top+58);
      if(row<0)continue;
      const value=side===0?colors[row]:order[row];
      data[i]=parseInt(value.slice(1,3),16);data[i+1]=parseInt(value.slice(3,5),16);data[i+2]=parseInt(value.slice(5,7),16);
    }
    c.putImageData(image,0,0);
  }
  return {
    draw(){
      const c=ui.surface();
      if(!img.complete||!img.naturalWidth)return;
      color();c.drawImage(screen||img,0,0,900,600);c.lineWidth=13;c.lineCap='round';c.lineJoin='round';
      for(let i=0;i<4;i++)if(links[i]>=0){c.strokeStyle=colors[i];c.beginPath();c.moveTo(143,left[i]);c.bezierCurveTo(260,left[i],365,right[links[i]],477,right[links[i]]);c.stroke();}
      if(drag){c.strokeStyle=colors[drag.i];c.beginPath();c.moveTo(143,left[drag.i]);c.lineTo(drag.x,drag.y);c.stroke();}
      ui.title('배선 연결하기 ('+Math.min(4,links.filter(i=>i>=0).length+1)+'/4)',35);
    },
    down(event){
      if(waiting||drag||event.button!==0)return;
      const p=ui.point(event),i=left.findIndex(y=>Math.abs(p.x-143)<30&&Math.abs(p.y-y)<35);
      if(i<0||links[i]>=0)return;
      drag={id:event.pointerId,i,...p};ui.capture(event);
    },
    move(event){if(drag?.id===event.pointerId)Object.assign(drag,ui.point(event));},
    up(event){
      if(drag?.id!==event.pointerId)return;
      const p=ui.point(event),target=right.findIndex(y=>Math.abs(p.x-477)<35&&Math.abs(p.y-y)<38),i=drag.i;
      if(target>=0&&links[i]<0&&colors[i]===order[target]){
        links[i]=target;ui.sound('wire');
        if(links.every(n=>n>=0)){waiting=true;ui.submit();}
      }
      drag=null;
    },
    cancel(event){if(drag?.id===event.pointerId)drag=null;}
  };
}

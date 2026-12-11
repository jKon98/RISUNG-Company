export function segmentDistance(x,y,ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  }

export function wallCross(ax,ay,bx,by,[x,y,endX,endY]){
    if(x===endX){
      if((ax<x)===(bx<x))return false;
      const point=ay+(by-ay)*(x-ax)/(bx-ax);
      return point>=y&&point<=endY;
    }
    if((ay<y)===(by<y))return false;
    const point=ax+(bx-ax)*(y-ay)/(by-ay);
    return point>=x&&point<=endX;
  }

export function pointVisible(sight,x,y){
    const points=sight.points;let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    }
    return inside;
  }

export function rectView(sight,left,top,right,bottom){
    const points=sight.points;
    let corners=0,cross=false;
    for(const [x,y] of [[left,top],[right,top],[right,bottom],[left,bottom]])if(pointVisible(sight,x,y))corners++;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if(wallCross(a.x,a.y,b.x,b.y,[left,top,right,top])||wallCross(a.x,a.y,b.x,b.y,[right,top,right,bottom])||wallCross(a.x,a.y,b.x,b.y,[left,bottom,right,bottom])||wallCross(a.x,a.y,b.x,b.y,[left,top,left,bottom])){cross=true;break;}
    }
    const vertex=points.some(p=>p.x>=left&&p.x<=right&&p.y>=top&&p.y<=bottom);
    return corners===4&&!cross&&!vertex?2:corners||cross||vertex?1:0;
  }

export function bodyView(sight,peer,spriteWidth,spriteHeight){
    const x=Number.isFinite(peer.renderX)?peer.renderX:peer.x,y=Number.isFinite(peer.renderY)?peer.renderY:peer.y;
    const cuts=[],points=sight.points,path=new Path2D();
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a.y>y-1)!==(b.y>y-1))cuts.push(a.x+(y-1-a.y)*(b.x-a.x)/(b.y-a.y));
    }
    cuts.sort((a,b)=>a-b);
    let visible=false;
    for(let i=0;i+1<cuts.length;i+=2){
      const left=Math.max(x-spriteWidth/2-4,cuts[i]),right=Math.min(x+spriteWidth/2+4,cuts[i+1]);
      if(right>left){path.rect(left,y-spriteHeight-64,right-left,spriteHeight+80);visible=true;}
    }
    return visible?path:null;
  }

export function drawItems(ctx,items,sight,env){
    items.sort((a,b)=>(a.upper?0:a.back?1:2)-(b.upper?0:b.back?1:2)||a.y-b.y||(a.order||0)-(b.order||0));
    if(sight){
      ctx.save();ctx.fillStyle='rgba(0,0,0,.58)';ctx.fill(sight.shadow,'evenodd');ctx.restore();
    }
    for(const item of items){
      if(!sight||item.local){item.draw();continue;}
      if(item.peer){
        const path=bodyView(sight,item.peer,env.width,env.height);
        if(path){
          ctx.save();ctx.clip(path);item.draw();ctx.restore();
          const peer=item.peer;
          env.name(peer);
        }
        continue;
      }
      if(item.sight){ctx.save();ctx.clip(sight.path);item.draw();ctx.restore();continue;}
      let lit=item.lit;
      if(item.edge)lit=env.wallVisible(item.edge.line);
      else if(item.window){
        const p=item.window,m=p.mount,t=env.tile,line=m.side==='north'||m.side==='south'?[m.x,m.y+(m.side==='south'?t:0),m.x+t,m.y+(m.side==='south'?t:0)]:[m.x+(m.side==='east'?t:0),m.y,m.x+(m.side==='east'?t:0),m.y+t];
        lit=env.wallVisible(line);
      }
      item.draw(!lit);
    }
}


'use client';
import { useEffect, useRef, useState } from 'react';
import { GameState } from '@/types/game';
import { assets } from '@/engine/AssetManager';
import { advance } from '@/engine/gameLoop';
import { Camera, iso, render, TILE } from '@/engine/renderer';

export default function GameCanvas({ state, onTile, onUpdate, canvasRef, upgradeMode }: {
  upgradeMode: boolean;
  state: React.MutableRefObject<GameState>;
  onTile: (x:number,y:number)=>void;
  onUpdate: ()=>void;
  canvasRef: React.RefObject<HTMLCanvasElement|null>;
}) {
  const camera = useRef<Camera>({x:0,y:0,zoom:.8});
  const target = useRef<Camera>({x:0,y:0,zoom:.8});
  const callbacks = useRef({onTile,onUpdate});
  callbacks.current = {onTile,onUpdate};
  const [hover,setHover] = useState<{x:number;y:number;label:string}|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [retry,setRetry] = useState(0);
  const pointers = useRef(new Map<number,{x:number;y:number}>());
  const drag = useRef<{x:number;y:number;startX:number;startY:number;moved:boolean}|null>(null);
  const pinch = useRef<{distance:number;zoom:number;midX:number;midY:number}|null>(null);

  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas)return;
    const ctx=canvas.getContext('2d');
    if(!ctx){setError('Trình duyệt không hỗ trợ Canvas 2D.');setLoading(false);return;}
    let cancelled=false, frame=0, last=0, lastUI=0;
    setLoading(true); setError('');
    const loop=(now:number)=>{
      if(cancelled)return;
      const r=canvas.getBoundingClientRect(), d=Math.min(window.devicePixelRatio||1,2);
      if(canvas.width!==Math.round(r.width*d)||canvas.height!==Math.round(r.height*d)){
        canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);
      }
      const current=camera.current, goal=target.current;
      current.x+=(goal.x-current.x)*.18;current.y+=(goal.y-current.y)*.18;current.zoom+=(goal.zoom-current.zoom)*.18;
      if(Math.abs(goal.x-current.x)<.05)current.x=goal.x;
      if(Math.abs(goal.y-current.y)<.05)current.y=goal.y;
      if(Math.abs(goal.zoom-current.zoom)<.0002)current.zoom=goal.zoom;
      ctx.setTransform(d,0,0,d,0,0);
      if(last)advance(state.current,(now-last)/1000);
      last=now;render(ctx,state.current,r.width,r.height,current,now);
      if(now-lastUI>500){callbacks.current.onUpdate();lastUI=now;}
      frame=requestAnimationFrame(loop);
    };
    // Chỉ bắt đầu vòng lặp sau khi toàn bộ atlas PNG đã tải thành công.
    assets.preload().then(()=>{
      if(cancelled)return;
      setLoading(false);frame=requestAnimationFrame(loop);
    }).catch((reason:unknown)=>{
      if(cancelled)return;
      setLoading(false);setError(reason instanceof Error?reason.message:'Không tải được hình ảnh.');
    });
    return()=>{cancelled=true;cancelAnimationFrame(frame);};
  },[state,canvasRef,retry]);

  const buildingAt=(sx:number,sy:number)=>[...state.current.buildings].sort((a,b)=>(b.x+b.y)-(a.x+a.y)).find(b=>{
    if(!['Nhà ở','Chuồng gà','Chuồng gia súc','Ao cá'].includes(b.kind))return false;
    const p=iso(b.x,b.y), width=b.kind==='Ao cá'?95:112, height=b.kind==='Ao cá'?70:112;
    return Math.abs(sx-p.x)<=width/2 && sy>=p.y+35-height && sy<=p.y+35;
  });
  const startPinch=()=>{
    const points=[...pointers.current.values()];
    if(points.length!==2)return;
    pinch.current={distance:Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y),
      zoom:target.current.zoom,midX:(points[0].x+points[1].x)/2,midY:(points[0].y+points[1].y)/2};
    if(drag.current)drag.current.moved=true;
  };
  return <>
    <canvas ref={canvasRef} className="absolute inset-0 h-full w-full canvas-wrap"
      onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(pointers.current.size===1)drag.current={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
        if(pointers.current.size===2)startPinch();
      }}
      onPointerMove={e=>{
        if(!pointers.current.has(e.pointerId)) {
          const r=e.currentTarget.getBoundingClientRect(),cam=camera.current;
          const sx=(e.clientX-r.left-r.width/2-cam.x)/cam.zoom;
          const sy=(e.clientY-r.top-r.height*.16-cam.y)/cam.zoom-TILE/2;
          const x=Math.round((sx/TILE+sy/(TILE*.5))/2),y=Math.round((sy/(TILE*.5)-sx/TILE)/2);
          const g=state.current, b=buildingAt(sx,sy+TILE/2) ?? g.buildings.find(b=>b.x===x&&b.y===y);
          const plot=x>=5&&x<11&&y>=5&&y<11?g.plots[(y-5)*6+x-5]:null;
          const label=b && ['Nhà ở','Chuồng gà','Chuồng gia súc','Ao cá'].includes(b.kind) ? b.kind+' · Level '+(b.level ?? 1) : plot ? 'Ruộng vườn · Level '+(plot.level ?? 1) : '';
          setHover(label?{x:e.clientX-r.left,y:e.clientY-r.top,label}:null);
          return;
        }
        setHover(null);
        pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(pointers.current.size===2&&pinch.current){
          const points=[...pointers.current.values()];
          const distance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
          const midX=(points[0].x+points[1].x)/2,midY=(points[0].y+points[1].y)/2;
          target.current.zoom=Math.max(.45,Math.min(1.5,pinch.current.zoom*distance/Math.max(1,pinch.current.distance)));
          target.current.x+=midX-pinch.current.midX;target.current.y+=midY-pinch.current.midY;
          pinch.current.midX=midX;pinch.current.midY=midY;
          return;
        }
        if(!drag.current)return;
        const d=drag.current;
        target.current.x+=e.clientX-d.x;target.current.y+=e.clientY-d.y;
        d.x=e.clientX;d.y=e.clientY;
        if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>5)d.moved=true;
      }}
      onPointerUp={e=>{
        const d=drag.current,wasPinching=!!pinch.current;
        pointers.current.delete(e.pointerId);
        if(pointers.current.size<2)pinch.current=null;
        if(pointers.current.size>0){if(d)d.moved=true;return;}
        drag.current=null;
        if(!d||d.moved||wasPinching||loading||error)return;
        const r=e.currentTarget.getBoundingClientRect(),cam=camera.current;
        const sx=(e.clientX-r.left-r.width/2-cam.x)/cam.zoom;
        const sy=(e.clientY-r.top-r.height*.16-cam.y)/cam.zoom-TILE/2;
        const b=upgradeMode?buildingAt(sx,sy+TILE/2):undefined;
        callbacks.current.onTile(b?.x ?? Math.round((sx/TILE+sy/(TILE*.5))/2),b?.y ?? Math.round((sy/(TILE*.5)-sx/TILE)/2));
      }}
      onPointerLeave={()=>setHover(null)}
      onPointerCancel={e=>{pointers.current.delete(e.pointerId);drag.current=null;pinch.current=null;}}
      onWheel={e=>{target.current.zoom=Math.max(.45,Math.min(1.5,target.current.zoom-e.deltaY*.001));}}
      aria-label="Bản đồ điền trang tương tác"/>
    {hover&&!loading&&!error&&<div className="pointer-events-none absolute z-20 rounded-lg bg-[#435c40]/95 px-3 py-2 text-xs font-semibold text-white shadow" style={{left:Math.min(hover.x+12,(canvasRef.current?.clientWidth ?? 200)-160),top:Math.max(8,hover.y-35)}}>{hover.label}</div>}
    {(loading||error)&&<div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#e9eddd]/95 text-center text-sm text-[#53684e]" role="status">
      {loading?'Đang tải hình ảnh điền trang...':error}
      {error&&<button className="rounded-lg bg-[#718f68] px-4 py-2 text-white" onClick={()=>setRetry(v=>v+1)}>Thử tải lại</button>}
    </div>}
  </>;
}

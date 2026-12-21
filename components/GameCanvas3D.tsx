'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GameState,BuildingKind} from '@/types/game';
import {advance} from '@/engine/gameLoop';

type Props={state:React.MutableRefObject<GameState>;onTile:(x:number,y:number)=>void;onUpdate:()=>void;canvasRef:React.RefObject<HTMLCanvasElement|null>;upgradeMode:boolean};
const colors={grass:0x9acb70, soil:0x9a6040, wet:0x76503a, wood:0x9d6a43, roof:0xcd7654, leaf:0x6d9b5c};
export default function GameCanvas3D({state,onTile,onUpdate,canvasRef}:Props){
  const callbacks=useRef({onTile,onUpdate});callbacks.current={onTile,onUpdate};
  const [hover,setHover]=useState<{x:number;y:number;label:string}|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});}
    catch{setError('Trình duyệt không hỗ trợ WebGL để hiển thị bản đồ 3D.');return;}
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xdaf1df);scene.fog=new THREE.Fog(0xdaf1df,35,80);
    const camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,120);let zoom=1;
    const center=new THREE.Vector3(6.5,0,6.5);camera.position.set(23,25,26);camera.lookAt(center);
    scene.add(new THREE.HemisphereLight(0xfff9df,0x92a992,2));
    const sun=new THREE.DirectionalLight(0xfff1cc,2.2);sun.position.set(-8,25,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;sun.shadow.camera.top=18;sun.shadow.camera.bottom=-18;scene.add(sun);
    const world=new THREE.Group();scene.add(world);
    const staticObjects=new THREE.Group();const dynamic=new THREE.Group();world.add(staticObjects,dynamic);
    const mats=new Map<number,THREE.MeshStandardMaterial>();
    const mat=(color:number)=>{let m=mats.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.85});mats.set(color,m)}return m};
    const geometries:THREE.BufferGeometry[]=[];
    const mesh=(parent:THREE.Object3D,g:THREE.BufferGeometry,color:number,x:number,y:number,z:number)=>{geometries.push(g);const m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
    const box=(parent:THREE.Object3D,w:number,h:number,d:number,color:number,x:number,y:number,z:number)=>mesh(parent,new THREE.BoxGeometry(w,h,d),color,x,y,z);
    const sphere=(parent:THREE.Object3D,r:number,color:number,x:number,y:number,z:number)=>mesh(parent,new THREE.SphereGeometry(r,8,6),color,x,y,z);
    box(staticObjects,14,.8,14,0x809c76,6.5,-.48,6.5);
    const water=box(staticObjects,60,.1,60,0x9ccac0,6.5,-1.25,6.5);water.receiveShadow=true;
    for(let i=0;i<=14;i++){
      for(const [x,z] of [[i-.5,-.5],[i-.5,13.5],[-.5,i-.5],[13.5,i-.5]])box(staticObjects,.09,.65,.09,colors.wood,x,.3,z);
      if(i<14){for(const h of [.23,.48]){for(const z of [-.5,13.5])box(staticObjects,1,.07,.07,0xc4955d,i,h,z);for(const x of [-.5,13.5])box(staticObjects,.07,.07,1,0xc4955d,x,h,i);}}
    }
    const tiles:THREE.Mesh[]=[];
    for(let z=0;z<14;z++)for(let x=0;x<14;x++){
      const farm=x>=5&&x<11&&z>=5&&z<11;
      const tile=box(staticObjects,.99,.08,.99,farm?colors.soil:colors.grass,x,.015,z);tile.userData={x,y:z};tiles.push(tile);
    }
    function tree(parent:THREE.Object3D,x:number,z:number,flower=false){box(parent,.18,.75,.18,0x79533a,x,.42,z);sphere(parent,.5,flower?0xe9a5ae:colors.leaf,x,.95,z);sphere(parent,.35,flower?0xf4b9bd:0x83ac61,x+.27,1.03,z);sphere(parent,.33,flower?0xf4b9bd:0x83ac61,x-.27,1.02,z);}
    function building(parent:THREE.Object3D,kind:BuildingKind,x:number,z:number){
      if(kind==='Cây đào'){tree(parent,x,z,true);return}
      if(kind==='Ao cá'){const pond=mesh(parent,new THREE.CylinderGeometry(.48,.48,.09,20),0x66bfc5,x,.11,z);pond.receiveShadow=true;return}
      if(kind==='Hàng rào'){box(parent,.9,.12,.1,colors.wood,x,.4,z);box(parent,.1,.65,.1,colors.wood,x-.38,.32,z);box(parent,.1,.65,.1,colors.wood,x+.38,.32,z);return}
      if(kind==='Đèn lồng'||kind==='Bếp lửa'){box(parent,.15,.55,.15,colors.wood,x,.3,z);sphere(parent,.18,0xffbf55,x,.68,z);return}
      const isHouse=kind==='Nhà ở',isCoop=kind==='Chuồng gà';
      box(parent,.78,.7,.72,isHouse?0xf2d5a3:0xc88f65,x,.4,z);
      const roof=mesh(parent,new THREE.ConeGeometry(.68,.46,4),isHouse?colors.roof:0x9d6554,x,.98,z);roof.rotation.y=Math.PI/4;
      box(parent,.2,.35,.035,0x79533a,x,.24,z+.37);
      if(!isCoop){box(parent,.18,.18,.04,0x91c4c0,x-.24,.52,z+.38);box(parent,.18,.18,.04,0x91c4c0,x+.24,.52,z+.38)}
    }
    const signature=()=>JSON.stringify([state.current.buildings.map(b=>[b.id,b.kind,b.x,b.y,b.rotation,b.level]),state.current.plots.map(p=>[p.crop,p.watered,Math.floor(p.growth/25)]),state.current.citizens.map(c=>[c.id,c.role])]);
    let previous='';
    function rebuild(){
      while(dynamic.children.length){const o=dynamic.children[0];dynamic.remove(o);o.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const i=geometries.indexOf(obj.geometry);if(i>=0)geometries.splice(i,1)}})}
      const g=state.current;building(dynamic,'Nhà ở',4,3);
      for(const b of g.buildings){const group=new THREE.Group();group.userData.tile={x:b.x,y:b.y};dynamic.add(group);building(group,b.kind,b.x,b.y)}
      for(const [x,z] of [[1,2],[2,1],[12,2],[13,4],[1,10],[12,11],[3,13],[13,12]])tree(dynamic,x,z);
      g.plots.forEach((p,i)=>{const x=5+i%6,z=5+Math.floor(i/6);const tile=tiles[z*14+x];tile.material=mat(p.watered?colors.wet:colors.soil);if(p.growth>2){const size=.1+Math.min(p.growth,100)*.0025;for(const [dx,dz] of [[-.17,0],[.14,.12],[0,-.15]]){const stalk=mesh(dynamic,new THREE.ConeGeometry(size*.45,size*1.5,5),p.growth>=75?0xdcb75a:0x74a75c,x+dx,size*.75+.08,z+dz);stalk.castShadow=true}}});
      for(const c of g.citizens){const group=new THREE.Group();group.userData.citizen=c.id;dynamic.add(group);sphere(group,.14,0xf3c6a0,0,.55,0);box(group,.24,.28,.16,0x628fab,0,.34,0);sphere(group,.17,0xc89752,0,.69,0);}
    }
    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let last=0,lastUI=0,frame=0;
    const loop=(t:number)=>{const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height){frame=requestAnimationFrame(loop);return}if(canvas.width!==Math.round(rect.width*renderer.getPixelRatio())||canvas.height!==Math.round(rect.height*renderer.getPixelRatio()))renderer.setSize(rect.width,rect.height,false);const aspect=rect.width/rect.height;camera.left=-10*aspect/zoom;camera.right=10*aspect/zoom;camera.top=10/zoom;camera.bottom=-10/zoom;camera.updateProjectionMatrix();if(last)advance(state.current,(t-last)/1000);last=t;const next=signature();if(next!==previous){rebuild();previous=next}for(const obj of dynamic.children){if(obj.userData.citizen){const citizen=state.current.citizens.find(c=>c.id===obj.userData.citizen);if(citizen)obj.position.set(citizen.x,0,citizen.y)}}renderer.render(scene,camera);if(t-lastUI>500){callbacks.current.onUpdate();lastUI=t}frame=requestAnimationFrame(loop)};
    frame=requestAnimationFrame(loop);
    const hit=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);for(const intersection of ray.intersectObjects([dynamic,...tiles],true)){let obj:THREE.Object3D|null=intersection.object;while(obj&&obj!==scene){if(obj.userData.tile)return obj.userData.tile as {x:number;y:number};if(typeof obj.userData.x==='number')return obj.userData as {x:number;y:number};obj=obj.parent}}return undefined};
    let drag:{x:number;y:number;lastX:number;lastY:number;moved:boolean}|null=null;
    const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false}};
    const move=(e:PointerEvent)=>{if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY,scale=20/(canvas.clientHeight*zoom);const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0);const forward=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1);forward.y=0;forward.normalize();const delta=right.multiplyScalar(-dx*scale).add(forward.multiplyScalar(dy*scale));camera.position.add(delta);center.add(delta);camera.lookAt(center)}drag.lastX=e.clientX;drag.lastY=e.clientY;return}const pos=hit(e);if(!pos){setHover(null);return}const g=state.current,b=g.buildings.find(b=>b.x===pos.x&&b.y===pos.y),p=pos.x>=5&&pos.x<11&&pos.y>=5&&pos.y<11?g.plots[(pos.y-5)*6+pos.x-5]:null;const label=b&&['Nhà ở','Chuồng gà','Chuồng gia súc','Ao cá'].includes(b.kind)?b.kind+' · Level '+(b.level??1):p?'Ruộng vườn · Level '+(p.level??1):'';const r=canvas.getBoundingClientRect();setHover(label?{x:e.clientX-r.left,y:e.clientY-r.top,label}:null)};
    const up=(e:PointerEvent)=>{if(drag&&!drag.moved){const pos=hit(e);if(pos)callbacks.current.onTile(pos.x,pos.y)}drag=null};
    const wheel=(e:WheelEvent)=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom-e.deltaY*.001,.6,2)};
    const leave=()=>setHover(null);canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',leave);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('wheel',wheel,{passive:false});
    return()=>{cancelAnimationFrame(frame);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',leave);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('wheel',wheel);for(const g of geometries)g.dispose();for(const m of mats.values())m.dispose();renderer.dispose()};
  },[state,canvasRef]);
  return <><canvas ref={canvasRef} className="absolute inset-0 h-full w-full canvas-wrap" aria-label="Bản đồ điền trang 3D tương tác"/>{hover&&<div className="pointer-events-none absolute z-20 rounded-lg bg-[#435c40]/95 px-3 py-2 text-xs font-semibold text-white" style={{left:hover.x+12,top:Math.max(8,hover.y-35)}}>{hover.label}</div>}{error&&<div className="absolute inset-0 flex items-center justify-center bg-[#e9eddd] text-sm text-[#53684e]">{error}</div>}</>;
}

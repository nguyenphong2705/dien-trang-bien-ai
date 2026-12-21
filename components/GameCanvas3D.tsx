'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GameState,BuildingKind} from '@/types/game';
import {advance} from '@/engine/gameLoop';
import {visualProfile} from '@/engine/visualProfile';

type Props={state:React.MutableRefObject<GameState>;onTile:(x:number,y:number)=>void;onUpdate:()=>void;canvasRef:React.RefObject<HTMLCanvasElement|null>;upgradeMode:boolean};
const colors={grass:0x64744b, soil:0x80674b, wet:0x493c31, wood:0x70504a, roof:0x65788b, leaf:0x345e45};
const COLOR_CACHE=[0x345e45,0x493c31,0x4f4945,0x555d59,0x574432,0x596e55,0x597b4e,0x5c7ca8,0x628fab,0x634837,0x644334,0x64744b,0x654336,0x65788b,0x66504a,0x675443,0x6a9692,0x6cb9ac,0x705039,0x70504a,0x746458,0x74a75c,0x777f69,0x79503b,0x80674b,0x896947,0x8a7047,0x907f61,0x9d7751,0xa36a4b,0xa78b55,0xaaa89a,0xaba88c,0xb79562,0xb89a63,0xb8cde0,0xc3bcaa,0xc4955d,0xc4d4c2,0xc89752,0xd7653e,0xd95f3d,0xd9b8c9,0xd9cbb0,0xdcb75a,0xe2d0ac,0xe4a848,0xe8b970,0xe9cfdd,0xf0d5de,0xf3c6a0,0xff7a19,0xffc36c,0xffdf9e,0xffecd0];
type TextureName='grass'|'soilDry'|'soilWet'|'tileRoof'|'thatchRoof'|'stoneWall'|'woodPlank';
function createProceduralTextures():Map<TextureName,THREE.CanvasTexture>{
  const result=new Map<TextureName,THREE.CanvasTexture>();
  let seed=1729;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const make=(name:TextureName,base:string,draw:(c:CanvasRenderingContext2D)=>void)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const c=canvas.getContext('2d')!;c.fillStyle=base;c.fillRect(0,0,256,256);draw(c);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;result.set(name,texture);
  };
  make('grass','#64744b',c=>{for(let i=0;i<2400;i++){const x=random()*256,y=random()*256;c.fillStyle=i%9===0?'rgba(109,90,59,.2)':i%2?'rgba(42,71,38,.18)':'rgba(170,166,103,.13)';c.fillRect(x,y,2+random()*5,1+random()*4)}});
  for(const [name,base] of [['soilDry','#80674b'],['soilWet','#493c31']] as const)make(name,base,c=>{for(let y=0;y<256;y+=16){c.fillStyle='rgba(25,18,12,.32)';c.fillRect(0,y,256,5);c.fillStyle='rgba(211,177,126,.18)';c.fillRect(0,y+6,256,3)}for(let i=0;i<1800;i++){c.fillStyle=random()>.5?'rgba(20,12,5,.18)':'rgba(220,188,141,.12)';c.fillRect(random()*256,random()*256,2,2)}});
  make('tileRoof','#304b4d',c=>{for(let y=0;y<272;y+=16)for(let x=-16;x<272;x+=20){const xx=x+(Math.floor(y/16)%2)*10;c.strokeStyle='rgba(8,23,26,.65)';c.lineWidth=2;c.beginPath();c.arc(xx+10,y,10,0,Math.PI);c.stroke();c.strokeStyle='rgba(180,197,165,.2)';c.beginPath();c.arc(xx+10,y+1,8,.15,Math.PI-.15);c.stroke()}});
  make('thatchRoof','#a98b55',c=>{for(let i=0;i<3500;i++){const x=random()*256,y=random()*256;c.strokeStyle=i%2?'rgba(64,47,25,.25)':'rgba(241,211,145,.22)';c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*3-1,y+4+random()*12);c.stroke()}});
  make('stoneWall','#8a8980',c=>{for(let y=0;y<256;y+=32){c.fillStyle='rgba(40,41,40,.55)';c.fillRect(0,y,256,3);for(let x=(y/32%2)*32;x<256;x+=64)c.fillRect(x,y,3,32)}for(let i=0;i<2600;i++){c.fillStyle=random()>.5?'rgba(30,30,30,.09)':'rgba(255,255,235,.09)';c.fillRect(random()*256,random()*256,3,2)}});
  make('woodPlank','#846446',c=>{for(let y=0;y<256;y+=32){c.fillStyle='rgba(34,20,12,.5)';c.fillRect(0,y,256,3)}for(let i=0;i<700;i++){c.fillStyle=random()>.5?'rgba(36,22,10,.16)':'rgba(225,182,118,.14)';c.fillRect(random()*256,random()*256,4+random()*35,1)}});
  return result;
}
export default function GameCanvas3D({state,onTile,onUpdate,canvasRef}:Props){
  const callbacks=useRef({onTile,onUpdate});callbacks.current={onTile,onUpdate};
  const [hover,setHover]=useState<{x:number;y:number;label:string}|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});}
    catch{setError('Trình duyệt không hỗ trợ WebGL để hiển thị bản đồ 3D.');return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xc4d4c2);scene.fog=new THREE.Fog(0xb8cde0,38,85);
    const camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,120);let zoom=1;
    const center=new THREE.Vector3(6.5,0,6.5);camera.position.set(23,25,26);camera.lookAt(center);
    const ambient=new THREE.HemisphereLight(0xffecd0,0x596e55,1.5);scene.add(ambient);
    const sun=new THREE.DirectionalLight(0xffdf9e,2.5);sun.position.set(-8,25,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;sun.shadow.camera.top=18;sun.shadow.camera.bottom=-18;scene.add(sun);
    const world=new THREE.Group();scene.add(world);
    const staticObjects=new THREE.Group();const dynamic=new THREE.Group();world.add(staticObjects,dynamic);
    const mats=new Map<number,THREE.MeshStandardMaterial>();
    const mat=(color:number)=>{let m=mats.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.85});mats.set(color,m)}return m};
    const textures=createProceduralTextures();
    const textured=new Map<TextureName,THREE.MeshStandardMaterial>();
    for(const [name,map] of textures)textured.set(name,new THREE.MeshStandardMaterial({map,roughness:.9,metalness:name==='tileRoof'?.08:0}));
    const glow=new THREE.MeshStandardMaterial({color:0xffc36c,emissive:0xff7a19,emissiveIntensity:1.8,roughness:.7});
    // Warm the shared color material cache before any dynamic scene rebuild.
    for(const color of COLOR_CACHE)mat(color);
    for(let rank=1;rank<=60;rank++){const profile=visualProfile(rank);mat(profile.wall);mat(profile.roof);mat(profile.banner)}
    const geometries:THREE.BufferGeometry[]=[];
    const mesh=(parent:THREE.Object3D,g:THREE.BufferGeometry,color:number,x:number,y:number,z:number)=>{geometries.push(g);const m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
    const box=(parent:THREE.Object3D,w:number,h:number,d:number,color:number,x:number,y:number,z:number)=>mesh(parent,new THREE.BoxGeometry(w,h,d),color,x,y,z);
    const sphere=(parent:THREE.Object3D,r:number,color:number,x:number,y:number,z:number)=>mesh(parent,new THREE.SphereGeometry(r,8,6),color,x,y,z);
    box(staticObjects,14,.8,14,0x777f69,6.5,-.48,6.5);
    const water=box(staticObjects,60,.1,60,0x6a9692,6.5,-1.25,6.5);water.receiveShadow=true;
    for(let i=0;i<=14;i++){
      for(const [x,z] of [[i-.5,-.5],[i-.5,13.5],[-.5,i-.5],[13.5,i-.5]])box(staticObjects,.09,.65,.09,colors.wood,x,.3,z);
      if(i<14){for(const h of [.23,.48]){for(const z of [-.5,13.5])box(staticObjects,1,.07,.07,0xc4955d,i,h,z);for(const x of [-.5,13.5])box(staticObjects,.07,.07,1,0xc4955d,x,h,i);}}
    }
    const tiles:THREE.Mesh[]=[];
    for(let z=0;z<14;z++)for(let x=0;x<14;x++){
      const farm=x>=5&&x<11&&z>=5&&z<11;
      const tile=box(staticObjects,1,.08,1,farm?colors.soil:colors.grass,x,.015,z);tile.material=textured.get(farm?'soilDry':'grass')!;tile.receiveShadow=true;tile.castShadow=false;tile.userData={x,y:z};tiles.push(tile);
    }
    function tree(parent:THREE.Object3D,x:number,z:number,flower=false){
      box(parent,.14,.8,.14,0x66504a,x,.42,z);
      if(flower){sphere(parent,.48,0xd9b8c9,x,1.0,z);sphere(parent,.32,0xf0d5de,x+.24,1.08,z);sphere(parent,.3,0xe9cfdd,x-.23,1.07,z);return}
      for(let i=0;i<3;i++){const radius=.48-i*.1,y=.72+i*.32;mesh(parent,new THREE.ConeGeometry(radius,.72,7),colors.leaf,x,y,z);mesh(parent,new THREE.ConeGeometry(radius*.88,.22,7),0x597b4e,x,y+.26,z)}
    }
    function building(parent:THREE.Object3D,kind:BuildingKind,x:number,z:number,level=1,central=false){
      if(kind==='Cây đào'){tree(parent,x,z,true);return}
      if(kind==='Ao cá'){
        mesh(parent,new THREE.CylinderGeometry(.48,.48,.12,16),0xaba88c,x,.1,z);
        mesh(parent,new THREE.CylinderGeometry(.40,.40,.025,16),0x6cb9ac,x,.17,z);
        return;
      }
      if(kind==='Hàng rào'){
        for(const dx of [-.4,0,.4])box(parent,.07,.54,.07,0x896947,x+dx,.30,z);
        for(const h of [.22,.4])box(parent,.9,.07,.06,0xb79562,x,h,z);
        return;
      }
      if(kind==='Đèn lồng'||kind==='Bếp lửa'){
        if(kind==='Đèn lồng'){box(parent,.06,.58,.06,0x634837,x,.31,z);sphere(parent,.13,0xd7653e,x,.62,z).material=glow;box(parent,.18,.04,.18,0x574432,x,.76,z)}
        else{for(const dx of [-.1,.1])box(parent,.28,.07,.08,0x79503b,x+dx,.10,z);mesh(parent,new THREE.ConeGeometry(.13,.28,5),0xe4a848,x,.27,z).material=glow}
        return;
      }
      const profile=visualProfile(state.current.rankLevel);
      const lv=Math.max(1,Math.min(5,level));
      const tower=kind==='Tháp canh gỗ',fort=kind==='Pháo đài',market=kind==='Chợ phiên',forge=kind==='Lò rèn';
      const advanced=central?profile.tier:lv;
      const grand=central||fort||kind==='Học đường'||kind==='Võ đường';
      const height=tower?1.28:fort?1.02:central?.54+profile.tier*.10:.48+(lv-1)*.09;
      const wall=central?profile.wall:advanced>=4?0xd9cbb0:advanced>=3?0xe2d0ac:0x9d7751;
      const timber=advanced>=3?0x654336:0x705039;
      const roofColor=central?profile.roof:advanced>=3?0x555d59:0xa78b55;
      const foundation=advanced>=3?0xaaa89a:0x907f61;
      const roof=(y:number,width:number,depth:number,color:number,ornate:boolean)=>{
        const shape=mesh(parent,new THREE.ConeGeometry(1,.34,4),color,x,y,z);
        shape.rotation.y=Math.PI/4;shape.scale.set(width,1,depth);
        shape.material=textured.get(grand?'tileRoof':'thatchRoof')!;
        box(parent,width*1.42,.035,.035,timber,x,y-.15,z+depth*.70);
        box(parent,width*1.42,.035,.035,timber,x,y-.15,z-depth*.70);
        box(parent,.035,.035,depth*1.42,timber,x+width*.70,y-.15,z);
        box(parent,.035,.035,depth*1.42,timber,x-width*.70,y-.15,z);
        if(ornate){
          for(const dx of [-1,1])for(const dz of [-1,1]){
            const tip=box(parent,.12,.035,.035,timber,x+dx*width*.69,y-.11,z+dz*depth*.69);tip.rotation.z=dx*.35;
          }
          box(parent,.35,.025,.025,0xb89a63,x,y+.19,z);
        }else{
          for(const dz of [-.25,0,.25])box(parent,.8,.018,.02,0x8a7047,x,y-.12,z+dz);
        }
      };
      box(parent,.86,.10,.82,foundation,x,.10,z).material=textured.get('stoneWall')!;
      if(advanced>=3)box(parent,.67,.07,.15,0xc3bcaa,x,.14,z+.46);
      box(parent,.70,height,.64,wall,x,.15+height/2,z).material=textured.get(fort?'stoneWall':'woodPlank')!;
      for(const dx of [-.32,.32])for(const dz of [-.28,.28])box(parent,.065,height+.06,.065,timber,x+dx,.15+height/2,z+dz);
      box(parent,.20,.31,.035,0x644334,x,.305,z+.34);
      if(kind!=='Chuồng gà')for(const dx of [-.24,.24]){
        box(parent,.135,.17,.035,0x675443,x+dx,.20+height*.62,z+.34);
        box(parent,.095,.13,.04,0xe8b970,x+dx,.20+height*.62,z+.365).material=glow;
        box(parent,.012,.13,.045,timber,x+dx,.20+height*.62,z+.39);
        box(parent,.10,.012,.045,timber,x+dx,.20+height*.62,z+.39);
      }
      if(advanced>=2){
        for(const dx of [-.30,.30])box(parent,.055,.42,.055,timber,x+dx,.36,z+.43);
        box(parent,.70,.045,.18,timber,x,.55,z+.41);
      }
      roof(.15+height+.17,.72,.69,roofColor,advanced>=3);
      if(central||fort){
        const upperHeight=.24+Math.min(profile.tier,5)*.035;
        box(parent,.49,upperHeight,.45,wall,x,.15+height+.34+upperHeight/2,z);
        for(const dx of [-.21,.21])box(parent,.045,upperHeight,.045,timber,x+dx,.15+height+.34+upperHeight/2,z+.20);
        roof(.15+height+.34+upperHeight+.17,.53,.51,roofColor,true);
      }
      if(tower||fort){for(const dx of [-.34,.34])for(const dz of [-.3,.3])box(parent,.075,height+.12,.075,timber,x+dx,.15+height/2,z+dz)}
      if(forge){box(parent,.12,.12,.08,0xe4a848,x+.2,.24,z+.43).material=glow;box(parent,.15,.42,.15,0x746458,x+.25,height+.3,z-.16);box(parent,.25,.10,.18,0x4f4945,x+.31,.2,z+.38)}
      if(market){box(parent,.66,.07,.24,0xa36a4b,x,.37,z+.48);for(const dx of [-.26,.26])box(parent,.06,.34,.06,timber,x+dx,.2,z+.48)}
      if(central||fort||tower){box(parent,.035,.56,.035,timber,x+.43,.48,z+.32);box(parent,.22,.14,.02,profile.banner,x+.52,.70,z+.32)}
      if((central&&profile.stage>=3)||lv>=4){for(const dx of [-.34,.34]){box(parent,.025,.12,.025,timber,x+dx,.49,z+.38);sphere(parent,.055,0xd95f3d,x+dx,.42,z+.38)}}
    }
    // A single line loop and one Points draw call are reused for the entire scene.
    const highlightGeometry=new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-.47,0,-.47),new THREE.Vector3(.47,0,-.47),
      new THREE.Vector3(.47,0,.47),new THREE.Vector3(-.47,0,.47)]);
    const highlightMaterial=new THREE.LineBasicMaterial({color:0x64efd0,transparent:true,opacity:.85,depthTest:false});
    const highlight=new THREE.LineLoop(highlightGeometry,highlightMaterial);highlight.visible=false;highlight.renderOrder=10;world.add(highlight);
    const particleCount=48,particlePositions=new Float32Array(particleCount*3);
    const particleGeometry=new THREE.BufferGeometry();
    const particleAttribute=new THREE.BufferAttribute(particlePositions,3);particleAttribute.setUsage(THREE.DynamicDrawUsage);
    particleGeometry.setAttribute('position',particleAttribute);
    const particleMaterial=new THREE.PointsMaterial({color:0xe1e0d4,size:.1,transparent:true,opacity:.45,depthWrite:false});
    const particles=new THREE.Points(particleGeometry,particleMaterial);particles.frustumCulled=false;particles.visible=false;world.add(particles);
    let smokeSources:{x:number;z:number;height:number}[]=[];
    const citizenPositions=new Map<number,{x:number;z:number}>();
    const trees:THREE.Group[]=[];
    let hoveredTile:{x:number;y:number}|null=null;
    const updateHighlight=()=>{
      if(!hoveredTile){highlight.visible=false;return}
      const {x,y}=hoveredTile,g=state.current;
      const blocked=x<0||x>13||y<0||y>13||(x===4&&y===3)||(x>=5&&x<11&&y>=5&&y<11)||g.buildings.some(b=>b.x===x&&b.y===y);
      highlight.position.set(x,.075,y);highlightMaterial.color.setHex(blocked?0xff6b43:0x64efd0);highlight.visible=true;
    };
    const signature=()=>JSON.stringify([state.current.rankLevel,state.current.buildings.map(b=>[b.id,b.kind,b.x,b.y,b.rotation,b.level]),state.current.plots.map(p=>[p.crop,p.watered,Math.floor(p.growth/25)]),state.current.citizens.map(c=>[c.id,c.role])]);
    let previous='';
    function rebuild(){
      while(dynamic.children.length){const o=dynamic.children[0];dynamic.remove(o);o.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const i=geometries.indexOf(obj.geometry);if(i>=0)geometries.splice(i,1)}})}
      const g=state.current;building(dynamic,'Nhà ở',4,3,1,true);
      smokeSources=g.buildings.filter(b=>b.kind==='Bếp lửa'||b.kind==='Lò rèn').slice(0,12).map(b=>({x:b.x,z:b.y,height:b.kind==='Lò rèn'?1.15:.35}));
      trees.length=0;updateHighlight();
      for(const b of g.buildings){const group=new THREE.Group();group.userData.tile={x:b.x,y:b.y};dynamic.add(group);building(group,b.kind,b.x,b.y,b.level??1)}
      for(const [x,z] of [[1,2],[2,1],[12,2],[13,4],[1,10],[12,11],[3,13],[13,12]]){const group=new THREE.Group();group.position.set(x,0,z);tree(group,0,0);dynamic.add(group);trees.push(group)}
      g.plots.forEach((p,i)=>{const x=5+i%6,z=5+Math.floor(i/6);const tile=tiles[z*14+x];tile.material=textured.get(p.watered?'soilWet':'soilDry')!;if(p.growth>2){const size=.1+Math.min(p.growth,100)*.0025;for(const [dx,dz] of [[-.17,0],[.14,.12],[0,-.15]]){const stalk=mesh(dynamic,new THREE.ConeGeometry(size*.45,size*1.5,5),p.growth>=75?0xdcb75a:0x74a75c,x+dx,size*.75+.08,z+dz);stalk.castShadow=true}}});
      for(const c of g.citizens){const group=new THREE.Group();group.userData.citizen=c.id;const position=citizenPositions.get(c.id)??{x:c.x,z:c.y};group.position.set(position.x,0,position.z);dynamic.add(group);sphere(group,.14,0xf3c6a0,0,.55,0);box(group,.24,.28,.16,0x628fab,0,.34,0);sphere(group,.17,0xc89752,0,.69,0);}
    }
    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let last=0,lastUI=0,frame=0;
    const loop=(t:number)=>{const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height){frame=requestAnimationFrame(loop);return}if(canvas.width!==Math.round(rect.width*renderer.getPixelRatio())||canvas.height!==Math.round(rect.height*renderer.getPixelRatio()))renderer.setSize(rect.width,rect.height,false);const aspect=rect.width/rect.height;camera.left=-10*aspect/zoom;camera.right=10*aspect/zoom;camera.top=10/zoom;camera.bottom=-10/zoom;camera.updateProjectionMatrix();const dt=last?Math.min((t-last)/1000,.1):0;if(last)advance(state.current,(t-last)/1000);last=t;const next=signature();if(next!==previous){rebuild();previous=next}for(const obj of dynamic.children){if(obj.userData.citizen){const citizen=state.current.citizens.find(c=>c.id===obj.userData.citizen);if(citizen){const dx=citizen.x-obj.position.x,dz=citizen.y-obj.position.z;const moving=dx*dx+dz*dz>.000025;const alpha=1-Math.exp(-dt*9);obj.position.x=THREE.MathUtils.lerp(obj.position.x,citizen.x,alpha);obj.position.z=THREE.MathUtils.lerp(obj.position.z,citizen.y,alpha);obj.position.y=moving?Math.abs(Math.sin(t*.012+citizen.id))*.045:0;citizenPositions.set(citizen.id,{x:obj.position.x,z:obj.position.z})}}}for(let i=0;i<trees.length;i++)trees[i].rotation.z=Math.sin(t*.0008+i)*.018;
      particles.visible=smokeSources.length>0;
      if(particles.visible){for(let i=0;i<particleCount;i++){const source=smokeSources[i%smokeSources.length];const age=(t*.00018+i*.618)%1;const j=i*3;particlePositions[j]=source.x+Math.sin(i*7+age*5)*.07+age*.1;particlePositions[j+1]=source.height+age*1.1;particlePositions[j+2]=source.z+Math.cos(i*3+age*4)*.06}particleAttribute.needsUpdate=true}
      const night=state.current.time>2550;sun.color.setHex(night?0x5c7ca8:0xffdf9e);sun.intensity=night?.65:2.5;ambient.intensity=night?.45:1.5;renderer.render(scene,camera);if(t-lastUI>500){callbacks.current.onUpdate();lastUI=t}frame=requestAnimationFrame(loop)};
    frame=requestAnimationFrame(loop);
    const hit=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);for(const intersection of ray.intersectObjects([dynamic,...tiles],true)){let obj:THREE.Object3D|null=intersection.object;while(obj&&obj!==scene){if(obj.userData.tile)return obj.userData.tile as {x:number;y:number};if(typeof obj.userData.x==='number')return obj.userData as {x:number;y:number};obj=obj.parent}}return undefined};
    const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.055),groundPoint=new THREE.Vector3();
    const hoverGround=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(groundPlane,groundPoint)){hoveredTile=null;updateHighlight();return}const x=Math.floor(groundPoint.x+.5),y=Math.floor(groundPoint.z+.5);hoveredTile=(x>=-1&&x<=14&&y>=-1&&y<=14)?{x,y}:null;updateHighlight()};
    let drag:{x:number;y:number;lastX:number;lastY:number;moved:boolean}|null=null;
    const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false}};
    const move=(e:PointerEvent)=>{if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){highlight.visible=false;const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY,scale=20/(canvas.clientHeight*zoom);const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0);const forward=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1);forward.y=0;forward.normalize();const delta=right.multiplyScalar(-dx*scale).add(forward.multiplyScalar(dy*scale));camera.position.add(delta);center.add(delta);camera.lookAt(center)}drag.lastX=e.clientX;drag.lastY=e.clientY;return}hoverGround(e);const pos=hit(e);if(!pos){setHover(null);return}const g=state.current,b=g.buildings.find(b=>b.x===pos.x&&b.y===pos.y),p=pos.x>=5&&pos.x<11&&pos.y>=5&&pos.y<11?g.plots[(pos.y-5)*6+pos.x-5]:null;const label=b&&['Nhà ở','Chuồng gà','Chuồng gia súc','Ao cá'].includes(b.kind)?b.kind+' · Level '+(b.level??1):p?'Ruộng vườn · Level '+(p.level??1):'';const r=canvas.getBoundingClientRect();setHover(label?{x:e.clientX-r.left,y:e.clientY-r.top,label}:null)};
    const up=(e:PointerEvent)=>{if(drag&&!drag.moved){const pos=hit(e);if(pos)callbacks.current.onTile(pos.x,pos.y)}drag=null};
    const wheel=(e:WheelEvent)=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom-e.deltaY*.001,.6,2)};
    const leave=()=>{hoveredTile=null;highlight.visible=false;setHover(null)};canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',leave);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('wheel',wheel,{passive:false});
    return()=>{cancelAnimationFrame(frame);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',leave);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('wheel',wheel);for(const g of geometries)g.dispose();for(const m of mats.values())m.dispose();for(const m of textured.values())m.dispose();for(const t of textures.values())t.dispose();glow.dispose();highlightGeometry.dispose();highlightMaterial.dispose();particleGeometry.dispose();particleMaterial.dispose();renderer.dispose()};
  },[state,canvasRef]);
  return <><canvas ref={canvasRef} className="absolute inset-0 h-full w-full canvas-wrap" aria-label="Bản đồ điền trang 3D tương tác"/>{hover&&<div className="pointer-events-none absolute z-20 rounded-lg bg-[#435c40]/95 px-3 py-2 text-xs font-semibold text-white" style={{left:hover.x+12,top:Math.max(8,hover.y-35)}}>{hover.label}</div>}{error&&<div className="absolute inset-0 flex items-center justify-center bg-[#e9eddd] text-sm text-[#53684e]">{error}</div>}</>;
}

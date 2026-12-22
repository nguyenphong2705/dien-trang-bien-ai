'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GameState,BuildingKind} from '@/types/game';
import {buildingAt,canPlace,dimensions,footprint,neighborMask,terracePlotAt} from '@/engine/placement';
import {cropProgress} from '@/engine/economy';
import {advance,catchUpOffline} from '@/engine/gameLoop';
import type {Heatmap,FarmRegion} from './HUD';
import {visualProfile} from '@/engine/visualProfile';
import {duskPalette as palette} from '@/src/theme/duskPalette';
import {BUILDINGS,MAIN_KEEP} from '@/src/data/buildings';
import {ITEMS,RECIPES} from '@/data/economy';
import {roads,roadPath,Point} from '@/engine/ambient';
import {MAP_MIN,MAP_MAX,REGIONS,RegionId,isUnlocked,regionAt} from '@/engine/map';

type Props={state:React.MutableRefObject<GameState>;onTile:(x:number,y:number)=>void;onRegion:(id:RegionId)=>void;draft:{x:number;y:number;kind:BuildingKind;id?:number;fromStorage?:boolean;rotation:number}|null;farmAction:'plant'|'harvest'|null;onFarmDrag:(x:number,y:number,action:'plant'|'harvest')=>void;lighting:'auto'|'day'|'night';deliverySignal:number;onUpdate:()=>void;canvasRef:React.RefObject<HTMLCanvasElement|null>;upgradeMode:boolean;heatmap:Heatmap;region:FarmRegion;drawingField:boolean;onFieldCreate:(a:{x:number;y:number},b:{x:number;y:number})=>void};
const colors={grass:0x64744b, soil:0x80674b, wet:0x493c31, wood:0x70504a, roof:0x65788b, leaf:0x345e45};
const COLOR_CACHE=[0x345e45,0x493c31,0x4f4945,0x555d59,0x574432,0x596e55,0x597b4e,0x5c7ca8,0x628fab,0x634837,0x644334,0x64744b,0x654336,0x65788b,0x66504a,0x675443,0x6a9692,0x6cb9ac,0x705039,0x70504a,0x746458,0x74a75c,0x777f69,0x79503b,0x80674b,0x896947,0x8a7047,0x907f61,0x9d7751,0xa36a4b,0xa78b55,0xaaa89a,0xaba88c,0xb79562,0xb89a63,0xb8cde0,0xc3bcaa,0xc4955d,0xc4d4c2,0xc89752,0xd7653e,0xd95f3d,0xd9b8c9,0xd9cbb0,0xdcb75a,0xe2d0ac,0xe4a848,0xe8b970,0xe9cfdd,0xf0d5de,0xf3c6a0,0xff7a19,0xffc36c,0xffdf9e,0xffecd0];
type TextureName='grass'|'soilDry'|'soilWet'|'tileRoof'|'villageRoof'|'thatchRoof'|'stoneWall'|'woodPlank';
function createProceduralTextures():Map<TextureName,THREE.CanvasTexture>{
  const result=new Map<TextureName,THREE.CanvasTexture>();
  let seed=1729;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const make=(name:TextureName,base:string,draw:(c:CanvasRenderingContext2D)=>void)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const c=canvas.getContext('2d')!;c.fillStyle=base;c.fillRect(0,0,256,256);draw(c);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;result.set(name,texture);
  };
  make('grass',palette.grass.base,c=>{
    for(let i=0;i<140;i++){const x=random()*256,y=random()*256,r=8+random()*24,gradient=c.createRadialGradient(x,y,0,x,y,r);gradient.addColorStop(0,i%3===0?'rgba(210,225,133,.18)':i%2?'rgba(84,143,58,.24)':'rgba(48,105,41,.18)');gradient.addColorStop(1,'rgba(80,130,55,0)');c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2)}
    for(let i=0;i<1800;i++){c.fillStyle=i%3?'rgba(29,40,18,.12)':'rgba(137,141,78,.12)';c.fillRect(random()*256,random()*256,1+random()*3,1+random()*3)}
  });
  for(const [name,base] of [['soilDry',palette.earth.base],['soilWet',palette.earth.shadow]] as const)make(name,base,c=>{for(let y=0;y<256;y+=16){c.fillStyle='rgba(25,18,12,.32)';c.fillRect(0,y,256,5);c.fillStyle='rgba(211,177,126,.18)';c.fillRect(0,y+6,256,3)}for(let i=0;i<1800;i++){c.fillStyle=random()>.5?'rgba(20,12,5,.18)':'rgba(220,188,141,.12)';c.fillRect(random()*256,random()*256,2,2)}});
  make('tileRoof',palette.palaceRoof.base,c=>{for(let y=0;y<272;y+=16)for(let x=-16;x<272;x+=20){const xx=x+(Math.floor(y/16)%2)*10;c.strokeStyle='rgba(8,23,26,.65)';c.lineWidth=2;c.beginPath();c.arc(xx+10,y,10,0,Math.PI);c.stroke();c.strokeStyle='rgba(180,197,165,.2)';c.beginPath();c.arc(xx+10,y+1,8,.15,Math.PI-.15);c.stroke()}});
  make('villageRoof',palette.villageRoof.base,c=>{for(let y=0;y<272;y+=16)for(let x=-16;x<272;x+=20){const xx=x+(Math.floor(y/16)%2)*10;c.strokeStyle='rgba(8,14,18,.65)';c.lineWidth=2;c.beginPath();c.arc(xx+10,y,10,0,Math.PI);c.stroke();c.strokeStyle='rgba(110,134,145,.28)';c.beginPath();c.arc(xx+10,y+1,8,.15,Math.PI-.15);c.stroke()}});
  make('thatchRoof','#716043',c=>{for(let i=0;i<3500;i++){const x=random()*256,y=random()*256;c.strokeStyle=i%2?'rgba(64,47,25,.25)':'rgba(241,211,145,.22)';c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*3-1,y+4+random()*12);c.stroke()}});
  make('stoneWall',palette.stone.base,c=>{for(let y=0;y<256;y+=32){c.fillStyle='rgba(40,41,40,.55)';c.fillRect(0,y,256,3);for(let x=(y/32%2)*32;x<256;x+=64)c.fillRect(x,y,3,32)}for(let i=0;i<2600;i++){c.fillStyle=random()>.5?'rgba(30,30,30,.09)':'rgba(255,255,235,.09)';c.fillRect(random()*256,random()*256,3,2)}});
  make('woodPlank','#846446',c=>{for(let y=0;y<256;y+=32){c.fillStyle='rgba(34,20,12,.5)';c.fillRect(0,y,256,3)}for(let i=0;i<700;i++){c.fillStyle=random()>.5?'rgba(36,22,10,.16)':'rgba(225,182,118,.14)';c.fillRect(random()*256,random()*256,4+random()*35,1)}});
  return result;
}
export default function GameCanvas3D({state,onTile,onRegion,onUpdate,canvasRef,draft,farmAction,onFarmDrag,lighting,deliverySignal,heatmap,region,drawingField,onFieldCreate}:Props){
  const callbacks=useRef({onTile,onRegion,onUpdate,draft,farmAction,onFarmDrag,lighting,deliverySignal,heatmap,region,drawingField,onFieldCreate});callbacks.current={onTile,onRegion,onUpdate,draft,farmAction,onFarmDrag,lighting,deliverySignal,heatmap,region,drawingField,onFieldCreate};
  const [hover,setHover]=useState<{x:number;y:number;label:string}|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});}
    catch{setError('Trình duyệt không hỗ trợ WebGL để hiển thị bản đồ 3D.');return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xc6e3f2);scene.fog=new THREE.FogExp2(0xc6e3f2,.006);
    const camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,120);let zoom=1,targetZoom=1;
    const center=new THREE.Vector3(6.5,0,6.5);camera.position.set(25,18.5,25);camera.lookAt(center);
    const ambient=new THREE.HemisphereLight(palette.light.sky,palette.light.ground,1.25);scene.add(ambient); const fill=new THREE.AmbientLight(0xffffff,.48);scene.add(fill);
    const sun=new THREE.DirectionalLight(palette.light.sun,.9);sun.position.set(-18,12,-7);sun.target.position.set(6.5,0,6.5);scene.add(sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;sun.shadow.camera.top=18;sun.shadow.camera.bottom=-18;sun.shadow.camera.near=.5;sun.shadow.camera.far=100;sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;scene.add(sun);
    const world=new THREE.Group();scene.add(world);
    const staticObjects=new THREE.Group();const dynamic=new THREE.Group();world.add(staticObjects,dynamic);
    const mats=new Map<number,THREE.MeshStandardMaterial>();
    const mat=(color:number)=>{let m=mats.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.85});mats.set(color,m)}return m};
    const textures=createProceduralTextures();
    const textured=new Map<TextureName,THREE.MeshStandardMaterial>();
    for(const [name,map] of textures)textured.set(name,new THREE.MeshStandardMaterial({map,roughness:.9,metalness:name==='tileRoof'?.08:0}));
    const productMaterials=new Map<string,THREE.SpriteMaterial>();
    const productTextures:THREE.CanvasTexture[]=[];
    for(const recipe of RECIPES){if(productMaterials.has(recipe.output))continue;const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d')!;ctx.fillStyle='#f8edd1';ctx.beginPath();ctx.arc(48,48,42,0,Math.PI*2);ctx.fill();ctx.font='48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ITEMS[recipe.output].icon,48,52);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;productTextures.push(texture);productMaterials.set(recipe.output,new THREE.SpriteMaterial({map:texture,depthTest:false}))}
    const glow=new THREE.MeshStandardMaterial({color:palette.lantern.core,emissive:palette.lantern.middle,emissiveIntensity:1.8,roughness:.7});
    const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;const haloContext=haloCanvas.getContext('2d')!;
    const haloGradient=haloContext.createRadialGradient(32,32,1,32,32,32);haloGradient.addColorStop(0,'rgba(255,240,179,.9)');haloGradient.addColorStop(.2,'rgba(255,179,71,.5)');haloGradient.addColorStop(.55,'rgba(217,107,20,.15)');haloGradient.addColorStop(1,'rgba(217,107,20,0)');haloContext.fillStyle=haloGradient;haloContext.fillRect(0,0,64,64);
    const haloTexture=new THREE.CanvasTexture(haloCanvas);haloTexture.colorSpace=THREE.SRGBColorSpace;
    const haloMaterial=new THREE.SpriteMaterial({map:haloTexture,color:0xffffff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false});
    function addHalos(root:THREE.Object3D){const sources:THREE.Mesh[]=[];root.traverse(o=>{if(o instanceof THREE.Mesh&&o.material===glow)sources.push(o)});for(const source of sources.slice(0,80)){const halo=new THREE.Sprite(haloMaterial);halo.scale.set(1.25,1.25,1);halo.raycast=()=>{};source.add(halo)}}
    // Warm the shared color material cache before any dynamic scene rebuild.
    for(const color of COLOR_CACHE)mat(color);
    for(let rank=1;rank<=60;rank++){const profile=visualProfile(rank);mat(profile.wall);mat(profile.roof);mat(profile.banner)}
    const geometries:THREE.BufferGeometry[]=[];
    const mesh=(parent:THREE.Object3D,g:THREE.BufferGeometry,color:number,x:number,y:number,z:number)=>{geometries.push(g);const m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
    const box=(parent:THREE.Object3D,w:number,h:number,d:number,color:number,x:number,y:number,z:number)=>mesh(parent,new THREE.BoxGeometry(w,h,d),color,x,y,z);
    const sphere=(parent:THREE.Object3D,r:number,color:number,x:number,y:number,z:number)=>mesh(parent,new THREE.SphereGeometry(r,8,6),color,x,y,z);
    // The existing centre retains its coordinates; the surrounding terrain is instanced.
    box(staticObjects,32,.8,32,0x557942,6.5,-.48,6.5);
    const water=box(staticObjects,62,.1,62,0x7eb6c5,6.5,-1.25,6.5);water.receiveShadow=true;
    const terrainGeometry=new THREE.BoxGeometry(1,.08,1);geometries.push(terrainGeometry);
    const terrain=new THREE.InstancedMesh(terrainGeometry,textured.get('grass')!,32*32-14*14);
    terrain.receiveShadow=true;const matrix=new THREE.Matrix4();let terrainIndex=0;
    for(let z=MAP_MIN;z<=MAP_MAX;z++)for(let x=MAP_MIN;x<=MAP_MAX;x++){
      if(x>=0&&x<14&&z>=0&&z<14)continue;
      matrix.makeTranslation(x,.015,z);terrain.setMatrixAt(terrainIndex++,matrix);
    }
    terrain.instanceMatrix.needsUpdate=true;staticObjects.add(terrain);
    const lockedGroups=new Map<RegionId,THREE.Group>();
    const fogMaterial=new THREE.MeshBasicMaterial({color:0x5c654c,transparent:true,opacity:.34,depthWrite:false});
    const treeGeometry=new THREE.ConeGeometry(.38,1.2,6),trunkGeometry=new THREE.CylinderGeometry(.07,.1,.65,5),rockGeometry=new THREE.DodecahedronGeometry(.3,0);
    geometries.push(treeGeometry,trunkGeometry,rockGeometry);
    for(const region of REGIONS){
      const group=new THREE.Group();lockedGroups.set(region.id,group);staticObjects.add(group);
      const w=region.maxX-region.minX+1,d=region.maxY-region.minY+1;
      const mist=new THREE.Mesh(new THREE.PlaneGeometry(w,d),fogMaterial);geometries.push(mist.geometry);mist.rotation.x=-Math.PI/2;mist.position.set((region.minX+region.maxX)/2,.07,(region.minY+region.maxY)/2);group.add(mist);
      const count=20,treesMesh=new THREE.InstancedMesh(treeGeometry,mat(0x33472b),count),trunks=new THREE.InstancedMesh(trunkGeometry,mat(0x725840),count),rocks=new THREE.InstancedMesh(rockGeometry,mat(0x4a4b49),count);
      for(let k=0;k<count;k++){const x=region.minX+.7+((k*37+region.minY*7+3000)%Math.max(1,w-1)),z=region.minY+.6+((k*53+region.minX*11+3000)%Math.max(1,d-1));matrix.makeTranslation(x,.95,z);treesMesh.setMatrixAt(k,matrix);matrix.makeTranslation(x,.34,z);trunks.setMatrixAt(k,matrix);matrix.makeTranslation(x+.35,.18,z+.3);rocks.setMatrixAt(k,matrix)}
      group.add(treesMesh,trunks,rocks);
    }
    const syncRegions=()=>{for(const [id,group] of lockedGroups)group.visible=!state.current.unlockedRegions?.includes(id)};
    // Northern road and eastern/southern riverbank, fixed pier and gate.
    box(staticObjects,2,.04,9,0x5a523c,6.5,.07,-4.5);
    for(const x of [5.6,7.4])box(staticObjects,.22,1.8,.25,0x72513c,x,.9,-9.1);
    box(staticObjects,2.5,.24,.5,0x674538,6.5,1.85,-9.1);
    const gateRoof=mesh(staticObjects,new THREE.ConeGeometry(1.3,.55,4),0x355c58,6.5,2.2,-9.1);gateRoof.rotation.y=Math.PI/4;
    for(const x of [5.8,7.2])sphere(staticObjects,.13,0xffc36c,x,1.35,-8.8).material=glow;
    for(let i=0;i<16;i++){const pos=-9+i*2.1;box(staticObjects,1.6,.55,.8,0x3b4938,pos,-.28,22.8);box(staticObjects,.8,.55,1.6,0x3b4938,22.8,-.28,pos)}
    box(staticObjects,2.5,.18,4.3,0x8d6748,15,.03,24.1);
    for(let z=22.4;z<26;z+=.6)box(staticObjects,2.55,.06,.07,0x543e30,15,.15,z);
    for(const x of [14,16])for(const z of [22.5,25.5])box(staticObjects,.14,.9,.14,0x654a34,x,.3,z);
    for(const x of [14,16]){box(staticObjects,.08,.8,.08,0x654a34,x,.65,25.5);sphere(staticObjects,.13,0xffc36c,x,1.08,25.5).material=glow}
    syncRegions();
    // Low, decorative hills and vegetation outside the playable grid; no hit-test changes.
    const hillGeometry=new THREE.ConeGeometry(2.5,1.1,7),bushGeometry=new THREE.SphereGeometry(.36,7,5),boulderGeometry=new THREE.DodecahedronGeometry(.45,0);
    geometries.push(hillGeometry,bushGeometry,boulderGeometry);
    const hills=new THREE.InstancedMesh(hillGeometry,mat(0x2d361a),12),bushes=new THREE.InstancedMesh(bushGeometry,mat(0x293b20),36),boulders=new THREE.InstancedMesh(boulderGeometry,mat(0x4a4b49),18);
    for(let i=0;i<12;i++){matrix.makeTranslation(-8+i*2.8,-.38,-10.6);hills.setMatrixAt(i,matrix)}
    for(let i=0;i<36;i++){const edge=i%2===0;matrix.makeTranslation(edge?-10.2:-8+(i*17%30),.12,edge?-8+(i*13%30):-10.2);bushes.setMatrixAt(i,matrix)}
    for(let i=0;i<18;i++){matrix.makeTranslation(-9+(i*11%31),-.04,-10.6+(i%3)*.22);boulders.setMatrixAt(i,matrix)}
    staticObjects.add(hills,bushes,boulders);addHalos(staticObjects);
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
      const def=central?MAIN_KEEP:BUILDINGS[kind];
      const lanterns=()=>{for(const [dx,h,dz] of def.lanterns){box(parent,.025,.1,.025,0x4b382b,x+dx,h+.06,z+dz);sphere(parent,.06,0xffc36c,x+dx,h,z+dz).material=glow}};
      // Existing gameplay building kinds map to procedural farm structures.
      if(['Kho','Kho lạnh','Kho lương lớn','Xi-lô','Gara','Xưởng sữa','Xưởng rang sấy','Xưởng khí giới','Nhà ở','Chuồng gà','Chuồng gia súc','Trại ngựa','Chuồng lợn','Dược phường'].includes(kind)){
        if(kind==='Kho lương lớn'||kind==='Xi-lô'){
          mesh(parent,new THREE.CylinderGeometry(.31,.34,.9,12),0xc7d2d1,x,.52,z);
          mesh(parent,new THREE.ConeGeometry(.36,.28,12),0x79908c,x,1.11,z);
          for(const h of [.24,.52,.8])mesh(parent,new THREE.TorusGeometry(.32,.018,5,12),0x82958f,x,h,z).rotation.x=Math.PI/2;
          box(parent,.08,.75,.08,0x7a8f87,x+.37,.47,z);return;
        }
        if(kind==='Dược phường'){
          box(parent,.86,.08,.78,0x919f8b,x,.09,z);box(parent,.76,.5,.64,0xa6dbcf,x,.38,z);
          for(const dx of [-.38,0,.38])box(parent,.035,.6,.035,0xe4eee2,x+dx,.39,z+.33);
          const roof=mesh(parent,new THREE.ConeGeometry(.66,.32,4),0x9dcfbd,x,.81,z);roof.rotation.y=Math.PI/4;return;
        }
        const house=kind==='Nhà ở',barn=['Chuồng gà','Chuồng gia súc','Trại ngựa','Chuồng lợn'].includes(kind),garage=kind==='Xưởng khí giới'||kind==='Gara';
        const wall=house?0xe8d7b4:barn?0xb85b47:garage?0xb8c7c2:0xd1c5a6;
        box(parent,.88,.12,.8,0x9caa95,x,.1,z);box(parent,.76,.62,.68,wall,x,.47,z);
        const roof=mesh(parent,new THREE.ConeGeometry(.72,.34,4),house?0xbd6e53:barn?0x8f5146:0x718b7c,x,.95,z);roof.rotation.y=Math.PI/4;
        const doorWidth=garage?.5:barn?.38:.24;box(parent,doorWidth,.4,.035,garage?0x66847d:0x785947,x,.33,z+.36);
        if(house||kind==='Kho'){for(const dx of [-.25,.25]){box(parent,.14,.16,.04,0x6b8178,x+dx,.57,z+.36);box(parent,.10,.12,.045,0xbfe4e9,x+dx,.57,z+.39)}}
        if(barn){box(parent,.34,.035,.04,0xf2e8d8,x,.43,z+.39);box(parent,.035,.35,.04,0xf2e8d8,x,.32,z+.39)}
        return;
      }
      if(def.visual==='granary'){
        mesh(parent,new THREE.CylinderGeometry(.32,.34,.46,10),0x75533c,x,.30,z).material=textured.get('woodPlank')!;
        mesh(parent,new THREE.ConeGeometry(.43,.34,10),0x78613d,x,.70,z).material=textured.get('thatchRoof')!;return;
      }
      if(def.visual==='terrace'){
        box(parent,.88,.16,.72,0x634934,x,.13,z);box(parent,.78,.06,.62,0x384a2a,x,.25,z);
        for(const dz of [-.28,.28])box(parent,.82,.04,.04,0x75543c,x,.25,z+dz);
        for(const dx of [-.38,.38]){box(parent,.04,.3,.04,0x604434,x+dx,.34,z);mesh(parent,new THREE.ConeGeometry(.17,.12,4),0x78613d,x+dx,.55,z).rotation.y=Math.PI/4}lanterns();return;
      }
      if(def.visual==='mill'){
        mesh(parent,new THREE.CylinderGeometry(.37,.39,.48,12),0x75533c,x,.31,z).material=textured.get('woodPlank')!;
        mesh(parent,new THREE.ConeGeometry(.46,.22,12),0x454946,x,.67,z).material=textured.get('villageRoof')!;
        for(const h of [.16,.46])mesh(parent,new THREE.TorusGeometry(.375,.025,5,12),0x40342b,x,h,z).rotation.x=Math.PI/2;
        box(parent,.22,.20,.03,0x433126,x,.29,z+.39);sphere(parent,.07,0xffc36c,x,.38,z+.42).material=glow;lanterns();return;
      }
      if(def.visual==='tower'){
        box(parent,.72,.18,.72,0x555752,x,.12,z).material=textured.get('stoneWall')!;
        box(parent,.56,1.45,.56,0x292b29,x,.94,z).material=textured.get('stoneWall')!;
        for(const h of [.45,.88,1.31])box(parent,.66,.11,.66,0x9e241e,x,h,z);
        for(const dx of [-.28,.28])for(const dz of [-.28,.28])box(parent,.11,.23,.11,0x6b6c68,x+dx,1.77,z+dz);
        box(parent,.7,.07,.7,0x28282a,x,1.62,z);lanterns();return;
      }
      if(def.visual==='gate'){
        for(const dx of [-.31,.31]){box(parent,.24,1.1,.55,0x555752,x+dx,.63,z).material=textured.get('stoneWall')!;box(parent,.1,.8,.1,0x9e241e,x+dx,1.35,z+.2)}
        box(parent,.42,.76,.06,0x7d2923,x,.45,z+.29);box(parent,.9,.14,.68,0x4a4b49,x,1.22,z);
        for(const h of [1.35,1.75]){const roof=mesh(parent,new THREE.ConeGeometry(.67,.20,4),0x344b4b,x,h,z);roof.rotation.y=Math.PI/4;roof.material=textured.get('villageRoof')!}
        box(parent,.35,.3,.32,0x9e241e,x,1.5,z);for(const dx of [-.32,.32])box(parent,.16,.08,.33,0xaaa9a1,x+dx,.1,z+.48);lanterns();return;
      }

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
      const era=(state.current.rankLevel??1)>=13?3:(state.current.rankLevel??1)>=6?2:1;
      const grand=central||def.visual==='house'||def.visual==='shrine'||fort||kind==='Học đường'||kind==='Võ đường';
      const height=tower?1.28:fort?1.02:central?.54+profile.tier*.10:.48+(lv-1)*.09;
      const wall=central?profile.wall:advanced>=4?0xd9cbb0:advanced>=3?0xe2d0ac:0x9d7751;
      const timber=central||tower||fort?0x9e241e:0x4b382b;
      const roofColor=central?profile.roof:advanced>=3?0x555d59:0xa78b55;
      const foundation=advanced>=3?0xaaa89a:0x907f61;
      const roof=(y:number,width:number,depth:number,color:number,ornate:boolean)=>{
        const shape=mesh(parent,new THREE.ConeGeometry(1,.34,4),color,x,y,z);
        shape.rotation.y=Math.PI/4;shape.scale.set(width,1,depth);
        shape.material=textured.get(grand?(central?'tileRoof':'villageRoof'):'thatchRoof')!;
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
      if(central){box(parent,.78,.22,.7,0x7b3027,x,.25,z).material=textured.get('stoneWall')!;for(let step=0;step<3;step++)box(parent,.38,.06,.12,0xb5b4aa,x,.08+step*.06,z+.53-step*.08);for(const side of [-1,1]){box(parent,.04,.25,.73,0x9e241e,x+side*.38,.4,z);box(parent,.04,.04,.73,0x6c3328,x+side*.38,.52,z)}}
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
      if(forge){for(const dx of [-.3,.3])box(parent,.05,.65,.05,0x5b3a2b,x+dx,.42,z+.45);box(parent,.8,.08,.28,0x54493b,x,.78,z+.4);box(parent,.12,.12,.08,0xe4a848,x+.2,.24,z+.43).material=glow;box(parent,.15,.42,.15,0x746458,x+.25,height+.3,z-.16);box(parent,.25,.10,.18,0x4f4945,x+.31,.2,z+.38)}
      if(market){box(parent,.66,.07,.24,0xa36a4b,x,.37,z+.48);for(const dx of [-.26,.26])box(parent,.06,.34,.06,timber,x+dx,.2,z+.48)}
      if(market){for(const dx of [-.2,.2])box(parent,.17,.035,.22,dx<0?0xad5546:0xeee0bd,x+dx,.15+height+.06,z+.45)}
      if(central||market||def.visual==='house'||def.visual==='shrine'||def.visual==='forge')lanterns();
      if(central||fort||tower){box(parent,.035,.56,.035,timber,x+.43,.48,z+.32);box(parent,.22,.14,.02,profile.banner,x+.52,.70,z+.32)}
      if((central&&profile.stage>=3)||lv>=4){for(const dx of [-.34,.34]){box(parent,.025,.12,.025,timber,x+dx,.49,z+.38);sphere(parent,.055,0xd95f3d,x+dx,.42,z+.38)}}
    }
    // A single line loop and one Points draw call are reused for the entire scene.
    // Three lightweight walkers share the road graph; two guards patrol at the stone-wall era.
    const walkers:{group:THREE.Group;path:Point[];step:number}[]=[];
    for(let i=0;i<3;i++){const group=new THREE.Group();staticObjects.add(group);box(group,.18,.28,.12,[0x637e59,0x8d6041,0xa63c35][i],0,.3,0);sphere(group,.11,0xe5b891,0,.52,0);const hat=mesh(group,new THREE.ConeGeometry(.18,.12,7),i===2?0x7b3530:0xc3a56b,0,.66,0);hat.castShadow=false;if(i===1){box(group,.55,.035,.035,0x705039,0,.43,0);box(group,.12,.18,.12,0x8c6a46,-.25,.32,0);box(group,.12,.18,.12,0x8c6a46,.25,.32,0)}group.visible=false;walkers.push({group,path:[],step:0})}
    const patrol:THREE.Group[]=[];for(let i=0;i<3;i++){const g=new THREE.Group();staticObjects.add(g);box(g,.18,.28,.13,0xc73026,0,.31,0);sphere(g,.1,0xd8ad83,0,.54,0);box(g,.19,.06,.15,0x1f1c1c,0,.64,0);box(g,.025,.65,.025,0x7d6141,.16,.42,0);mesh(g,new THREE.ConeGeometry(.035,.1,4),0xa7a39a,.16,.8,0);patrol.push(g)}
    const cart=new THREE.Group();staticObjects.add(cart);box(cart,.55,.23,.35,0x795534,0,.35,0);box(cart,.35,.2,.3,0x9d7546,0,.55,0);for(const dx of [-.22,.22])for(const dz of [-.2,.2]){const wheel=mesh(cart,new THREE.CylinderGeometry(.12,.12,.05,8),0x332c24,dx,.16,dz);wheel.rotation.x=Math.PI/2}box(cart,.45,.24,.2,0x79573d,.55,.4,0);sphere(cart,.12,0x79573d,.82,.49,0);cart.visible=false;
    // Decorative machines use procedural geometry and follow separate field rows.
    const farmVehicles:THREE.Group[]=[];
    for(let i=0;i<2;i++){
      const vehicle=new THREE.Group();staticObjects.add(vehicle);farmVehicles.push(vehicle);
      const body=i===0?0x398a50:0xd1a83d;
      box(vehicle,.74,.28,.43,body,0,.4,0);box(vehicle,.34,.33,.38,body,-.12,.7,0);
      box(vehicle,.24,.18,.39,0xa9dce2,-.12,.72,0);box(vehicle,.43,.06,.48,0x485b50,-.12,.91,0);
      box(vehicle,.32,.16,.36,body,.43,.35,0);
      for(const x of [-.26,.32])for(const z of [-.25,.25]){const wheel=mesh(vehicle,new THREE.CylinderGeometry(x<0?.19:.13,x<0?.19:.13,.1,10),0x333b36,x,x<0?.19:.13,z);wheel.rotation.x=Math.PI/2}
      if(i===1){box(vehicle,.13,.15,.9,0xb58527,.55,.25,0);for(const z of [-.35,-.18,0,.18,.35])box(vehicle,.18,.06,.025,0x536457,.66,.17,z)}
    }
    let lastDelivery=callbacks.current.deliverySignal,cartStarted=0;const archers:THREE.Group[]=[];
    const guards:THREE.Group[]=[];for(let i=0;i<2;i++){const g=new THREE.Group();staticObjects.add(g);box(g,.19,.28,.12,0x9d3c35,0,.31,0);sphere(g,.1,0xe5b891,0,.54,0);box(g,.16,.07,.14,0x352f2b,0,.65,0);guards.push(g)}
    let roadTiles:Point[]=[];let roadSignature='';
    function updateRoads(){const next=roads(state.current),key=next.map(p=>p.x+','+p.y).join(';');if(key!==roadSignature){roadSignature=key;roadTiles=next;for(const w of walkers){w.path=[];w.step=0}}}
    const ambientCount=36,ambientPositions=new Float32Array(ambientCount*3),ambientGeometry=new THREE.BufferGeometry(),ambientAttribute=new THREE.BufferAttribute(ambientPositions,3);ambientAttribute.setUsage(THREE.DynamicDrawUsage);ambientGeometry.setAttribute('position',ambientAttribute);
    const ambientMaterial=new THREE.PointsMaterial({color:0xf4e0cf,size:.10,transparent:true,opacity:.6,depthWrite:false});const ambientParticles=new THREE.Points(ambientGeometry,ambientMaterial);ambientParticles.frustumCulled=false;world.add(ambientParticles);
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
      const draft=callbacks.current.draft;
      const existing=draft&&(draft.fromStorage?g.planningStorage?.find(b=>b.id===draft.id):g.buildings.find(b=>b.id===draft.id));
      const base=draft?(existing?{width:existing.width??1,height:existing.height??1}:footprint(draft.kind)):{width:1,height:1};
      const width=draft&&draft.rotation%2?base.height:base.width,height=draft&&draft.rotation%2?base.width:base.height;
      const blocked=!canPlace(g,x,y,width,height,draft?.fromStorage?undefined:draft?.id);
      highlight.scale.set(width,1,height);highlight.position.set(x+(width-1)/2,.075,y+(height-1)/2);highlightMaterial.color.setHex(blocked?0xff6b43:0x64efd0);highlight.visible=true;
    };
    const signature=()=>JSON.stringify([callbacks.current.heatmap,callbacks.current.region,Math.floor((state.current.day-1)/90)%4,state.current.rankLevel,state.current.buildings.map(b=>[b.id,b.kind,b.x,b.y,b.rotation,b.level,b.width,b.height,b.terracePlots?.map(p=>[p.crop,p.watered,Math.floor(cropProgress(p)/25)]),b.queue?.map(q=>[q.recipeId,q.startTime,q.duration,Date.now()>=q.startTime+q.duration])]),state.current.plots.map(p=>[p.crop,p.watered,Math.floor(p.growth/25)]),state.current.farmManager?.fields.map(f=>[f.x,f.y,f.width,f.height,f.task,f.cropId,Math.floor((f.progress??0)/10),Math.floor(f.soil.moisture/5),Math.floor(f.soil.weeds/5),f.soil.nitrogen,f.soil.phosphorus,f.soil.potassium,f.soil.pH]),state.current.citizens.map(c=>[c.id,c.role]),state.current.farmManager?.machinery.map(m=>[m.id,m.type]),state.current.unlockedRegions]);
    let previous='';const knownBuildings=new Set<number>();let firstBuild=true;
    let disposed=false;const buildingSprites=new Map<string,THREE.SpriteMaterial>(),buildingTextures=new Map<string,THREE.Texture>();
    const dustCount=12,dustPositions=new Float32Array(dustCount*3),dustGeometry=new THREE.BufferGeometry(),dustAttribute=new THREE.BufferAttribute(dustPositions,3);dustAttribute.setUsage(THREE.DynamicDrawUsage);dustGeometry.setAttribute('position',dustAttribute);
    const dustMaterial=new THREE.PointsMaterial({color:0xcdb890,size:.13,transparent:true,opacity:.65,depthWrite:false});const dust=new THREE.Points(dustGeometry,dustMaterial);dust.visible=false;dust.frustumCulled=false;world.add(dust);let dustUntil=0,dustX=0,dustZ=0;
    function puff(x:number,z:number){dustX=x;dustZ=z;dustUntil=performance.now()+500;dust.visible=true}

    function rebuild(){
      while(dynamic.children.length){const o=dynamic.children[0];dynamic.remove(o);o.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const i=geometries.indexOf(obj.geometry);if(i>=0)geometries.splice(i,1)}})}
      const g=state.current;
      const keepSpriteMaterial=MAIN_KEEP.sprite&&buildingSprites.get(MAIN_KEEP.sprite.src);
      if(keepSpriteMaterial&&MAIN_KEEP.sprite){const keep=new THREE.Sprite(keepSpriteMaterial);keep.center.set(.5,0);keep.scale.set(MAIN_KEEP.sprite.width,MAIN_KEEP.sprite.height,1);keep.position.set(4,.06,3);keep.raycast=()=>{};dynamic.add(keep);
        for(const dx of [-.36,.36])sphere(dynamic,.045,0xffc36c,4+dx,.72,3+.28).material=glow;
      }else building(dynamic,'Nhà ở',4,3,1,true);

      smokeSources=g.buildings.filter(b=>b.kind==='Bếp lửa'||b.kind==='Lò rèn'||!!b.queue?.some(q=>Date.now()>=q.startTime&&Date.now()<q.startTime+q.duration)).slice(0,12).map(b=>({x:b.x,z:b.y,height:b.kind==='Lò rèn'?1.15:.35}));
      trees.length=0;archers.length=0;syncRegions();updateHighlight();updateRoads();
      for(const b of g.buildings){const group=new THREE.Group();group.userData.tile={x:b.x,y:b.y};group.userData.buildingId=b.id;if(!firstBuild&&!knownBuildings.has(b.id)){group.userData.bounceUntil=performance.now()+500;puff(b.x,b.y)}knownBuildings.add(b.id);dynamic.add(group);
        const size=dimensions(b);group.position.set(b.x+(size.width-1)/2,0,b.y+(size.height-1)/2);
        if(['Đường đất','Đường lát đá','Hàng rào','Tường thành đá'].includes(b.kind)){
          const mask=neighborMask(g,b.kind,b.x,b.y),road=b.kind==='Đường đất'||b.kind==='Đường lát đá',color=b.kind==='Đường đất'?0x5a523c:b.kind==='Đường lát đá'?0x6b6c68:b.kind==='Hàng rào'?0x5b4030:0x4a4b49;
          if(road){box(group,.55,.045,.55,color,0,.075,0);if(mask&1)box(group,.55,.045,.5,color,0,.075,-.25);if(mask&2)box(group,.5,.045,.55,color,.25,.075,0);if(mask&4)box(group,.55,.045,.5,color,0,.075,.25);if(mask&8)box(group,.5,.045,.55,color,-.25,.075,0)}
          else{const h=b.kind==='Hàng rào'?.55:.85;box(group,.18,h,.18,color,0,h/2,0);if(mask&1)box(group,.16,h,.5,color,0,h/2,-.25);if(mask&2)box(group,.5,h,.16,color,.25,h/2,0);if(mask&4)box(group,.16,h,.5,color,0,h/2,.25);if(mask&8)box(group,.5,h,.16,color,-.25,h/2,0);if(b.kind==='Tường thành đá'){box(group,.22,.07,.22,0x8b8980,0,h+.04,0);for(const [dx,dz] of [[0,-.35],[.35,0],[0,.35],[-.35,0]])if((dx===0&&dz<0&&(mask&1))||(dx>0&&(mask&2))||(dz>0&&(mask&4))||(dx<0&&(mask&8)))box(group,.14,.14,.14,0x777970,dx,h+.1,dz);box(group,.1,.05,.6,0x765439,.15,h-.12,0)}}
        }else{const model=new THREE.Group();group.add(model);model.rotation.y=-b.rotation*Math.PI/2;model.scale.set(b.width??1,1,b.height??1);const spriteDef=BUILDINGS[b.kind].sprite,spriteMaterial=spriteDef&&b.rotation%4===0&&buildingSprites.get(spriteDef.src);
        if(spriteDef&&spriteMaterial){const sprite=new THREE.Sprite(spriteMaterial);sprite.center.set(.5,0);sprite.scale.set(spriteDef.width,spriteDef.height,1);sprite.userData.tile={x:b.x,y:b.y};model.add(sprite);for(const [x,h,z] of BUILDINGS[b.kind].lanterns)sphere(model,.045,0xffc36c,x,h,z).material=glow}else building(model,b.kind,0,0,b.level??1);if(b.kind==='Tháp canh gỗ'&&archers.length<32){for(const [dx,dz] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]]){const a=new THREE.Group();a.position.set(dx,1.7,dz);model.add(a);box(a,.07,.12,.06,0xc73026,0,.08,0);sphere(a,.045,0xd8ad83,0,.18,0);box(a,.018,.2,.018,0x886642,.06,.12,0);archers.push(a)}}if(b.kind==='Luống bậc thang')b.terracePlots?.forEach((plot,i)=>{const progress=cropProgress(plot);if(progress>0)for(const dz of [-.12,.12])mesh(model,new THREE.ConeGeometry(.07,.12+progress*.001,5),progress>=100?0xbca04e:0x466233,(i-1)*.29,.35,dz)});const job=b.queue?.[0];if(job&&Date.now()<job.startTime+job.duration){const frame=box(group,.58,.08,.035,0x1f1c1c,0,1.9,0);frame.userData.progressFrame=true;const bar=box(group,.52,.045,.04,0xd9a44a,0,1.9,.025);bar.userData.progressJob=job}if(job&&Date.now()>=job.startTime+job.duration){const recipe=RECIPES.find(r=>r.id===job.recipeId),material=recipe&&productMaterials.get(recipe.output);if(material){const bubble=new THREE.Sprite(material);bubble.position.set(0,2.1,0);bubble.scale.set(.65,.65,1);bubble.userData.productBubble=true;group.add(bubble)}}} 
      }
      for(const [x,z] of [[1,2],[2,1],[12,2],[13,4],[1,10],[12,11],[3,13],[13,12]]){const group=new THREE.Group();group.position.set(x,0,z);tree(group,0,0);dynamic.add(group);trees.push(group)}
      const cropInstances=new Map<number,{mesh:THREE.InstancedMesh;count:number}>();
      for(const color of [0xdcb75a,0x74a75c]){const geometry=new THREE.ConeGeometry(1,1,5);const instance=new THREE.InstancedMesh(geometry,mat(color),108);instance.castShadow=true;dynamic.add(instance);cropInstances.set(color,{mesh:instance,count:0})}
      const furrowGeometry=new THREE.BoxGeometry(.92,.045,.09),furrows=new THREE.InstancedMesh(furrowGeometry,mat(0x8e6747),144);dynamic.add(furrows);let furrowCount=0;const furrowMatrix=new THREE.Matrix4();
      const cropMatrix=new THREE.Matrix4(),cropPosition=new THREE.Vector3(),cropScale=new THREE.Vector3(),cropRotation=new THREE.Quaternion();
      g.plots.forEach((p,i)=>{const x=5+i%6,z=5+Math.floor(i/6);const tile=tiles[z*14+x];const overlay=callbacks.current.heatmap,soil=g.farmManager?.fields.find(f=>x>=f.x&&x<f.x+f.width&&z>=f.y&&z<f.y+f.height)?.soil;const gradient=(value:number)=>{const n=Math.max(0,Math.min(4,Math.round(value*4)));return [0xe47556,0xe5b65c,0xd4d777,0x89c88d,0x459b90][n]};tile.material=overlay==='moisture'?mat(soil?gradient(soil.moisture/100):p.watered?0x368fc0:0xe4b961):overlay==='fertility'?mat(soil?gradient((soil.nitrogen+soil.phosphorus+soil.potassium)/300):0x9da9a3):overlay==='ph'?mat(soil?gradient(1-Math.min(1,Math.abs(soil.pH-6.5)/2)):0x9da9a3):textured.get(!p.watered&&p.growth<=0?'grass':p.watered?'soilWet':'soilDry')!;if(p.watered||p.growth>0)for(const dz of [-.33,-.11,.11,.33]){furrowMatrix.makeTranslation(x,.085,z+dz);furrows.setMatrixAt(furrowCount++,furrowMatrix)}if(p.growth>2){const size=.1+Math.min(p.growth,100)*.0025;const group=cropInstances.get(p.growth>=75?0xdcb75a:0x74a75c)!;for(const [dx,dz] of [[-.17,0],[.14,.12],[0,-.15]]){cropPosition.set(x+dx,size*.75+.08,z+dz);cropScale.set(size*.45,size*1.5,size*.45);cropMatrix.compose(cropPosition,cropRotation,cropScale);group.mesh.setMatrixAt(group.count++,cropMatrix)}}});
      furrows.count=furrowCount;furrows.instanceMatrix.needsUpdate=true;
      for(const group of cropInstances.values()){group.mesh.count=group.count;group.mesh.instanceMatrix.needsUpdate=true}

      for(const f of g.farmManager?.fields??[]){
        const group=new THREE.Group();group.userData.tile={x:f.x,y:f.y};dynamic.add(group);
        const mode=callbacks.current.heatmap,soil=f.soil,gradient=(v:number)=>[0xe47556,0xe5b65c,0xd4d777,0x89c88d,0x459b90][Math.max(0,Math.min(4,Math.round(v*4)))];
        const color=mode==='moisture'?gradient(soil.moisture/100):mode==='fertility'?gradient((soil.nitrogen+soil.phosphorus+soil.potassium)/300):mode==='ph'?gradient(1-Math.min(1,Math.abs(soil.pH-6.5)/2)):soil.moisture>60?0x74533a:0xa57a50;
        box(group,f.width-.04,.08,f.height-.04,color,f.x+(f.width-1)/2,.085,f.y+(f.height-1)/2);
        if(f.task==='growing'||f.task==='ready_harvest'||f.task==='harvesting'){
          const geometry=new THREE.ConeGeometry(.13,.35,5),m=new THREE.InstancedMesh(geometry,mat(f.task==='growing'?0x70a751:0xe0ba4b),f.width*f.height);let k=0;const matrix=new THREE.Matrix4();
          for(let yy=0;yy<f.height;yy++)for(let xx=0;xx<f.width;xx++){matrix.makeTranslation(f.x+xx,.3,f.y+yy);m.setMatrixAt(k++,matrix)}m.instanceMatrix.needsUpdate=true;group.add(m);
        }
      }
      for(const machine of g.farmManager?.machinery??[]){const group=new THREE.Group();group.userData.machineId=machine.id;group.position.set(machine.x??0,.1,machine.y??0);dynamic.add(group);box(group,.55,.22,.35,machine.type==='harvester'?0xd4a836:0x3e985c,0,.34,0);box(group,.25,.24,.32,0xa9dce2,-.1,.57,0);for(const dx of [-.2,.2])for(const dz of [-.2,.2]){const wheel=mesh(group,new THREE.CylinderGeometry(.12,.12,.08,8),0x333b36,dx,.12,dz);wheel.rotation.x=Math.PI/2}}
      firstBuild=false;addHalos(dynamic);
      for(const c of g.citizens){const group=new THREE.Group();group.userData.citizen=c.id;const position=citizenPositions.get(c.id)??{x:c.x,z:c.y};group.position.set(position.x,0,position.z);dynamic.add(group);sphere(group,.14,0xf3c6a0,0,.55,0);box(group,.24,.28,.16,0x628fab,0,.34,0);sphere(group,.17,0xc89752,0,.69,0);}
    }
    const velocity=new THREE.Vector3(),inertiaStep=new THREE.Vector3();
    const skyDay=new THREE.Color(0xc6e3f2),skyNight=new THREE.Color(0x1d292a),skyColor=new THREE.Color();
    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let last=0,lastUI=0,frame=0;
    const loop=(t:number)=>{const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height){frame=requestAnimationFrame(loop);return}if(canvas.width!==Math.round(rect.width*renderer.getPixelRatio())||canvas.height!==Math.round(rect.height*renderer.getPixelRatio()))renderer.setSize(rect.width,rect.height,false);zoom+= (targetZoom-zoom)*.12;const aspect=rect.width/rect.height;camera.left=-10*aspect/zoom;camera.right=10*aspect/zoom;camera.top=10/zoom;camera.bottom=-10/zoom;camera.updateProjectionMatrix();const dt=last?Math.min((t-last)/1000,.1):0;if(last)advance(state.current,(t-last)/1000);last=t;const next=signature();if(next!==previous){rebuild();previous=next}for(const obj of dynamic.children){if(obj.userData.machineId){const m=state.current.farmManager?.machinery.find(item=>item.id===obj.userData.machineId);if(m)obj.position.set(m.x??0,.1,m.y??0)}if(obj.userData.bounceUntil){const phase=1-Math.max(0,obj.userData.bounceUntil-t)/500;if(phase>=1){obj.scale.set(1,1,1);delete obj.userData.bounceUntil}else{const pulse=Math.sin(phase*Math.PI*3)*(1-phase)*.12;obj.scale.set(1+pulse,1-pulse,1+pulse)}}for(const child of obj.children){if(child.userData.productBubble)child.position.y=2.1+Math.sin(t*.004)*.08;if(child.userData.progressJob){const job=child.userData.progressJob;const progress=THREE.MathUtils.clamp((Date.now()-job.startTime)/job.duration,0,1);child.scale.x=Math.max(.001,progress);child.position.x=(progress-1)*.26}};if(obj.userData.citizen){const citizen=state.current.citizens.find(c=>c.id===obj.userData.citizen);if(citizen){const dx=citizen.x-obj.position.x,dz=citizen.y-obj.position.z;const moving=dx*dx+dz*dz>.000025;const alpha=1-Math.exp(-dt*9);obj.position.x=THREE.MathUtils.lerp(obj.position.x,citizen.x,alpha);obj.position.z=THREE.MathUtils.lerp(obj.position.z,citizen.y,alpha);obj.position.y=moving?Math.abs(Math.sin(t*.012+citizen.id))*.045:0;citizenPositions.set(citizen.id,{x:obj.position.x,z:obj.position.z})}}}for(let i=0;i<trees.length;i++)trees[i].rotation.z=Math.sin(t*.0008+i)*.018;
      for(let i=0;i<farmVehicles.length;i++){const phase=(t*.000055+i*.47)%1,trip=phase<.5?phase*2:(1-phase)*2;farmVehicles[i].position.set(5+trip*5,.09,i===0?5.2:10.1);farmVehicles[i].rotation.y=phase<.5?0:Math.PI}
      particles.visible=smokeSources.length>0;
      if(particles.visible){for(let i=0;i<particleCount;i++){const source=smokeSources[i%smokeSources.length];const age=(t*.00018+i*.618)%1;const j=i*3;particlePositions[j]=source.x+Math.sin(i*7+age*5)*.07+age*.1;particlePositions[j+1]=source.height+age*1.1;particlePositions[j+2]=source.z+Math.cos(i*3+age*4)*.06}particleAttribute.needsUpdate=true}
      for(let i=0;i<walkers.length;i++){const w=walkers[i];if(roadTiles.length<2){w.group.visible=false;continue}if(w.path.length<2||w.step>=w.path.length){const start=w.path[Math.min(w.step,w.path.length-1)]??roadTiles[(i*3)%roadTiles.length],home=state.current.buildings.find(b=>b.kind==='Nhà ở'),mill=state.current.buildings.find(b=>b.kind==='Cối xay');const targets=[{x:home?.x??3,y:home?.y??3},{x:5,y:5},{x:mill?.x??4,y:mill?.y??5},{x:4,y:3}];w.group.userData.destination=((w.group.userData.destination??i)+1)%targets.length;const target=targets[w.group.userData.destination];let end=roadTiles.reduce((best,p)=>Math.abs(p.x-target.x)+Math.abs(p.y-target.y)<Math.abs(best.x-target.x)+Math.abs(best.y-target.y)?p:best,roadTiles[0]);if(end.x===start.x&&end.y===start.y)end=roadTiles[(roadTiles.indexOf(end)+1)%roadTiles.length];w.path=roadPath(roadTiles,start,end);w.step=0;if(w.path.length<2){w.group.visible=false;continue}w.group.position.set(start.x,0,start.y)}w.group.visible=true;const goal=w.path[w.step+1];if(goal){const dx=goal.x-w.group.position.x,dz=goal.y-w.group.position.z,d=Math.hypot(dx,dz),amount=Math.min(d,dt*.7);if(d>0){w.group.position.x+=dx/d*amount;w.group.position.z+=dz/d*amount;w.group.rotation.y=Math.atan2(dx,dz)}w.group.position.y=Math.abs(Math.sin(t*.01+i))*.025;if(d<.02)w.step++}else w.step=w.path.length}
      for(let i=0;i<archers.length;i++)archers[i].rotation.y=Math.sin(t*.0008+i)*.22;
      const path=[{x:3,y:4},{x:11,y:4},{x:11,y:11},{x:3,y:11}],segment=(t*.00012)%4,leg=Math.floor(segment),fraction=segment-leg,a=path[leg],b=path[(leg+1)%4],dx=b.x-a.x,dz=b.y-a.y;
      for(let i=0;i<patrol.length;i++){const p=patrol[i];p.visible=false;const offset=(i-1)*.25;p.position.set(a.x+dx*fraction+(dz?offset:0),Math.abs(Math.sin(t*.01+i))*.025,a.y+dz*fraction+(dx?offset:0));p.rotation.y=Math.atan2(dx,dz)}
      if(callbacks.current.deliverySignal!==lastDelivery){lastDelivery=callbacks.current.deliverySignal;cartStarted=t;cart.visible=true}if(cart.visible){const p=(t-cartStarted)/7000;if(p>=1)cart.visible=false;else{const gate=state.current.buildings.find(b=>b.kind==="Cổng thành lớn");if(gate){const across=gate.rotation%2===1;cart.position.set(gate.x+1+(across?(p-.5)*5:0),0,gate.y+1+(across?0:(p-.5)*5));cart.rotation.y=across?Math.PI/2:0}else{cart.position.set(6.5,0,-10+p*14);cart.rotation.y=0}}}
      for(let i=0;i<guards.length;i++){guards[i].visible=false;guards[i].position.set(1+((t*.0005+i*6)%11),.91,i?13.45:-.45)}
      for(let i=0;i<ambientCount;i++){const j=i*3,phase=(t*.00007+i*.37)%1;ambientPositions[j]=i%2?14+phase*9:-1+(i*13%14);ambientPositions[j+1]=i%2?-.75+Math.sin(t*.002+i)*.06:1.8-phase*1.6;ambientPositions[j+2]=i%2?23+(i%5)*.35:1+(i*7%12)}ambientAttribute.needsUpdate=true;
      if(dustUntil>t){const age=1-(dustUntil-t)/500;for(let i=0;i<dustCount;i++){const a=i/dustCount*Math.PI*2,j=i*3;dustPositions[j]=dustX+Math.cos(a)*age*.6;dustPositions[j+1]=.1+Math.sin(age*Math.PI)*.3;dustPositions[j+2]=dustZ+Math.sin(a)*age*.6}dustAttribute.needsUpdate=true;dustMaterial.opacity=(1-age)*.65}else dust.visible=false;
      const time=state.current.time;if(callbacks.current.draft){hoveredTile={x:callbacks.current.draft.x,y:callbacks.current.draft.y};updateHighlight()}if(!pointers.size&&velocity.lengthSq()>.000001){const damping=Math.exp(-dt*8);inertiaStep.copy(velocity).multiplyScalar(Math.min(dt*60,2));camera.position.add(inertiaStep);center.add(inertiaStep);camera.lookAt(center);velocity.multiplyScalar(damping)}
      const night=callbacks.current.lighting==='night'?1:callbacks.current.lighting==='day'?0:THREE.MathUtils.smoothstep(time,2350,2700)*(1-THREE.MathUtils.smoothstep(time,3450,3600));const season=Math.floor((state.current.day-1)/90)%4;const raining=state.current.weather==='Mưa nhẹ';textured.get('grass')!.color.setHex(callbacks.current.region==='america'?0xccebb1:callbacks.current.region==='europe'?0xd9e8d4:[0xffffff,0xf5f3d6,0xd8bd83,0xd8e4df][season]);textured.get('soilDry')!.color.setHex(raining?0xc1c7bd:season===3?0xd8ded8:0xffffff);textured.get('soilWet')!.color.setHex(raining?0xc3d0ce:0xffffff);sun.color.set(raining?0xd4e5ee:season===2?0xffdfac:season===3?0xe8f2ff:palette.light.sun);sun.intensity=(raining?.62:.9)-.35*night;ambient.intensity=1.25-.3*night;fill.intensity=.48-.18*night;const flicker=.92+.06*Math.sin(t*.006)+.025*Math.sin(t*.017);glow.emissiveIntensity=(1.25+.55*night)*flicker;haloMaterial.opacity=(.35+.2*night)*flicker;skyColor.copy(skyDay).lerp(skyNight,night);(scene.background as THREE.Color).copy(skyColor);(scene.fog as THREE.FogExp2).color.copy(skyColor);renderer.render(scene,camera);if(t-lastUI>500){callbacks.current.onUpdate();lastUI=t}frame=requestAnimationFrame(loop)};
    const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}else if(!frame){catchUpOffline(state.current);last=0;frame=requestAnimationFrame(loop)}};
    document.addEventListener('visibilitychange',visibility);
    if(!document.hidden)frame=requestAnimationFrame(loop);
    const hit=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);for(const intersection of ray.intersectObjects([dynamic,...tiles],true)){let obj:THREE.Object3D|null=intersection.object;while(obj&&obj!==scene){if(obj.userData.tile)return obj.userData.tile as {x:number;y:number};if(typeof obj.userData.x==='number')return obj.userData as {x:number;y:number};obj=obj.parent}}return undefined};
    const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.055),groundPoint=new THREE.Vector3();
    const hoverGround=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(groundPlane,groundPoint)){hoveredTile=null;updateHighlight();return}const x=Math.floor(groundPoint.x+.5),y=Math.floor(groundPoint.z+.5);hoveredTile=(x>=MAP_MIN&&x<=MAP_MAX&&y>=MAP_MIN&&y<=MAP_MAX)?{x,y}:null;updateHighlight()};
    const pointers=new Map<number,{x:number;y:number}>();
    let drag:{x:number;y:number;lastX:number;lastY:number;moved:boolean}|null=null;
    let pinchDistance=0;let orbiting=false;let farmDragging=false;let fieldStart:{x:number;y:number}|null=null;const visited=new Set<string>();
    const pan=(dx:number,dy:number)=>{const scale=20/(Math.max(canvas.clientHeight,1)*zoom);const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0);const forward=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1);forward.y=0;forward.normalize();const delta=right.multiplyScalar(-dx*scale).add(forward.multiplyScalar(dy*scale));velocity.copy(delta);camera.position.add(delta);center.add(delta);camera.lookAt(center)};
    const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId);orbiting=e.button===2;farmDragging=false;if(!orbiting&&callbacks.current.drawingField){hoverGround(e);fieldStart=hoveredTile?{...(hoveredTile as {x:number;y:number})}:null;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});return}visited.clear();if(!orbiting&&callbacks.current.farmAction){hoverGround(e);const p=hoveredTile as {x:number;y:number}|null;if(p&&((p.x>=5&&p.x<11&&p.y>=5&&p.y<11)||terracePlotAt(state.current,p.x,p.y))){farmDragging=true;visited.add(p.x+','+p.y);callbacks.current.onFarmDrag(p.x,p.y,callbacks.current.farmAction)}}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});velocity.set(0,0,0);if(pointers.size===1)drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};else{drag=null;const p=[...pointers.values()];pinchDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);highlight.visible=false}};
    const move=(e:PointerEvent)=>{if(fieldStart&&pointers.has(e.pointerId)){hoverGround(e);const end=hoveredTile as {x:number;y:number}|null;if(end){const w=Math.abs(end.x-fieldStart.x)+1,h=Math.abs(end.y-fieldStart.y)+1;highlight.scale.set(w,1,h);highlight.position.set(Math.min(end.x,fieldStart.x)+(w-1)/2,.09,Math.min(end.y,fieldStart.y)+(h-1)/2);highlightMaterial.color.setHex(0x35b878);highlight.visible=true}return}if(pointers.has(e.pointerId)){pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(farmDragging&&pointers.size===1){hoverGround(e);const p=hoveredTile as {x:number;y:number}|null,action=callbacks.current.farmAction;if(p&&action){const key=p.x+','+p.y;if(!visited.has(key)){visited.add(key);callbacks.current.onFarmDrag(p.x,p.y,action)}}return}if(pointers.size>=2){const p=[...pointers.values()],distance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(pinchDistance>0)targetZoom=THREE.MathUtils.clamp(targetZoom*distance/pinchDistance,.38,2);pinchDistance=distance;return}if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){highlight.visible=false;if(orbiting){const offset=camera.position.clone().sub(center);const spherical=new THREE.Spherical().setFromVector3(offset);spherical.theta-=(e.clientX-drag.lastX)*.006;spherical.phi=THREE.MathUtils.clamp(spherical.phi+(e.clientY-drag.lastY)*.006,.35,1.35);camera.position.copy(center).add(new THREE.Vector3().setFromSpherical(spherical));camera.lookAt(center)}else pan(e.clientX-drag.lastX,e.clientY-drag.lastY)}drag.lastX=e.clientX;drag.lastY=e.clientY}return}hoverGround(e);const pos=hit(e);if(!pos){setHover(null);return}const g=state.current,b=g.buildings.find(b=>b.x===pos.x&&b.y===pos.y),p=pos.x>=5&&pos.x<11&&pos.y>=5&&pos.y<11?g.plots[(pos.y-5)*6+pos.x-5]:null;const label=b&&['Nhà ở','Chuồng gà','Chuồng gia súc','Ao cá'].includes(b.kind)?b.kind+' · Level '+(b.level??1):p?'Ruộng vườn · Level '+(p.level??1):'';const r=canvas.getBoundingClientRect();setHover(label?{x:e.clientX-r.left,y:e.clientY-r.top,label}:null)};
    const up=(e:PointerEvent)=>{if(fieldStart){hoverGround(e);const end=hoveredTile as {x:number;y:number}|null;if(end)callbacks.current.onFieldCreate(fieldStart,end);fieldStart=null;highlight.visible=false;pointers.delete(e.pointerId);drag=null;return}pointers.delete(e.pointerId);if(farmDragging){farmDragging=false;drag=null;return}if(drag&&!drag.moved&&!orbiting){hoverGround(e);const pos=hit(e)??(hoveredTile?{x:hoveredTile.x,y:hoveredTile.y}:undefined);if(pos){const target=dynamic.children.find(o=>o.userData.tile?.x===pos.x&&o.userData.tile?.y===pos.y);if(target){target.userData.bounceUntil=performance.now()+500;puff(pos.x,pos.y)}const region=regionAt(pos.x,pos.y);if(region&&!isUnlocked(state.current,pos.x,pos.y))callbacks.current.onRegion(region.id);else callbacks.current.onTile(pos.x,pos.y)}}drag=null;pinchDistance=0;orbiting=false};
    const wheel=(e:WheelEvent)=>{e.preventDefault();targetZoom=THREE.MathUtils.clamp(targetZoom-e.deltaY*.001,.38,2)};
    const leave=()=>{hoveredTile=null;highlight.visible=false;setHover(null)};
    const cancel=(e:PointerEvent)=>{pointers.delete(e.pointerId);fieldStart=null;farmDragging=false;drag=null;pinchDistance=0;velocity.set(0,0,0);leave()};
    const contextMenu=(e:MouseEvent)=>e.preventDefault();canvas.addEventListener('contextmenu',contextMenu);
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('wheel',wheel,{passive:false});
    return()=>{document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('contextmenu',contextMenu);disposed=true;for(const material of buildingSprites.values())material.dispose();for(const texture of buildingTextures.values())texture.dispose();cancelAnimationFrame(frame);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('wheel',wheel);for(const g of geometries)g.dispose();for(const m of mats.values())m.dispose();for(const m of textured.values())m.dispose();for(const t of textures.values())t.dispose();glow.dispose();haloMaterial.dispose();haloTexture.dispose();for(const material of productMaterials.values())material.dispose();for(const texture of productTextures)texture.dispose();fogMaterial.dispose();highlightGeometry.dispose();highlightMaterial.dispose();particleGeometry.dispose();particleMaterial.dispose();ambientGeometry.dispose();ambientMaterial.dispose();dustGeometry.dispose();dustMaterial.dispose();renderer.dispose()};
  },[state,canvasRef]);
  return <><canvas ref={canvasRef} className="absolute inset-0 h-full w-full canvas-wrap" aria-label="Bản đồ điền trang 3D tương tác"/>{hover&&<div className="pointer-events-none absolute z-20 rounded-lg bg-[#435c40]/95 px-3 py-2 text-xs font-semibold text-white" style={{left:hover.x+12,top:Math.max(8,hover.y-35)}}>{hover.label}</div>}{error&&<div className="absolute inset-0 flex items-center justify-center bg-[#e9eddd] text-sm text-[#53684e]">{error}</div>}</>;
}

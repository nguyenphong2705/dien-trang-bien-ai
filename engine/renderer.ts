import { BuildingKind, GameState } from '@/types/game';
import { assets, DrawContext, SpriteName } from './AssetManager';

export const TILE = 42;
export type Camera = { x: number; y: number; zoom: number };
export function iso(x: number, y: number) {
  return { x: (x - y) * TILE, y: (x + y) * TILE * .5 };
}

type BufferCanvas = OffscreenCanvas | HTMLCanvasElement;
type RenderItem = { x: number; footY: number; width: number; height: number; name: SpriteName; sway?: number; shadow?: boolean; label?: string; fence?: {dx:number;dy:number} };
const groundChunks = new Map<string, BufferCanvas>();
let shadowTexture: BufferCanvas | undefined;
let particleTexture: BufferCanvas | undefined;

function buffer(width: number, height: number): BufferCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  return canvas;
}
function context(canvas: BufferCanvas): DrawContext {
  return canvas.getContext('2d') as DrawContext;
}
function cameraOrigin(w: number, h: number, camera: Camera) {
  return { x: w / 2 + camera.x, y: h * .16 + camera.y };
}
function screenToGrid(x: number, y: number) {
  return { x: (x / TILE + y / (TILE * .5)) / 2, y: (y / (TILE * .5) - x / TILE) / 2 };
}

const CHUNK=8, CHUNK_LEFT=-369, CHUNK_TOP=-45, CHUNK_WIDTH=738, CHUNK_HEIGHT=414;
function groundChunk(cx:number,cy:number):BufferCanvas {
  const key=cx+':'+cy, cached=groundChunks.get(key);
  if(cached){groundChunks.delete(key);groundChunks.set(key,cached);return cached;}
  const canvas=buffer(CHUNK_WIDTH,CHUNK_HEIGHT), c=context(canvas);
  c.translate(-CHUNK_LEFT,-CHUNK_TOP);
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
    const p=iso(x,y);
    assets.draw(c,'grass',p.x,p.y+70,115,98);
  }
  groundChunks.set(key,canvas);
  if(groundChunks.size>48)groundChunks.delete(groundChunks.keys().next().value!);
  return canvas;
}
// Cache từng vùng nền tĩnh trong OffscreenCanvas; kéo và zoom không vẽ lại từng ô đất.
function ground(c:CanvasRenderingContext2D,w:number,h:number,camera:Camera) {
  c.fillStyle = '#aebd6a'; c.fillRect(0, 0, w, h);
  const origin = cameraOrigin(w, h, camera);
  const corners = [[0,0], [w,0], [0,h], [w,h]].map(([x,y]) =>
    screenToGrid((x-origin.x)/camera.zoom, (y-origin.y)/camera.zoom));
  const minX = Math.floor(Math.min(...corners.map(p=>p.x))/CHUNK) - 1;
  const maxX = Math.ceil(Math.max(...corners.map(p=>p.x))/CHUNK) + 1;
  const minY = Math.floor(Math.min(...corners.map(p=>p.y))/CHUNK) - 1;
  const maxY = Math.ceil(Math.max(...corners.map(p=>p.y))/CHUNK) + 1;
  c.save();
  c.translate(origin.x, origin.y); c.scale(camera.zoom, camera.zoom);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const p = iso(x*CHUNK,y*CHUNK);
    if(!visible(p.x,p.y+CHUNK_HEIGHT+CHUNK_TOP,CHUNK_WIDTH,CHUNK_HEIGHT,origin,camera.zoom,w,h))continue;
    c.drawImage(groundChunk(x,y),p.x+CHUNK_LEFT,p.y+CHUNK_TOP);
  }
  c.restore();
}
function shadow(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
  if (!shadowTexture) {
    shadowTexture = buffer(96, 36);
    const s = context(shadowTexture);
    const g = s.createRadialGradient(48,18,1,48,18,45);
    g.addColorStop(0, '#373b2f66'); g.addColorStop(1, '#373b2f00');
    s.translate(0, 4); s.scale(1, .30); s.fillStyle = g; s.fillRect(0, -80, 96, 200);
  }
  c.drawImage(shadowTexture, x-width*.43, y-5, width*.9, width*.25);
}
function visible(x: number, y: number, width: number, height: number, origin: {x:number;y:number}, zoom: number, w: number, h: number) {
  const sx=origin.x+x*zoom, sy=origin.y+y*zoom;
  return sx+width*zoom/2>=0 && sx-width*zoom/2<=w && sy>=0 && sy-height*zoom<=h;
}
function buildingSprite(kind: BuildingKind): SpriteName {
  switch (kind) {
    case 'Nhà ở': return 'house';
    case 'Chuồng gà': return 'coop';
    case 'Chuồng gia súc': case 'Kho': return 'barn';
    case 'Ao cá': return 'pond';
    case 'Đèn lồng': return 'lantern';
    case 'Cây đào': return 'peachTree';
    case 'Hàng rào': return 'fence';
    case 'Bếp lửa': return 'fire';
    default: return 'house';
  }
}
function buildingSize(kind: BuildingKind): [number, number] {
  switch (kind) {
    case 'Nhà ở': case 'Chuồng gà': case 'Chuồng gia súc': case 'Kho': return [112, 112];
    case 'Cây đào': return [105, 112];
    case 'Hàng rào': return [90, 75];
    case 'Ao cá': return [95, 70];
    default: return [72, 78];
  }
}
function floatingParticles(c: CanvasRenderingContext2D, w: number, h: number, time: number) {
  if (!particleTexture) {
    particleTexture = buffer(12,12);
    const p = context(particleTexture), g = p.createRadialGradient(6,6,0,6,6,6);
    g.addColorStop(0,'#ffe9a3aa'); g.addColorStop(1,'#ffe9a300');
    p.fillStyle=g; p.fillRect(0,0,12,12);
  }
  for(let i=0;i<20;i++){
    const x=((i*143+Math.sin(time/1800+i)*22)%w+w)%w;
    const y=(i*79+time*(.008+(i%5)*.004))%h;
    const size=3+(i%4)*2;
    c.globalAlpha=.35+(i%4)*.12;
    c.drawImage(particleTexture,x,y,size,size);
  }
  // Lớp bụi vàng nhẹ trong ánh nắng chiều.
  for(let i=0;i<14;i++){
    const x=((i*191+time*.006)%w+w)%w, y=((i*107+Math.sin(time/1700+i)*20)%h+h)%h;
    c.globalAlpha=.26; c.drawImage(particleTexture,x,y,4,4);
  }
  c.globalAlpha=1;
}

// Fence segments sit on the outer edge of the 0–13 buildable tiles.
function drawBoundaryFence(c:CanvasRenderingContext2D, dx:number, dy:number) {
  c.lineCap='round';
  for (const height of [16,30]) {
    c.strokeStyle='#684126'; c.lineWidth=7;
    c.beginPath(); c.moveTo(0,-height); c.lineTo(dx,dy-height); c.stroke();
    c.strokeStyle='#c48d52'; c.lineWidth=4;
    c.beginPath(); c.moveTo(0,-height-1); c.lineTo(dx,dy-height-1); c.stroke();
  }
  c.strokeStyle='#694329'; c.lineWidth=9;
  c.beginPath(); c.moveTo(0,2); c.lineTo(0,-38); c.stroke();
  c.strokeStyle='#d2a064'; c.lineWidth=5;
  c.beginPath(); c.moveTo(-1,0); c.lineTo(-1,-38); c.stroke();
  c.fillStyle='#e2b577'; c.beginPath(); c.ellipse(-1,-38,4,2.5,0,0,Math.PI*2); c.fill();
}

// Tất cả vật thể được neo ở chân và sắp xếp theo vị trí chân trên trục Y màn hình.
export function render(c: CanvasRenderingContext2D, s: GameState, w: number, h: number, camera: Camera, time: number) {
  c.clearRect(0,0,w,h);
  ground(c,w,h,camera);
  const origin = cameraOrigin(w,h,camera);
  const items: RenderItem[] = [];
  c.save(); c.translate(origin.x,origin.y); c.scale(camera.zoom,camera.zoom);

  for(let y=0;y<6;y++) for(let x=0;x<6;x++){
    const plot=s.plots[y*6+x], p=iso(x+5,y+5);
    if(visible(p.x,p.y+65,110,90,origin,camera.zoom,w,h))
      assets.draw(c,plot.watered?'wetSoil':'drySoil',p.x,p.y+65,110,90);
    if(plot.growth>2){
      const grown=plot.growth>=45;
      const crop=plot.crop==='Đào' ? 'peachTree' : grown ? 'rice' : 'seedling';
      const size=plot.crop==='Đào' ? 36+plot.growth*.4 : 26+plot.growth*.25;
      items.push({x:p.x,footY:p.y+28,width:size,height:size*1.1,name:crop,sway:.018});
    }
  }
  // Use half-tile edges so the fence encloses exactly the interactive grid.
  for(let i=0;i<14;i++) {
    for(const [x1,y1,x2,y2] of [
      [i-.5,-.5,i+.5,-.5], [i-.5,13.5,i+.5,13.5],
      [-.5,i-.5,-.5,i+.5], [13.5,i-.5,13.5,i+.5],
    ]) {
      const a=iso(x1,y1), b=iso(x2,y2);
      items.push({x:a.x,footY:a.y+TILE/2,width:TILE*3,height:65,name:'fence',fence:{dx:b.x-a.x,dy:b.y-a.y}});
    }
  }
  const main=iso(4,3), mainSize=142+(s.palaceLevel-1)*10;
  items.push({x:main.x,footY:main.y+35,width:mainSize,height:mainSize,name:'house',shadow:true});
  for(const b of s.buildings){
    const p=iso(b.x,b.y), size=buildingSize(b.kind);
    items.push({x:p.x,footY:p.y+35,width:size[0],height:size[1],name:buildingSprite(b.kind),shadow:b.kind!=='Ao cá',sway:b.kind==='Cây đào'?.015:undefined});
  }
  const trees: [number,number,SpriteName][] = [[1,2,'pineTree'],[2,1,'pineTree'],[12,2,'autumnTree'],[13,4,'pineTree'],[1,10,'autumnTree'],[12,11,'pineTree'],[3,13,'pineTree'],[13,12,'autumnTree'],[0,6,'pineTree'],[6,0,'autumnTree'],[13,7,'pineTree']];
  for(const [x,y,name] of trees){const p=iso(x,y);items.push({x:p.x,footY:p.y+30,width:100,height:110,name,shadow:true,sway:.01});}
  for(const citizen of s.citizens){
    const p=iso(citizen.x,citizen.y);
    const label=citizen.role==='Nông phu'?'🌱':citizen.role==='Tiều phu'?'🪵':citizen.role==='Người chăn nuôi'?'🐔':'♡';
    items.push({x:p.x,footY:p.y+28,width:39,height:48,name:'farmer',shadow:true,label});
  }
  if(s.animals){
    const p=iso(9.2,3.5);items.push({x:p.x+Math.sin(time/1100)*3,footY:p.y+29,width:34,height:34,name:'rooster',shadow:true});
    if(s.animals>1){const q=iso(9.8,3.7);items.push({x:q.x,footY:q.y+29,width:45,height:45,name:'sheep',shadow:true});}
  }
  items.sort((a,b)=>a.footY-b.footY);
  for(const item of items){
    if(!visible(item.x,item.footY,item.width,item.height,origin,camera.zoom,w,h)) continue;
    if(item.shadow) shadow(c,item.x,item.footY,item.width);
    c.save(); c.translate(item.x,item.footY);
    if(item.sway) c.rotate(Math.sin(time/1500+item.x*.03)*item.sway);
    if(item.fence) drawBoundaryFence(c,item.fence.dx,item.fence.dy);
    else assets.draw(c,item.name,0,0,item.width,item.height);
    c.restore();
    if(item.label){c.font='11px sans-serif';c.textAlign='center';c.fillText(item.label,item.x,item.footY-item.height+4);}
  }
  c.restore();
  const light=c.createLinearGradient(0,0,w,h);
  light.addColorStop(0,'rgba(255,196,99,.20)');light.addColorStop(.6,'rgba(255,229,171,.08)');light.addColorStop(1,'rgba(134,147,87,.05)');
  c.save();c.globalCompositeOperation='soft-light';c.fillStyle=light;c.fillRect(0,0,w,h);c.restore();
  if(s.time>2550){c.fillStyle='rgba(35,49,69,.22)';c.fillRect(0,0,w,h);}
  floatingParticles(c,w,h,time);
}

import type {Building,BuildingKind,GameState} from '@/types/game';
import {isUnlocked} from './map';
import {fieldAt} from './farming';
import {BUILDINGS} from '@/src/data/buildings';

export type Footprint={width:number;height:number};
export function footprint(kind:BuildingKind):Footprint {
  const {width,height}=BUILDINGS[kind];return {width,height};
}
// Old saves have no footprint and retain their original single-tile placement.
export function dimensions(b:Building):Footprint {const w=b.width??1,h=b.height??1;return b.rotation%2?{width:h,height:w}:{width:w,height:h}}
export function cells(x:number,y:number,w:number,h:number){const out:{x:number;y:number}[]=[];for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)out.push({x:x+dx,y:y+dy});return out}
export function terracePlotAt(s:GameState,x:number,y:number){const b=buildingAt(s,x,y);if(!b||b.kind!=='Luống bậc thang')return undefined;const index=b.rotation%2?y-b.y:x-b.x;if(index<0||index>=3)return undefined;return {building:b,index:b.rotation%4>=2?2-index:index}}
export function buildingAt(s:GameState,x:number,y:number){return s.buildings.find(b=>{const d=dimensions(b);return x>=b.x&&x<b.x+d.width&&y>=b.y&&y<b.y+d.height})}
const trees=new Set(['1,2','2,1','12,2','13,4','1,10','12,11','3,13','13,12']);
export function canPlace(s:GameState,x:number,y:number,w:number,h:number,ignoreId?:number){
  return cells(x,y,w,h).every(p=>!fieldAt(s,p.x,p.y)&&isUnlocked(s,p.x,p.y)&&!(p.x===4&&p.y===3)&&!(p.x>=5&&p.x<11&&p.y>=5&&p.y<11)&&!trees.has(`${p.x},${p.y}`)&&!s.buildings.some(b=>{if(b.id===ignoreId)return false;const d=dimensions(b);return p.x>=b.x&&p.x<b.x+d.width&&p.y>=b.y&&p.y<b.y+d.height}));
}
export function neighborMask(s:GameState,kind:BuildingKind,x:number,y:number){
  const same=(dx:number,dy:number)=>s.buildings.some(b=>b.kind===kind&&b.x===x+dx&&b.y===y+dy);
  return (same(0,-1)?1:0)|(same(1,0)?2:0)|(same(0,1)?4:0)|(same(-1,0)?8:0);
}

export type WorldRect={x:number;z:number;width:number;depth:number};
export function rectanglesOverlap(a:WorldRect,b:WorldRect){return Math.abs(a.x-b.x)<(a.width+b.width)/2&&Math.abs(a.z-b.z)<(a.depth+b.depth)/2}
export function canPlaceWorld(rect:WorldRect,obstacles:WorldRect[],limit=98){return Math.abs(rect.x)+rect.width/2<=limit&&Math.abs(rect.z)+rect.depth/2<=limit&&!obstacles.some(other=>rectanglesOverlap(rect,other))}

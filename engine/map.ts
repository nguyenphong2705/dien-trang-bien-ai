import type {GameState} from '@/types/game';

// Preserve the original 14×14 coordinates at the centre of a 32×32 world.
export const MAP_MIN=-9, MAP_MAX=22;
export const REGIONS=[
  {id:'nw',name:'Rừng Tây Bắc',minX:-9,maxX:-1,minY:-9,maxY:-1},
  {id:'n',name:'Đồi phía Bắc',minX:0,maxX:13,minY:-9,maxY:-1},
  {id:'ne',name:'Đồi Đông Bắc',minX:14,maxX:22,minY:-9,maxY:-1},
  {id:'w',name:'Rừng phía Tây',minX:-9,maxX:-1,minY:0,maxY:13},
  {id:'e',name:'Bờ Đông',minX:14,maxX:22,minY:0,maxY:13},
  {id:'sw',name:'Rừng Tây Nam',minX:-9,maxX:-1,minY:14,maxY:22},
  {id:'s',name:'Bờ Nam',minX:0,maxX:13,minY:14,maxY:22},
  {id:'se',name:'Bến sông Đông Nam',minX:14,maxX:22,minY:14,maxY:22},
] as const;
export type RegionId=typeof REGIONS[number]['id'];
export const EXPANSION_COST={coins:150,wood:30,stone:15} as const;
export function regionAt(x:number,y:number){return REGIONS.find(r=>x>=r.minX&&x<=r.maxX&&y>=r.minY&&y<=r.maxY)}
export function inWorld(x:number,y:number){return x>=MAP_MIN&&x<=MAP_MAX&&y>=MAP_MIN&&y<=MAP_MAX}
export function isUnlocked(s:GameState,x:number,y:number){if(!inWorld(x,y))return false;const region=regionAt(x,y);return !region||!!s.unlockedRegions?.includes(region.id)}
export function unlockRegion(s:GameState,id:RegionId):'ok'|'unlocked'|'insufficient'{
  if(s.unlockedRegions?.includes(id))return 'unlocked';
  if(s.coins<EXPANSION_COST.coins||s.wood<EXPANSION_COST.wood||s.stone<EXPANSION_COST.stone)return 'insufficient';
  s.coins-=EXPANSION_COST.coins;s.wood-=EXPANSION_COST.wood;s.stone-=EXPANSION_COST.stone;
  s.unlockedRegions=[...(s.unlockedRegions??[]),id];return 'ok';
}

// New fields use unoccupied unlocked tiles; existing 6×6 plots remain untouched.
export function createField(s:GameState,a:{x:number;y:number},b:{x:number;y:number},regionId='asia'){
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),width=Math.abs(a.x-b.x)+1,height=Math.abs(a.y-b.y)+1;
 if(![x,y,width,height].every(Number.isInteger)||width*height>100)return 'Thửa ruộng tối đa 100 ô';
 for(let yy=y;yy<y+height;yy++)for(let xx=x;xx<x+width;xx++){
  if(!isUnlocked(s,xx,yy))return 'Khu vực chưa được mở';
  if((xx>=5&&xx<11&&yy>=5&&yy<11)||(xx===4&&yy===3)||new Set(['1,2','2,1','12,2','13,4','1,10','12,11','3,13','13,12']).has(`${xx},${yy}`))return 'Đất đã được sử dụng';
  if(s.farmManager?.fields.some(f=>xx>=f.x&&xx<f.x+f.width&&yy>=f.y&&yy<f.y+f.height))return 'Thửa ruộng bị chồng lấn';
  if(s.buildings.some(o=>{const w=o.rotation%2?(o.height??1):(o.width??1),h=o.rotation%2?(o.width??1):(o.height??1);return xx>=o.x&&xx<o.x+w&&yy>=o.y&&yy<o.y+h}))return 'Có công trình trong vùng chọn';
 }
 const cost=width*height*3;if(s.coins<cost)return 'Không đủ tiền mở đất';
 const fm=s.farmManager??={version:1,regionId,fields:[],machinery:[],livestock:[]};if(fm.fields.length>=100)return 'Đã đạt giới hạn số thửa ruộng';
 s.coins-=cost;fm.fields.push({id:crypto.randomUUID(),x,y,width,height,cropId:regionId==='europe'?'wheat':regionId==='america'?'cocoa':'rice',task:'idle',progress:0,autoManage:false,soil:{nitrogen:70,phosphorus:65,potassium:65,pH:6.5,moisture:60,weeds:0,pests:0}});return 'Đã tạo thửa ruộng';
}

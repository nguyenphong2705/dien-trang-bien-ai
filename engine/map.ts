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

import type {GameState,RegionSnapshot,WorldState} from '@/types/game';
import {FARM_REGIONS,type WorldRegionId} from '@/data/regions';
export const SAVE_VERSION=3;
export function ensureWorld(s:GameState):WorldState {
 if((s.saveVersion??0)<SAVE_VERSION)s.saveVersion=SAVE_VERSION;
 return s.world??={active:'asia',unlocked:['asia'],regions:{}};
}
function snapshot(s:GameState):RegionSnapshot{
 return {pausedAt:Date.now(),plots:s.plots,buildings:s.buildings,planningStorage:s.planningStorage??[],unlockedRegions:s.unlockedRegions??[],animals:s.animals,fields:s.farmManager?.fields??[],machinery:s.farmManager?.machinery??[],livestock:s.farmManager?.livestock??[]};
}
function fresh():RegionSnapshot{return {plots:Array.from({length:36},()=>({crop:'Lúa',growth:0,watered:false})),buildings:[],planningStorage:[],unlockedRegions:[],animals:0,fields:[],machinery:[],livestock:[]}}
export function switchWorldRegion(s:GameState,id:WorldRegionId):string{
 const world=ensureWorld(s),definition=FARM_REGIONS.find(r=>r.id===id);if(!definition)return 'Vùng không hợp lệ';if(world.active===id)return 'Đang ở vùng này';
 if(!world.unlocked.includes(id)){if((s.rankLevel??1)<definition.requiredLevel)return `Cần cấp ${definition.requiredLevel} để mở vùng`;if(s.coins<definition.unlockCost)return `Cần ${definition.unlockCost} bạc để mở vùng`;s.coins-=definition.unlockCost;world.unlocked.push(id)}
 const destination=world.regions[id]??fresh();
 // Stored regions are paused; shift wall-clock tasks to avoid completing them while away.
 const shift=destination.pausedAt===undefined?0:Math.max(0,Date.now()-destination.pausedAt);
 if(shift){for(const plot of destination.plots)if(plot.plantedAt!==undefined)plot.plantedAt+=shift;for(const building of [...destination.buildings,...destination.planningStorage]){for(const plot of building.terracePlots??[])if(plot.plantedAt!==undefined)plot.plantedAt+=shift;for(const job of building.queue??[])job.startTime+=shift}}
 delete destination.pausedAt;world.regions[world.active]=snapshot(s);delete world.regions[id];world.active=id;
 s.plots=destination.plots;s.buildings=destination.buildings;s.planningStorage=destination.planningStorage;s.unlockedRegions=destination.unlockedRegions;s.animals=destination.animals;
 const manager=s.farmManager??={version:1,regionId:id,fields:[],machinery:[],livestock:[]};manager.regionId=id;manager.fields=destination.fields;manager.machinery=destination.machinery;manager.livestock=destination.livestock;
 return `Đã chuyển đến ${definition.name}`;
}

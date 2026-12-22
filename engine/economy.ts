import type {Building,GameState,Plot} from '@/types/game';
import {CROPS,ITEMS,RECIPES,SLOT_COSTS,UPGRADE_MATERIALS} from '@/data/economy';

export function economy(s:GameState){const e=s.economy??=( {inventory:{},capacity:50,gems:5} );e.gems??=5;return e}
export function used(s:GameState){return Object.values(economy(s).inventory).reduce((a,b)=>a+b,0)}
export function add(s:GameState,item:string,amount:number){const e=economy(s);if(!ITEMS[item]||amount<0||used(s)+amount>e.capacity)return false;e.inventory[item]=(e.inventory[item]??0)+amount;return true}
export function cropProgress(p:Plot,now=Date.now()){if(p.plantedAt===undefined||!p.duration)return p.growth;return Math.max(0,Math.min(100,(now-p.plantedAt)/p.duration*100))}
export function plant(p:Plot,crop:Plot['crop'],now=Date.now()){const def=CROPS[crop];if(!def||cropProgress(p,now)>0)return false;p.crop=crop;p.plantedAt=now;p.duration=def.seconds*1000;p.growth=.01;p.watered=true;return true}
export function harvest(s:GameState,p:Plot,now=Date.now()){if(cropProgress(p,now)<100)return 'growing';const def=CROPS[p.crop];if(!def||!add(s,def.item,1))return 'full';p.growth=0;p.watered=false;delete p.plantedAt;delete p.duration;s.xp=(s.xp??0)+1;return 'ok'}
export function enqueue(s:GameState,b:Building,recipeId:string,now=Date.now()){
 const recipe=RECIPES.find(r=>r.id===recipeId&&r.building===b.kind);if(!recipe)return 'invalid';const queue=b.queue??[];if(queue.length>=(b.queueSlots??2))return 'queue';
 const inv=economy(s).inventory;if(Object.entries(recipe.inputs).some(([key,n])=>(inv[key]??0)<n))return 'ingredients';
 for(const [key,n] of Object.entries(recipe.inputs))inv[key]-=n;
 const last=queue[queue.length-1];const startTime=last?Math.max(now,last.startTime+last.duration):now;
 b.queue=[...queue,{recipeId,startTime,duration:recipe.seconds*1000}];return 'ok';
}
export function collect(s:GameState,b:Building,now=Date.now()){
 const first=b.queue?.[0];if(!first||now<first.startTime+first.duration)return 'pending';const recipe=RECIPES.find(r=>r.id===first.recipeId);if(!recipe)return 'invalid';
 if(!add(s,recipe.output,recipe.quantity))return 'full';b.queue!.shift();return 'ok';
}
export function expandSlots(s:GameState,b:Building){const slots=b.queueSlots??2;if(slots>=5)return 'max';const cost=SLOT_COSTS[slots],e=economy(s);if((e.gems??0)<cost)return 'gems';e.gems=(e.gems??0)-cost;b.queueSlots=slots+1;return 'ok'}
export function sell(s:GameState,id:string){const e=economy(s),item=ITEMS[id];if(!item||(e.inventory[id]??0)<1)return false;e.inventory[id]--;s.coins+=item.price;return true}
export function buy(s:GameState,id:string){const item=ITEMS[id];if(!item||s.coins<item.price*2||!add(s,id,1))return false;s.coins-=item.price*2;return true}
export function upgradeBarn(s:GameState){const e=economy(s);if(Object.entries(UPGRADE_MATERIALS).some(([key,n])=>(e.inventory[key]??0)<n))return false;for(const [key,n] of Object.entries(UPGRADE_MATERIALS))e.inventory[key]-=n;e.capacity+=25;return true}

export {stockLots,addStock,moveLot,processLot,sellLot} from './manager';

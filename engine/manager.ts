import type {GameState,FarmField,FarmMachine,StockLot,StorageKind} from '@/types/game';
import {MACHINERY,machineDefinition} from '@/data/machinery';
import {LIVESTOCK,livestockDefinition} from '@/data/livestock';
import {farmCrop} from '@/data/crops';
import {marketPrice,recordMarketSale} from './market';

import {FARM_PROCESSING as PROCESSING} from '@/data/economy';
export {FARM_PROCESSING as PROCESSING} from '@/data/economy';
export function farmManager(s:GameState){return s.farmManager??={version:1,regionId:'asia',fields:[],machinery:[],livestock:[]}}
const storageFor=(s:GameState,item:string):StorageKind=>['flour','cheese','roasted','wool'].includes(item)?'finished':['rice','wheat'].includes(item)&&s.buildings.some(b=>(b.kind==='Xi-lô'||b.kind==='Kho lương lớn'))?'silo':s.buildings.some(b=>(b.kind==='Kho lạnh'||b.kind==='Kho'))?'cold':'finished';
export function stockLots(s:GameState){const m=farmManager(s);return m.lots??=[]}
export function addStock(s:GameState,item:string,quantity:number,organic:boolean,storage:StorageKind=storageFor(s,item)){
 if(quantity<=0)return;const lots=stockLots(s),existing=lots.find(l=>l.item===item&&l.organic===organic&&l.storage===storage&&l.freshness>0);
 if(existing){existing.freshness=(existing.freshness*existing.quantity+100*quantity)/(existing.quantity+quantity);existing.quantity+=quantity}
 else lots.push({id:crypto.randomUUID(),item,quantity,freshness:100,organic,storage});
}
export function migrateHarvests(s:GameState){const m=farmManager(s);if(m.harvestsMigrated)return;for(const [id,n] of Object.entries(m.harvests??{}))if(n>0)addStock(s,id,n,false);m.harvestsMigrated=true}
export function buyMachine(s:GameState,id:string,used:boolean){const d=machineDefinition(id);if(!d)return 'Máy không tồn tại';if(!s.buildings.some(b=>(b.kind==='Gara'||b.kind==='Xưởng khí giới')))return 'Cần xây Gara';const cost=used?d.usedPrice:d.newPrice;if(s.coins<cost)return 'Không đủ bạc';s.coins-=cost;const garage=s.buildings.find(b=>(b.kind==='Gara'||b.kind==='Xưởng khí giới'))!;farmManager(s).machinery.push({id:crypto.randomUUID(),type:id,fuel:100,durability:used?55:100,x:garage.x,y:garage.y});return 'Đã mua '+d.name}
export function refillMachine(s:GameState,m:FarmMachine){const cost=Math.ceil((100-m.fuel)*.5);if(s.coins<cost)return 'Không đủ bạc';s.coins-=cost;m.fuel=100;return 'Đã tiếp nhiên liệu'}
export function repairMachine(s:GameState,m:FarmMachine){const cost=Math.ceil((100-m.durability)*.8);if(s.coins<cost)return 'Không đủ bạc';s.coins-=cost;m.durability=100;return 'Đã bảo trì'}
export function buyAnimal(s:GameState,id:string){const d=livestockDefinition(id);if(!d)return 'Vật nuôi không tồn tại';if(!s.buildings.some(b=>b.kind===d.housing))return 'Cần xây '+d.housing;if(s.coins<d.price)return 'Không đủ bạc';s.coins-=d.price;const fm=farmManager(s);let group=fm.livestock.find(a=>a.type===id);if(!group){group={id:crypto.randomUUID(),type:id,count:0,health:100,productionClock:0};fm.livestock.push(group)}group.count++;return 'Đã mua '+d.name}
export function sellLot(s:GameState,id:string){const lots=stockLots(s),index=lots.findIndex(l=>l.id===id);if(index<0)return 'Không có hàng';const lot=lots[index];if(lot.freshness<=0)return 'Hàng đã hỏng';const price=marketPrice(s,lot.item);const revenue=Math.floor(lot.quantity*price*(lot.freshness/100)*(lot.organic?1.4:1));recordMarketSale(s,lot.item,lot.quantity);s.coins+=revenue;lots.splice(index,1);return `Đã bán ${revenue} bạc`}
export function moveLot(s:GameState,lot:StockLot,storage:StorageKind){if(storage==='cold'&&!s.buildings.some(b=>(b.kind==='Kho lạnh'||b.kind==='Kho')))return 'Cần xây Kho để bảo quản lạnh';if(storage==='silo'&&!s.buildings.some(b=>(b.kind==='Xi-lô'||b.kind==='Kho lương lớn')))return 'Cần xây Kho lương lớn';lot.storage=storage;return 'Đã chuyển kho'}
export function processLot(s:GameState,lot:StockLot,recipeId:string){const recipe=PROCESSING.find(r=>r.id===recipeId);if(!recipe||!(recipe.inputs as readonly string[]).includes(lot.item))return 'Nguyên liệu không phù hợp';if(!s.buildings.some(b=>b.kind===recipe.building))return 'Cần có '+recipe.building;if(lot.freshness<=0||lot.quantity<2)return 'Cần ít nhất 2 nguyên liệu còn tươi';const organic=lot.organic,inputFreshness=lot.freshness;lot.quantity-=2;const existing=stockLots(s).find(l=>l.item===recipe.output&&l.organic===organic&&l.storage==='finished'&&l.freshness>0),oldQuantity=existing?.quantity??0,oldFreshness=existing?.freshness??0;addStock(s,recipe.output,1,organic,'finished');const output=stockLots(s).find(l=>l.item===recipe.output&&l.organic===organic&&l.storage==='finished'&&l.freshness>0);if(output)output.freshness=(oldFreshness*oldQuantity+inputFreshness)/(oldQuantity+1);if(lot.quantity<=0){const lots=stockLots(s);lots.splice(lots.indexOf(lot),1)}return 'Đã chế biến '+recipe.label}
const compatible=(machine:string,task:string)=>task==='plowing'?machine==='tractor'||machine==='plow':task==='sowing'?machine==='tractor'||machine==='seeder':task==='irrigating'?machine==='sprayer':task==='harvesting'?machine==='harvester':false;
export function dispatchMachines(s:GameState,dt:number){
 const fm=s.farmManager;if(!fm)return;const workers=s.citizens.filter(c=>c.employed&&c.stamina!==undefined&&c.stamina>10),available=new Set(workers.map(c=>c.id));
 for(const c of s.citizens)if(c.employed)c.assignedFieldId=undefined;
 for(const machine of fm.machinery)machine.assignedFieldId=undefined;
 for(const machine of fm.machinery){const def=machineDefinition(machine.type);if(!def||machine.fuel<=0||machine.durability<=0||!s.buildings.some(b=>(b.kind==='Gara'||b.kind==='Xưởng khí giới')))continue;
  const field=fm.fields.find(f=>f.task&&compatible(machine.type,f.task)&&!fm.machinery.some(other=>other!==machine&&other.assignedFieldId===f.id));const worker=workers.find(c=>available.has(c.id));if(!field||!worker){const garage=s.buildings.find(b=>(b.kind==='Gara'||b.kind==='Xưởng khí giới'));if(garage){const dx=garage.x-(machine.x??garage.x),dy=garage.y-(machine.y??garage.y),dist=Math.hypot(dx,dy),step=Math.min(dist,dt*.8);if(dist>0){machine.x=(machine.x??garage.x)+dx/dist*step;machine.y=(machine.y??garage.y)+dy/dist*step}}continue;}
  machine.assignedFieldId=field.id;worker.assignedFieldId=field.id;available.delete(worker.id);worker.tx=field.x;worker.ty=field.y;
  const dx=field.x-(machine.x??field.x),dy=field.y-(machine.y??field.y),dist=Math.hypot(dx,dy),step=Math.min(dist,dt*.8);if(dist>0){machine.x=(machine.x??field.x)+dx/dist*step;machine.y=(machine.y??field.y)+dy/dist*step}
  if(dist<.4&&Math.hypot(worker.x-field.x,worker.y-field.y)<.4){machine.fuel=Math.max(0,machine.fuel-def.fuelPerSecond*dt);machine.durability=Math.max(0,machine.durability-def.wearPerSecond*dt);worker.stamina=Math.max(0,(worker.stamina??100)-dt*.01)}
 }
}
export function fieldWorkSpeed(s:GameState,f:FarmField){const machine=s.farmManager?.machinery.find(m=>m.assignedFieldId===f.id&&m.fuel>0&&m.durability>0&&Math.hypot((m.x??f.x)-f.x,(m.y??f.y)-f.y)<.4);const worker=s.citizens.find(c=>c.assignedFieldId===f.id&&c.employed);return machine&&worker&&Math.hypot(worker.x-f.x,worker.y-f.y)<.4?(machineDefinition(machine.type)?.workSpeed??1)*(1+(worker.skills?.machinery??0)/250):1}
export function tickFarmManagement(s:GameState,dt:number){
 const fm=s.farmManager;if(!fm||dt<=0)return;migrateHarvests(s);
 for(const lot of stockLots(s))lot.freshness=Math.max(0,lot.freshness-dt/3600*(lot.storage==='cold'?1/3:1)*(['flour','cheese','roasted','wool'].includes(lot.item)?.5:4));
 for(const group of fm.livestock){const def=livestockDefinition(group.type);if(!def||group.count<=0)continue;group.productionClock=(group.productionClock??0)+dt;
  while(group.productionClock>=3600){group.productionClock-=3600;const feed=def.feedPerDay*group.count;if(s.food<feed){group.health=Math.max(0,group.health-5);continue}s.food-=feed;group.health=Math.min(100,group.health+1);addStock(s,def.product,def.outputPerDay*group.count,false);fm.manure=(fm.manure??0)+def.manurePerDay*group.count}
 }
 fm.wageClock=(fm.wageClock??0)+dt;const months=Math.floor(fm.wageClock/(30*3600));if(months){fm.wageClock-=months*30*3600;const wages=s.citizens.filter(c=>c.employed).reduce((total,c)=>total+(c.salary??20),0)*months+(fm.unpaidWages??0);const paid=Math.min(s.coins,wages);s.coins-=paid;fm.unpaidWages=wages-paid}
 for(const worker of s.citizens)if(worker.employed&&!worker.assignedFieldId)worker.stamina=Math.min(100,(worker.stamina??100)+dt*.015);
}

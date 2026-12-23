import type {FarmField,GameState} from '@/types/game';
import {farmCrop,farmSeason} from '@/data/crops';
import {addStock,migrateHarvests,fieldWorkSpeed} from './manager';
import type {SeedType} from '@/data/machinery';

// Independent small cells keep the visible swath and the crop state in sync.
export type SwathStage = 'soil'|'plowed'|'seedling'|'green'|'ripe'|'stubble';
export type SwathCell = {stage:SwathStage; seed?:SeedType; plantedAt?:number};
export type SwathField = {minX:number;minZ:number;cols:number;rows:number;cellSize:number;cells:SwathCell[]};
export function createSwathField(minX:number,minZ:number,cols:number,rows:number,cellSize=2,ripe=false):SwathField {
 return {minX,minZ,cols,rows,cellSize,cells:Array.from({length:cols*rows},()=>({stage:ripe?'ripe':'soil'}))};
}
export function paintSwath(field:SwathField,x:number,z:number,radius:number,action:'plow'|'seed'|'harvest',now:number,seed:SeedType,budget:number,capacity:number){
 let cost=0,harvest=0;const changed:number[]=[];
 const minCol=Math.max(0,Math.floor((x-radius-field.minX)/field.cellSize)),maxCol=Math.min(field.cols-1,Math.floor((x+radius-field.minX)/field.cellSize));
 const minRow=Math.max(0,Math.floor((z-radius-field.minZ)/field.cellSize)),maxRow=Math.min(field.rows-1,Math.floor((z+radius-field.minZ)/field.cellSize));
 for(let row=minRow;row<=maxRow;row++)for(let col=minCol;col<=maxCol;col++){
  const cx=field.minX+(col+.5)*field.cellSize,cz=field.minZ+(row+.5)*field.cellSize;if(Math.hypot(cx-x,cz-z)>radius+field.cellSize*.5)continue;
  const index=row*field.cols+col,cell=field.cells[index];
  if(action==='plow'&&(cell.stage==='soil'||cell.stage==='stubble')){cell.stage='plowed';delete cell.seed;delete cell.plantedAt;changed.push(index)}
  else if(action==='seed'&&cell.stage==='plowed'&&budget-cost>=.25){cell.stage='seedling';cell.seed=seed;cell.plantedAt=now;cost+=.25;changed.push(index)}
  else if(action==='harvest'&&cell.stage==='ripe'&&harvest+.15<=capacity+1e-8){cell.stage='stubble';delete cell.plantedAt;harvest+=.15;changed.push(index)}
 }
 return {cost,harvest,changed};
}
export function growSwath(field:SwathField,now:number){const changed:number[]=[];field.cells.forEach((cell,index)=>{if(cell.plantedAt===undefined)return;const age=now-cell.plantedAt;const stage:SwathStage=age>=90?'ripe':age>=45?'green':'seedling';if(stage!==cell.stage){cell.stage=stage;changed.push(index)}});return changed}
const clamp=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,n));
export function fieldAt(s:GameState,x:number,y:number){return s.farmManager?.fields.find(f=>x>=f.x&&x<f.x+f.width&&y>=f.y&&y<f.y+f.height)}
export function startField(s:GameState,f:FarmField):string{
 if((f.task??'idle')==='ready_harvest'){f.task='harvesting';f.progress=0;return 'Đang thu hoạch'}
 if((f.task??'idle')!=='idle')return 'Thửa ruộng đang làm việc';
 const crop=farmCrop(f.cropId);if(!crop)return 'Hãy chọn cây trồng';
 const cost=crop.seedPrice*f.width*f.height;if(s.coins<cost)return 'Không đủ tiền mua giống';
 s.coins-=cost;f.task='plowing';f.progress=0;return 'Đã bắt đầu cày đất';
}
export function fertilizeField(s:GameState,f:FarmField):string{
 const amount=f.width*f.height,manager=s.farmManager;if((manager?.manure??0)>=amount){manager!.manure!-=amount}else{const cost=2*amount;if(s.coins<cost)return 'Không đủ tiền bón phân';s.coins-=cost;f.organic=false}
 f.soil.nitrogen=clamp(f.soil.nitrogen+20);f.soil.phosphorus=clamp(f.soil.phosphorus+15);f.soil.potassium=clamp(f.soil.potassium+15);return 'Đã bón phân';
}
export function limeField(s:GameState,f:FarmField):string{
 const cost=f.width*f.height;if(s.coins<cost)return 'Không đủ tiền rải vôi';s.coins-=cost;
 f.soil.pH=clamp(f.soil.pH+(f.soil.pH<6.5?.5:0),4.5,8.5);return 'Đã rải vôi';
}
export function waterField(f:FarmField){f.soil.moisture=clamp(f.soil.moisture+30)}
export function yieldForField(s:GameState,f:FarmField){
 const crop=farmCrop(f.cropId);if(!crop)return 0;const soil=f.soil;
 const nutrients=Math.min(1,soil.nitrogen/crop.npk[0],soil.phosphorus/crop.npk[1],soil.potassium/crop.npk[2]);
 const ph=soil.pH>=crop.ph[0]&&soil.pH<=crop.ph[1]?1:.75;
 const season=crop.seasons.includes(farmSeason(s.day))?1:.75;
 const moisture=.5+.5*clamp(soil.moisture)/100, weeds=1-clamp(soil.weeds)/200;
 return Math.max(1,Math.floor(f.width*f.height*crop.yieldPerTile*nutrients*ph*season*moisture*weeds*(soil.lastCropId===crop.id?.75:1)));
}
export function tickFields(s:GameState,dt:number){
 if(!s.farmManager||dt<=0)return;
 for(const f of s.farmManager.fields){
  f.task??='idle';f.progress??=0;
  let remaining=Math.min(dt*fieldWorkSpeed(s,f),86400),iterations=0;
  while(remaining>0&&iterations++<64){
   if(f.task==='idle'){if(!f.autoManage||startField(s,f)!=='Đã bắt đầu cày đất')break}
   if(f.task==='ready_harvest'){if(!f.autoManage)break;f.task='harvesting';f.progress=0}
   const crop=farmCrop(f.cropId);if(!crop){f.task='idle';break}
   const duration=f.task==='growing'?crop.growthSeconds:f.task==='plowing'?8:f.task==='fertilizing'?6:f.task==='sowing'?6:8;
   const used=Math.min(remaining,Math.max(0,duration-(f.progress??0)));f.progress=(f.progress??0)+used;remaining-=used;
   if(f.task==='growing'){f.soil.moisture=clamp(f.soil.moisture-used*.025);f.soil.weeds=clamp(f.soil.weeds+used*.012)}
   if((f.progress??0)+1e-8<duration)break;f.progress=0;
   if(f.task==='plowing')f.task='fertilizing';else if(f.task==='fertilizing'){const cost=f.width*f.height;if((s.farmManager?.manure??0)>=cost){s.farmManager!.manure!-=cost}else{if(s.coins<cost){f.progress=duration;break}s.coins-=cost;f.organic=false}f.soil.nitrogen=clamp(f.soil.nitrogen+8);f.soil.phosphorus=clamp(f.soil.phosphorus+6);f.soil.potassium=clamp(f.soil.potassium+6);f.task='sowing'}else if(f.task==='sowing')f.task='growing';else if(f.task==='growing')f.task='ready_harvest';else if(f.task==='harvesting'){
    migrateHarvests(s);const amount=yieldForField(s,f);addStock(s,crop.id,amount,f.organic!==false);const inventory=s.farmManager.harvests??={};inventory[crop.id]=(inventory[crop.id]??0)+amount;f.lastYield=amount;f.organic=true;
    f.soil.lastCropId=crop.id;f.soil.nitrogen=clamp(f.soil.nitrogen-crop.npk[0]*.2);f.soil.phosphorus=clamp(f.soil.phosphorus-crop.npk[1]*.2);f.soil.potassium=clamp(f.soil.potassium-crop.npk[2]*.2);f.task='idle';
   }else break;
  }
 }
}

import {GameState} from '@/types/game'; import {tickMarket} from './market'; import {dispatchMachines,tickFarmManagement} from './manager'; import {tickFields} from './farming'; import {cropProgress} from './economy'; import {tickCitizens} from './citizenAI'; // Gi?i h?n b??c th?i gian khi chuy?n tab.
export const weatherForDay=(day:number)=>['Nắng dịu','Trời trong','Mưa nhẹ','Nắng dịu','Nhiều mây'][((day%5)+5)%5];
function adjustClocks(s:GameState,realSeconds:number,speed:number){
 const shift=realSeconds*1000*(1-speed);s.startedAt+=shift;
 for(const p of s.plots)if(p.plantedAt!==undefined)p.plantedAt+=shift;
 for(const b of s.buildings){for(const p of b.terracePlots??[])if(p.plantedAt!==undefined)p.plantedAt+=shift;for(const q of b.queue??[])q.startTime+=shift}
}
// Một ngày trong game tương ứng 3600 giây ngoài đời, tính cả khi đóng trang.
// Catch up production once after loading a versioned save; older saves keep their existing progress.
export function catchUpOffline(s:GameState, now=Date.now()) {
  const previous=s.lastSimulatedAt;
  s.lastSimulatedAt=now;
  if(typeof previous!=='number'||!Number.isFinite(previous)||previous>now)return;
  const realElapsed=Math.min(24*3600,Math.max(0,(now-previous)/1000));
  if(realElapsed<1)return;
  const speed=s.simulationSpeed??1;adjustClocks(s,realElapsed,speed);const elapsed=realElapsed*speed;
  dispatchMachines(s,elapsed);tickFarmManagement(s,elapsed);tickFields(s,elapsed);
  const houseBonus=1+s.buildings.filter(b=>b.kind==='Nhà ở').reduce((sum,b)=>sum+Math.max(0,(b.level??1)-1)*.05,0);
  for(const p of s.plots)if(p.plantedAt===undefined&&(p.growth>0||p.watered))p.growth=Math.min(100,p.growth+elapsed*(p.watered?.28:.12)*(1+((p.level??1)-1)*.25)*houseBonus*(s.gameplay?.research?1.25:1));
  for(const b of s.buildings){
    if(b.kind!=='Chuồng gà'&&b.kind!=='Chuồng gia súc'&&b.kind!=='Ao cá')continue;
    const production=(b.production??0)+elapsed*(1+((b.level??1)-1)*.25);
    s.food+=Math.floor(production/120)*(b.kind==='Chuồng gia súc'?4:3);b.production=production%120;
  }
  tickMarket(s);
  if(s.gameplay?.assistant){const clock=(s.gameplay.assistantClock??0)+elapsed;const cycles=Math.floor(clock/30);s.food+=cycles*2;s.wood+=cycles*2;s.gameplay.assistantClock=clock%30}
}
export function advance(s:GameState,dt:number){
  s.lastSimulatedAt=Date.now();
  dt=Math.min(dt,.1);
  s.startedAt ??= Date.now();
  const speed=s.simulationSpeed??1;adjustClocks(s,dt,speed);dt*=speed;
  dispatchMachines(s,dt);tickFarmManagement(s,dt);tickFields(s,dt);
  const elapsed=Math.max(0,(Date.now()-s.startedAt)/1000);
  s.day=Math.floor(elapsed/3600)+1;
  s.time=elapsed%3600;
  s.weather=weatherForDay(s.day);
  const houseBonus = 1 + s.buildings.filter(b => b.kind === 'Nhà ở').reduce((sum,b) => sum + Math.max(0,(b.level ?? 1)-1)*.05,0);
  for(const p of s.plots) if(p.plantedAt!==undefined) p.growth=cropProgress(p); else if(p.growth>0||p.watered) p.growth=Math.min(100,p.growth+dt*(p.watered?.28:.12)*(1+((p.level ?? 1)-1)*.25)*houseBonus*(s.gameplay?.research?1.25:1));
  for (const b of s.buildings) {
    if (b.kind !== 'Chuồng gà' && b.kind !== 'Chuồng gia súc' && b.kind !== 'Ao cá') continue;
    b.production = (b.production ?? 0) + dt * (1 + ((b.level ?? 1)-1)*.25);
    if (b.production >= 120) { b.production -= 120; s.food += b.kind === 'Chuồng gia súc' ? 4 : 3; }
  }
  if(s.gameplay?.assistant){s.gameplay.assistantClock=(s.gameplay.assistantClock??0)+dt;if(s.gameplay.assistantClock>=30){s.gameplay.assistantClock-=30;s.food+=2;s.wood+=2}}
  s.gameplay ??= {};
  s.gameplay.eventClock=(s.gameplay.eventClock??0)+dt;
  if(s.gameplay.eventClock>=180&&!s.gameplay.threat){s.gameplay.eventClock=0;const tier=Math.ceil((s.rankLevel??1)/10);s.gameplay.threat=tier>=3?{name:'Toán cướp',strength:8}:{name:'Thú dữ',strength:3}}
  tickCitizens(s,dt);tickMarket(s);
}
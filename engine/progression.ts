import type {BuildingKind, GameState} from '@/types/game';
import {buildingAt} from './placement';
import {populationCap} from './trade';

export const CAREER = [
  {title:'Điền Chủ', grade:'Chưa nhập lưu', base:'Điền Trang', cap:20, required:'Nhà ở'},
  {title:'Tổng Kỳ', grade:'Tòng Cửu phẩm', base:'Thôn Trại Phòng Thủ', cap:50, required:'Lò rèn'},
  {title:'Bách Hộ', grade:'Chánh Lục phẩm', base:'Đồn Lũy / Quan Ải', cap:150, required:'Chợ phiên'},
  {title:'Thiên Hộ', grade:'Chánh Ngũ phẩm', base:'Sở Thành', cap:400, required:'Học đường'},
  {title:'Chỉ Huy Sứ', grade:'Chánh Tam phẩm', base:'Vệ Thành', cap:1000, required:'Pháo đài'},
  {title:'Tổng Binh / Đô Đốc', grade:'Nhị phẩm – Nhất phẩm', base:'Trấn Thành Đô Phủ', cap:2000, required:'Pháo đài'},
] as const;
export const careerLevel = (s: GameState) => Math.max(1,Math.min(60,Math.floor(s.rankLevel ?? 1)));
export type Requirement = {label:string; current:number; required:number; spend?:boolean};
export function requirements(s:GameState):Requirement[] {
  const level=careerLevel(s), tier=Math.floor((level-1)/10), step=(level-1)%10;
  return [
    {label:'Lương thực dự trữ',current:s.food,required:15+tier*20+step*5},
    {label:'Gỗ',current:s.wood,required:100+tier*100+step*25,spend:true},
    {label:'Đá',current:s.stone,required:5+tier*25+step*5,spend:true},
    {label:'Tiền đồng',current:s.coins,required:10+tier*20+step*5,spend:true},
  ];
}

// Avoid fields, the central building and the renderer's permanent trees.
const naturalFeatures = new Set(['1,2','2,1','12,2','13,4','1,10','12,11','3,13','13,12']);
function freeTile(s:GameState):{x:number;y:number}|undefined {
  const occupied=new Set(s.buildings.map(b=>`${b.x},${b.y}`));
  for(let y=0;y<14;y++)for(let x=0;x<14;x++) {
    if((x===4&&y===3)||(x>=5&&x<11&&y>=5&&y<11)||naturalFeatures.has(`${x},${y}`)||occupied.has(`${x},${y}`)||buildingAt(s,x,y))continue;
    return {x,y};
  }
}
function addUnlockedContent(s:GameState,level:number):string[] {
  const tier=Math.floor((level-1)/10), step=(level-1)%10;
  const missing:string[]=[];
  const kinds=[...new Set(CAREER.slice(0,tier+1).map(rank=>rank.required))] as BuildingKind[];
  let nextId=Math.max(Date.now(),...s.buildings.map(b=>b.id),...s.citizens.map(c=>c.id))+1;
  for(const kind of kinds){
    if(s.buildings.some(b=>b.kind===kind))continue;
    const tile=freeTile(s);
    if(!tile){missing.push(kind);continue}
    s.buildings.push({id:nextId++,kind,...tile,rotation:0});
  }
  const target=Math.min(3+tier*5+Math.floor(step/3),30);
  while(s.citizens.length<target&&s.citizens.length<populationCap(s)){
    const home=s.buildings.find(b=>b.kind==='Nhà ở');
    const x=home?.x??4,y=home?.y??3;
    s.citizens.push({id:nextId++,name:'Dân làng '+(s.citizens.length+1),role:'Nghỉ ngơi',x,y,tx:x,ty:y,phase:0});
  }
  return missing;
}
export function promote(s:GameState):{ok:boolean;reason:string} {
  const level=careerLevel(s);
  if(level>=60)return {ok:false,reason:'Đã đạt cấp chức vụ tối đa.'};
  const checks=requirements(s), missing=checks.find(c=>c.current<c.required);
  if(missing)return {ok:false,reason:'Chưa đạt: '+missing.label};
  s.wood-=checks[1].required;s.stone-=checks[2].required;s.coins-=checks[3].required;
  s.rankLevel=level+1;
  const pending=addUnlockedContent(s,s.rankLevel);
  const message=level%10===0?'Chúc mừng thăng chức!':'Đã nâng cấp chức vụ!';
  return {ok:true,reason:pending.length?message+' Chưa đủ ô trống cho: '+pending.join(', ')+'.':message};
}

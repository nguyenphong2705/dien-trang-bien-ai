import type {BuildingKind, GameState} from '@/types/game';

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
  const building=CAREER[tier].required as BuildingKind;
  return [
    {label:'Dân số',current:s.citizens.length,required:Math.min(3+tier*5+Math.floor(step/3),30)},
    {label:'Lương thực dự trữ',current:s.food,required:15+tier*20+step*5},
    {label:'Gỗ',current:s.wood,required:100+tier*100+step*25,spend:true},
    {label:'Đá',current:s.stone,required:5+tier*25+step*5,spend:true},
    {label:'Tiền đồng',current:s.coins,required:10+tier*20+step*5,spend:true},
    {label:'Danh vọng',current:s.gameplay?.reputation??0,required:tier*10},
    {label:'Hạnh phúc',current:s.peace,required:50+tier*3},
    {label:'An ninh',current:s.gameplay?.threat?0:100,required:50},
    {label:'Công trình: '+building,current:s.buildings.some(b=>b.kind===building)?1:0,required:1},
    {label:'Nhiệm vụ: chăm sóc ruộng',current:s.plots.some(p=>p.watered)?1:0,required:1},
    {label:'Năng lực quản lý: dân có việc',current:s.citizens.filter(c=>c.role!=='Nghỉ ngơi').length,required:Math.min(2+tier,5)},
  ];
}
export function promote(s:GameState):{ok:boolean;reason:string} {
  const level=careerLevel(s);
  if(level>=60)return {ok:false,reason:'Đã đạt cấp chức vụ tối đa.'};
  const checks=requirements(s), missing=checks.find(c=>c.current<c.required);
  if(missing)return {ok:false,reason:'Chưa đạt: '+missing.label};
  s.wood-=checks[2].required;s.stone-=checks[3].required;s.coins-=checks[4].required;
  s.rankLevel=level+1;
  return {ok:true,reason:level%10===0?'Chúc mừng thăng chức!':'Đã nâng cấp chức vụ!'};
}

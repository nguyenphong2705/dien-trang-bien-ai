import type {BuildingKind} from '@/types/game';
export const ORDER_POOL=['rice','corn','egg','riceFlour','rations','cloth','teaBox','ceramic','tools'] as const;
export const ORDER_CLIENTS=['Dân làng','Quán trọ','Đồn biên phòng'] as const;
export const ORDER_COUNT=6,ORDER_COOLDOWN=60_000;
export const CARAVAN_DURATION=180_000,BOAT_DURATION=240_000,MILITARY_COOLDOWN=300_000;
export const CARAVAN_REWARDS=['ironwood','bluestone','nails','tile'] as const;
export const DESTINATIONS=[{id:'agarwood',name:'Đảo Trầm Hương',icon:'🌳',output:'agarwood'}, {id:'spice',name:'Cảng Gia Vị',icon:'🌶️',output:'spice'}, {id:'jade',name:'Vịnh Ngọc Bích',icon:'💎',output:'jade'}] as const;
export const MILITARY_GOODS={rations:1,medicine:1,arrows:1};
export const COMMUNITY:{kind:BuildingKind;icon:string;cost:number;group:string;capacity:number}[]=[
 {kind:'Giếng làng',icon:'🪣',cost:25,group:'Cộng đồng',capacity:4},
 {kind:'Miếu Thành Hoàng',icon:'⛩️',cost:40,group:'Cộng đồng',capacity:6},
 {kind:'Trà quán',icon:'🍵',cost:35,group:'Cộng đồng',capacity:4},
 {kind:'Y quán',icon:'🏥',cost:45,group:'Cộng đồng',capacity:6},
];
export const COMMUNITY_CAPACITY:Partial<Record<BuildingKind,number>>={'Chợ phiên':6,'Học đường':6,...Object.fromEntries(COMMUNITY.map(b=>[b.kind,b.capacity]))};
export const FACTORY_REQUIREMENTS:Partial<Record<BuildingKind,{level:number;population:number}>>={'Cối xay':{level:1,population:3},'Bếp làng':{level:2,population:4},'Xưởng dệt':{level:3,population:5},'Trà thất':{level:4,population:6},'Dược phường':{level:5,population:7},'Lò gốm':{level:6,population:8}};

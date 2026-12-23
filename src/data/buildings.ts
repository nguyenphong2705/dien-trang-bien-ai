import type {BuildingKind} from '@/types/game';

export type BuildingVisual='house'|'mill'|'forge'|'shrine'|'tower'|'gate'|'wall'|'terrace'|'granary'|'generic';
export type BuildingDefinition={width:number;height:number;visual:BuildingVisual;lanterns:readonly (readonly [number,number,number])[];sprite?:{src:string;width:number;height:number}};
const house:BuildingDefinition={width:2,height:1,visual:'house',lanterns:[[-.3,.65,.4],[.3,.65,.4]]};
const generic:BuildingDefinition={width:2,height:2,visual:'generic',lanterns:[[-.3,.7,.35],[.3,.7,.35]]};
const small:BuildingDefinition={width:1,height:1,visual:'generic',lanterns:[]};
export const MAIN_KEEP:BuildingDefinition={width:4,height:4,visual:'generic',lanterns:[[-.62,1.2,-.58],[.62,1.2,-.58],[-.62,1.2,.58],[.62,1.2,.58]]};
export const BUILDINGS:Record<BuildingKind,BuildingDefinition>={
 'Nhà ở':house,'Chuồng gà':generic,'Chuồng gia súc':generic,'Kho':{width:1,height:1,visual:'granary',lanterns:[]},
 'Gara':generic,'Kho lạnh':generic,'Xi-lô':generic,'Xưởng sữa':generic,'Xưởng rang sấy':generic,
 'Ao cá':small,'Đèn lồng':small,'Cây đào':small,'Hàng rào':small,'Bếp lửa':small,
 'Lò rèn':{width:3,height:2,visual:'forge',lanterns:[[-.35,.85,.42],[.35,.85,.42]]},
 'Tháp canh gỗ':{width:2,height:2,visual:'tower',lanterns:[[-.35,1.4,.35],[.35,1.4,.35]]},
 'Chợ phiên':{...generic,width:3,height:3},'Trạm dịch':generic,'Học đường':generic,'Võ đường':generic,'Kho lương lớn':generic,'Pháo đài':{...generic,width:3,height:3},'Xưởng khí giới':generic,
 'Đường đất':small,'Đường lát đá':small,'Tường thành đá':{width:1,height:1,visual:'wall',lanterns:[]},
 'Trại tằm':generic,'Chuồng lợn':generic,'Trại ngựa':generic,'Cối xay':{width:2,height:2,visual:'mill',lanterns:[[0,.6,.45]]},
 'Bếp làng':generic,'Xưởng dệt':generic,'Trà thất':generic,'Dược phường':generic,'Lò gốm':generic,
 'Giếng làng':generic,'Miếu Thành Hoàng':{width:2,height:2,visual:'shrine',lanterns:[[-.3,.75,.4],[.3,.75,.4]]},'Trà quán':generic,'Y quán':generic,
 'Luống bậc thang':{width:3,height:1,visual:'terrace',lanterns:[[-.4,.65,.1],[.4,.65,.1]]},
 'Chòi rơm':{width:1,height:1,visual:'granary',lanterns:[]},
 'Cổng thành lớn':{width:3,height:2,visual:'gate',lanterns:[[-.38,.65,.4],[.38,.65,.4]]},
};

export type FarmBuildId='silo'|'garage'|'chicken'|'dairy'|'greenhouse'|'wind'|'solar'|'mill'|'gravel'|'asphalt'|'fence'|'field'|'demolish';
export type FarmBuildDefinition={id:FarmBuildId;name:string;category:string;cost:number;width:number;depth:number;height:number;color:number;dailyIncome?:number;grainPerDay?:number};
export const FARM_BUILDINGS:FarmBuildDefinition[]=[
 {id:'silo',name:'Xi-lô (+50.000 L)',category:'Kho & Xi-lô',cost:1800,width:8,depth:8,height:12,color:0xa5abb0},
 {id:'garage',name:'Nhà kho máy móc',category:'Kho & Xi-lô',cost:1400,width:12,depth:9,height:6,color:0x8a7760},
 {id:'chicken',name:'Chuồng gà',category:'Chăn nuôi',cost:900,width:8,depth:7,height:4,color:0xb9966c,dailyIncome:120,grainPerDay:50},
 {id:'dairy',name:'Chuồng bò sữa',category:'Chăn nuôi',cost:2200,width:12,depth:9,height:5,color:0x927459,dailyIncome:300,grainPerDay:150},
 {id:'greenhouse',name:'Nhà kính rau',category:'Sản xuất',cost:1400,width:10,depth:6,height:4,color:0x88bca4,dailyIncome:100},
 {id:'wind',name:'Tua-bin gió',category:'Sản xuất',cost:3500,width:6,depth:6,height:18,color:0xc6d4d5,dailyIncome:250},
 {id:'solar',name:'Pin mặt trời',category:'Sản xuất',cost:1800,width:9,depth:6,height:2,color:0x365a80,dailyIncome:130},
 {id:'mill',name:'Cối xay bột',category:'Sản xuất',cost:2600,width:9,depth:9,height:8,color:0xbaa68b,dailyIncome:220,grainPerDay:100},
 {id:'gravel',name:'Đường sỏi',category:'Hạ tầng',cost:15,width:2,depth:2,height:.1,color:0xb5a388},
 {id:'asphalt',name:'Đường nhựa',category:'Hạ tầng',cost:25,width:2,depth:2,height:.1,color:0x4e5253},
 {id:'fence',name:'Hàng rào',category:'Hạ tầng',cost:20,width:2,depth:.5,height:1.2,color:0x755739},
 {id:'field',name:'Mua đất ruộng',category:'Hạ tầng',cost:3000,width:20,depth:20,height:.1,color:0x806040},
 {id:'demolish',name:'Phá dỡ (hoàn 50%)',category:'Hạ tầng',cost:0,width:2,depth:2,height:.2,color:0xcc5533},
];

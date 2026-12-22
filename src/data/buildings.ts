import type {BuildingKind} from '@/types/game';

export type BuildingVisual='house'|'mill'|'forge'|'shrine'|'tower'|'gate'|'wall'|'terrace'|'granary'|'generic';
export type BuildingDefinition={width:number;height:number;visual:BuildingVisual;lanterns:readonly (readonly [number,number,number])[];sprite?:{src:string;width:number;height:number}};
const house:BuildingDefinition={width:2,height:1,visual:'house',sprite:{src:'/assets/buildings/village-house.png',width:1.05,height:.9},lanterns:[[-.3,.65,.4],[.3,.65,.4]]};
const generic:BuildingDefinition={width:2,height:2,visual:'generic',lanterns:[[-.3,.7,.35],[.3,.7,.35]]};
const small:BuildingDefinition={width:1,height:1,visual:'generic',lanterns:[]};
export const MAIN_KEEP:BuildingDefinition={width:4,height:4,visual:'generic',sprite:{src:'/assets/buildings/main-keep.png',width:1.55,height:1.35},lanterns:[[-.62,1.2,-.58],[.62,1.2,-.58],[-.62,1.2,.58],[.62,1.2,.58]]};
export const BUILDINGS:Record<BuildingKind,BuildingDefinition>={
 'Nhà ở':house,'Chuồng gà':generic,'Chuồng gia súc':generic,'Kho':{width:1,height:1,visual:'granary',lanterns:[]},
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

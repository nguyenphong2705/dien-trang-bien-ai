export type MachineKind='tractor'|'plow'|'seeder'|'sprayer'|'harvester';
export const MACHINERY:{id:MachineKind;name:string;newPrice:number;usedPrice:number;workSpeed:number;fuelPerSecond:number;wearPerSecond:number}[]=[
 {id:'tractor',name:'Máy kéo',newPrice:260,usedPrice:145,workSpeed:1.25,fuelPerSecond:.035,wearPerSecond:.008},
 {id:'plow',name:'Máy cày',newPrice:180,usedPrice:95,workSpeed:1.6,fuelPerSecond:.025,wearPerSecond:.01},
 {id:'seeder',name:'Máy gieo hạt',newPrice:200,usedPrice:105,workSpeed:1.55,fuelPerSecond:.025,wearPerSecond:.009},
 {id:'sprayer',name:'Xe phun thuốc',newPrice:220,usedPrice:115,workSpeed:1.4,fuelPerSecond:.03,wearPerSecond:.01},
 {id:'harvester',name:'Máy gặt',newPrice:380,usedPrice:210,workSpeed:1.8,fuelPerSecond:.05,wearPerSecond:.015},
];
export const machineDefinition=(id:string)=>MACHINERY.find(m=>m.id===id);
export type ImplementKind = 'plow'|'seeder'|'trailer';
export const IMPLEMENTS: Record<ImplementKind,{name:string;width:number;hitchOffset:number}> = {
 plow:{name:'Lưỡi cày',width:4,hitchOffset:3.8},
 seeder:{name:'Máy gieo hạt',width:4,hitchOffset:4},
 trailer:{name:'Rơ-moóc',width:3,hitchOffset:4.8},
};
export const SEED_TYPES = ['Lúa mì','Ngô','Đậu nành','Lúa nước'] as const;
export type SeedType = typeof SEED_TYPES[number];
export type DealerKind='tractor'|'harvester'|'plow'|'seeder'|'trailer';
export const DEALER_MACHINES:{id:DealerKind;name:string;price:number;description:string}[]=[
 {id:'tractor',name:'Máy kéo công suất lớn',price:3000,description:'Tốc độ 50 km/h'},
 {id:'harvester',name:'Máy gặt lớn',price:5000,description:'Bề rộng cắt 8 m'},
 {id:'plow',name:'Lưỡi cày',price:900,description:'Rộng 4 m'},
 {id:'seeder',name:'Máy gieo hạt',price:1000,description:'Bốn loại giống'},
 {id:'trailer',name:'Rơ-moóc lớn',price:1200,description:'Dung tích 20.000 L'},
];

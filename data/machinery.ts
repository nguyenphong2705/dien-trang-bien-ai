export type MachineKind='tractor'|'plow'|'seeder'|'sprayer'|'harvester';
export const MACHINERY:{id:MachineKind;name:string;newPrice:number;usedPrice:number;workSpeed:number;fuelPerSecond:number;wearPerSecond:number}[]=[
 {id:'tractor',name:'Máy kéo',newPrice:260,usedPrice:145,workSpeed:1.25,fuelPerSecond:.035,wearPerSecond:.008},
 {id:'plow',name:'Máy cày',newPrice:180,usedPrice:95,workSpeed:1.6,fuelPerSecond:.025,wearPerSecond:.01},
 {id:'seeder',name:'Máy gieo hạt',newPrice:200,usedPrice:105,workSpeed:1.55,fuelPerSecond:.025,wearPerSecond:.009},
 {id:'sprayer',name:'Xe phun thuốc',newPrice:220,usedPrice:115,workSpeed:1.4,fuelPerSecond:.03,wearPerSecond:.01},
 {id:'harvester',name:'Máy gặt',newPrice:380,usedPrice:210,workSpeed:1.8,fuelPerSecond:.05,wearPerSecond:.015},
];
export const machineDefinition=(id:string)=>MACHINERY.find(m=>m.id===id);

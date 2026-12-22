export type FarmSeason='Xuân'|'Hạ'|'Thu'|'Đông';
export type FarmRegionId='asia'|'europe'|'america';
export type FarmCropDefinition={id:string;name:string;regions:FarmRegionId[];ph:[number,number];npk:[number,number,number];growthSeconds:number;seasons:FarmSeason[];seedPrice:number;yieldPerTile:number};
export const FARM_CROPS:FarmCropDefinition[]=[
 {id:'rice',name:'Lúa nước',regions:['asia'],ph:[5,7],npk:[35,20,25],growthSeconds:120,seasons:['Xuân','Hạ'],seedPrice:2,yieldPerTile:5},
 {id:'tea',name:'Trà',regions:['asia'],ph:[4.5,6],npk:[30,15,20],growthSeconds:150,seasons:['Xuân','Hạ','Thu'],seedPrice:3,yieldPerTile:4},
 {id:'coffee',name:'Cà phê',regions:['asia'],ph:[5,6.5],npk:[35,20,30],growthSeconds:180,seasons:['Xuân','Hạ'],seedPrice:5,yieldPerTile:4},
 {id:'dragonfruit',name:'Thanh long',regions:['asia'],ph:[5.5,7],npk:[25,20,30],growthSeconds:160,seasons:['Hạ','Thu'],seedPrice:5,yieldPerTile:4},
 {id:'pepper',name:'Hồ tiêu',regions:['asia'],ph:[5.5,7],npk:[30,20,30],growthSeconds:200,seasons:['Xuân','Hạ'],seedPrice:6,yieldPerTile:3},
 {id:'wheat',name:'Lúa mì',regions:['europe'],ph:[6,7.5],npk:[35,20,20],growthSeconds:120,seasons:['Xuân','Thu'],seedPrice:2,yieldPerTile:5},
 {id:'grape',name:'Nho',regions:['europe'],ph:[5.5,7],npk:[20,15,30],growthSeconds:180,seasons:['Xuân','Hạ'],seedPrice:5,yieldPerTile:4},
 {id:'lavender',name:'Oải hương',regions:['europe'],ph:[6.5,8],npk:[15,15,15],growthSeconds:150,seasons:['Xuân','Hạ'],seedPrice:4,yieldPerTile:3},
 {id:'potato',name:'Khoai tây',regions:['europe'],ph:[5,6.5],npk:[30,25,35],growthSeconds:120,seasons:['Xuân','Hạ'],seedPrice:3,yieldPerTile:6},
 {id:'cocoa',name:'Ca cao',regions:['america'],ph:[5,7],npk:[30,20,30],growthSeconds:180,seasons:['Xuân','Hạ','Thu'],seedPrice:5,yieldPerTile:4},
 {id:'banana',name:'Chuối',regions:['america'],ph:[5.5,7],npk:[35,20,40],growthSeconds:150,seasons:['Xuân','Hạ','Thu'],seedPrice:4,yieldPerTile:6},
 {id:'pineapple',name:'Dứa',regions:['america'],ph:[4.5,6.5],npk:[25,20,30],growthSeconds:150,seasons:['Xuân','Hạ'],seedPrice:4,yieldPerTile:5},
 {id:'avocado',name:'Bơ',regions:['america'],ph:[5.5,7],npk:[25,20,25],growthSeconds:190,seasons:['Xuân','Hạ'],seedPrice:6,yieldPerTile:4},
 {id:'sugarcane',name:'Mía',regions:['america'],ph:[5.5,7.5],npk:[35,20,35],growthSeconds:160,seasons:['Xuân','Hạ'],seedPrice:3,yieldPerTile:6},
];
export const farmCrop=(id:string|undefined)=>FARM_CROPS.find(c=>c.id===id);
export const farmSeason=(day:number):FarmSeason=>['Xuân','Hạ','Thu','Đông'][Math.floor(Math.max(0,day-1)/90)%4] as FarmSeason;

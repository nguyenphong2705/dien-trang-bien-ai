import type {BuildingKind,Crop} from '@/types/game';
export const CROPS:Partial<Record<Crop,{item:string;seconds:number;icon:string}>>={
  'Lúa':{item:'rice',seconds:20,icon:'🌾'},'Ngô':{item:'corn',seconds:60,icon:'🌽'},
  'Dâu tằm':{item:'mulberry',seconds:120,icon:'🍃'},'Chè xanh':{item:'tea',seconds:180,icon:'🍵'},
  'Bông vải':{item:'cotton',seconds:300,icon:'☁️'},'Thảo dược':{item:'herb',seconds:480,icon:'🌿'},
  // Older saves can still contain the original decorative crops.
  'Cải':{item:'cabbage',seconds:60,icon:'🥬'},'Hoa':{item:'flower',seconds:120,icon:'🌸'},'Đào':{item:'peach',seconds:180,icon:'🍑'},
};
export const ITEMS:Record<string,{name:string;icon:string;price:number}>={
 rice:{name:'Lúa gạo',icon:'🌾',price:2},corn:{name:'Ngô',icon:'🌽',price:3},mulberry:{name:'Lá dâu',icon:'🍃',price:4},tea:{name:'Chè xanh',icon:'🍃',price:5},cotton:{name:'Bông vải',icon:'☁️',price:6},herb:{name:'Thảo dược',icon:'🌿',price:8},cabbage:{name:'Cải',icon:'🥬',price:3},flower:{name:'Hoa',icon:'🌸',price:4},peach:{name:'Đào',icon:'🍑',price:5},
 agarwood:{name:'Trầm hương',icon:'🌳',price:20},spice:{name:'Gia vị',icon:'🌶️',price:20},jade:{name:'Ngọc bích',icon:'💎',price:25},
 egg:{name:'Trứng',icon:'🥚',price:5},silkThread:{name:'Tơ tằm',icon:'🧵',price:9},meat:{name:'Thịt',icon:'🍖',price:8},milk:{name:'Sữa',icon:'🥛',price:8},horse:{name:'Ngựa',icon:'🐎',price:20},
 spicedRations:{name:'Lương khô gia vị',icon:'🥠',price:35},jadeSilk:{name:'Lụa ngọc bích',icon:'🎐',price:45},riceCake:{name:'Bánh gạo',icon:'🍘',price:15},rareTea:{name:'Trà trầm hương',icon:'🍵',price:35},riceFlour:{name:'Bột gạo',icon:'🥣',price:7},chungCake:{name:'Bánh chưng',icon:'🍙',price:18},rations:{name:'Lương khô',icon:'🥠',price:14},cornWine:{name:'Rượu nếp ngô',icon:'🍶',price:12},cloth:{name:'Vải thô',icon:'🧶',price:12},brocade:{name:'Lụa gấm',icon:'🎐',price:18},teaBox:{name:'Trà hộp',icon:'🍵',price:13},medicine:{name:'Thuốc trị thương',icon:'💊',price:18},clay:{name:'Đất sét',icon:'🟤',price:3},firewood:{name:'Củi',icon:'🪵',price:3},ceramic:{name:'Bình gốm',icon:'🏺',price:13},tile:{name:'Ngói lưu ly',icon:'🧱',price:15},ore:{name:'Quặng',icon:'⛏️',price:4},tools:{name:'Nông cụ',icon:'🔧',price:14},armor:{name:'Giáp da',icon:'🛡️',price:17},arrows:{name:'Mũi tên',icon:'🏹',price:14},ironwood:{name:'Gỗ Lim',icon:'🪵',price:12},bluestone:{name:'Đá Xanh',icon:'🪨',price:12},nails:{name:'Đinh Sắt',icon:'🔩',price:12},
};
export type Recipe={id:string;name:string;building:BuildingKind;inputs:Record<string,number>;output:string;quantity:number;seconds:number};
export const RECIPES:Recipe[]=[
 {id:'egg',name:'Trứng',building:'Chuồng gà',inputs:{},output:'egg',quantity:1,seconds:45},
 {id:'silkworm',name:'Nuôi tằm',building:'Trại tằm',inputs:{mulberry:2},output:'silkThread',quantity:1,seconds:90},
 {id:'meat',name:'Thịt',building:'Chuồng lợn',inputs:{corn:1},output:'meat',quantity:1,seconds:90},
 {id:'milk',name:'Sữa',building:'Chuồng gia súc',inputs:{corn:1},output:'milk',quantity:1,seconds:90},
 {id:'horse',name:'Nuôi ngựa',building:'Trại ngựa',inputs:{corn:2},output:'horse',quantity:1,seconds:120},
 {id:'riceCake',name:'Bánh gạo',building:'Cối xay',inputs:{rice:2},output:'riceCake',quantity:1,seconds:30},
 {id:'flour',name:'Bột gạo',building:'Cối xay',inputs:{rice:2},output:'riceFlour',quantity:1,seconds:30},
 {id:'chung',name:'Bánh chưng',building:'Bếp làng',inputs:{riceFlour:1,meat:1},output:'chungCake',quantity:1,seconds:75},
 {id:'ration',name:'Lương khô',building:'Bếp làng',inputs:{riceFlour:1},output:'rations',quantity:1,seconds:45},
 {id:'wine',name:'Rượu nếp ngô',building:'Bếp làng',inputs:{corn:2},output:'cornWine',quantity:1,seconds:60},
 {id:'cloth',name:'Vải thô',building:'Xưởng dệt',inputs:{cotton:2},output:'cloth',quantity:1,seconds:60},
 {id:'silk',name:'Lụa gấm',building:'Xưởng dệt',inputs:{silkThread:2},output:'brocade',quantity:1,seconds:90},
 {id:'spicedRations',name:'Lương khô gia vị',building:'Bếp làng',inputs:{rations:1,spice:1},output:'spicedRations',quantity:1,seconds:90},
 {id:'jadeSilk',name:'Lụa ngọc bích',building:'Xưởng dệt',inputs:{brocade:1,jade:1},output:'jadeSilk',quantity:1,seconds:120},
 {id:'rareTea',name:'Trà trầm hương',building:'Trà thất',inputs:{teaBox:1,agarwood:1},output:'rareTea',quantity:1,seconds:90},
 {id:'tea',name:'Trà hộp',building:'Trà thất',inputs:{tea:2},output:'teaBox',quantity:1,seconds:60},
 {id:'medicine',name:'Thuốc trị thương',building:'Dược phường',inputs:{herb:2},output:'medicine',quantity:1,seconds:90},
 {id:'pot',name:'Bình gốm',building:'Lò gốm',inputs:{clay:2,firewood:1},output:'ceramic',quantity:1,seconds:60},
 {id:'tile',name:'Ngói lưu ly',building:'Lò gốm',inputs:{clay:2,firewood:2},output:'tile',quantity:1,seconds:75},
 {id:'tools',name:'Nông cụ',building:'Lò rèn',inputs:{ore:2,firewood:1},output:'tools',quantity:1,seconds:60},
 {id:'armor',name:'Giáp da',building:'Lò rèn',inputs:{ore:1,firewood:1,cloth:1},output:'armor',quantity:1,seconds:90},
 {id:'arrows',name:'Mũi tên',building:'Lò rèn',inputs:{ore:1,firewood:1},output:'arrows',quantity:1,seconds:45},
];
export const FACTORIES:{kind:BuildingKind;icon:string;cost:number;group:string}[]=[
 {kind:'Trại tằm',icon:'🐛',cost:25,group:'Chăn nuôi'},{kind:'Chuồng lợn',icon:'🐖',cost:25,group:'Chăn nuôi'},{kind:'Trại ngựa',icon:'🐎',cost:35,group:'Chăn nuôi'},
 ...(['Cối xay','Bếp làng','Xưởng dệt','Trà thất','Dược phường','Lò gốm'] as BuildingKind[]).map(kind=>({kind,icon:'🏭',cost:40,group:'Phường thủ công'})),
];
export const GEM_PRICE=100;
export const SLOT_COSTS=[0,0,1,2,3] as const;
export const UPGRADE_MATERIALS={ironwood:2,bluestone:2,nails:2};
export const SUPPLIES=['clay','firewood','ore','ironwood','bluestone','nails'] as const;

// New farm processing recipes use two units of fresh input per unit of product.
export const FARM_PROCESSING=[
 {id:'mill',name:'Xay xát',building:'Cối xay',inputs:['rice','wheat'],output:'flour',label:'Gạo / bột cao cấp',price:14},
 {id:'dairy',name:'Xưởng sữa',building:'Xưởng sữa',inputs:['milk'],output:'cheese',label:'Phô mai',price:22},
 {id:'roaster',name:'Rang sấy',building:'Xưởng rang sấy',inputs:['coffee','tea','cocoa'],output:'roasted',label:'Nông sản rang sấy',price:24},
] as const;

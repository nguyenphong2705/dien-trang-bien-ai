export type LivestockKind='chicken'|'cow'|'sheep'|'duck'|'fish';
export const LIVESTOCK:{id:LivestockKind;name:string;price:number;feedPerDay:number;product:string;outputPerDay:number;manurePerDay:number;housing:string}[]=[
 {id:'chicken',name:'Gà',price:18,feedPerDay:1,product:'egg',outputPerDay:2,manurePerDay:.5,housing:'Chuồng gà'},
 {id:'cow',name:'Bò sữa',price:90,feedPerDay:3,product:'milk',outputPerDay:2,manurePerDay:2,housing:'Chuồng gia súc'},
 {id:'sheep',name:'Cừu',price:65,feedPerDay:2,product:'wool',outputPerDay:1,manurePerDay:1,housing:'Chuồng gia súc'},
 {id:'duck',name:'Vịt',price:22,feedPerDay:1,product:'egg',outputPerDay:2,manurePerDay:.5,housing:'Ao cá'},
 {id:'fish',name:'Cá',price:15,feedPerDay:1,product:'fish',outputPerDay:1,manurePerDay:.2,housing:'Ao cá'},
];
export const livestockDefinition=(id:string)=>LIVESTOCK.find(a=>a.id===id);

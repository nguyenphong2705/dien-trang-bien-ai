import type {Building,BuildingKind,GameState} from '@/types/game';

/** A self-contained showcase. Never pass this state to the player's save pipeline. */
export function createFortressPreview(base:GameState):GameState {
 const state:GameState=JSON.parse(JSON.stringify(base));state.startedAt=Date.now();state.rankLevel=13;state.palaceLevel=3;state.citizens=state.citizens.slice(0,3);state.unlockedRegions=[];
 let id=900000;const structures:Building[]=[];
 const put=(kind:BuildingKind,x:number,y:number,width=1,height=1,rotation=0)=>structures.push({id:id++,kind,x,y,width,height,rotation,level:kind==='Nhà ở'?3:1});
 put('Nhà ở',0,3,2,1);put('Nhà ở',0,5,2,1);put('Cối xay',2,7,2,2);put('Luống bậc thang',5,11,3,1);put('Lò rèn',9,1,3,2);
 put('Cổng thành lớn',6,12,3,2);put('Tháp canh gỗ',0,11,2,2);put('Tháp canh gỗ',10,11,2,2);put('Tháp canh gỗ',12,8,2,2);
 for(const x of [2,4,5,9,12,13])put('Tường thành đá',x,13);
 for(const y of [5,6,7])put('Tường thành đá',13,y);
 for(const x of [5,6,7,8,9])put('Đường lát đá',x,4);
 const terrace=structures.find(b=>b.kind==='Luống bậc thang');if(terrace)terrace.terracePlots=Array.from({length:3},()=>({crop:'Chè xanh',growth:85,watered:true}));
 state.buildings=structures;state.plots=Array.from({length:36},(_,i)=>({crop:i%4===0?'Ngô':'Lúa',growth:60+(i%3)*20,watered:true}));return state;
}

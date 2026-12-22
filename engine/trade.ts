import type {BuildingKind,GameState} from '@/types/game';
import {economy,used} from './economy';
import {BOAT_DURATION,CARAVAN_DURATION,CARAVAN_REWARDS,COMMUNITY_CAPACITY,DESTINATIONS,FACTORY_REQUIREMENTS,MILITARY_COOLDOWN,MILITARY_GOODS,ORDER_CLIENTS,ORDER_COOLDOWN,ORDER_COUNT,ORDER_POOL} from '@/data/trade';

export type Order={client:string;item:string;amount:number;coins:number;xp:number;readyAt?:number};
export type TradeState={orders:Order[];caravan:{crates:{item:string;amount:number;loaded:boolean}[];returnAt?:number};boat?:{destination:string;returnAt:number};militaryReadyAt:number;defense:number;chests:number};
const choose=<T,>(list:readonly T[])=>list[Math.floor(Math.random()*list.length)];
const makeOrder=():Order=>({client:choose(ORDER_CLIENTS),item:choose(ORDER_POOL),amount:1+Math.floor(Math.random()*2),coins:25,xp:5});
const makeCrates=()=>Array.from({length:3},()=>({item:choose(ORDER_POOL),amount:1,loaded:false}));
export function trade(s:GameState):TradeState{return s.trade??={orders:Array.from({length:ORDER_COUNT},(_,i)=>i===0?{client:'Dân làng',item:'riceCake',amount:1,coins:25,xp:5}:makeOrder()),caravan:{crates:makeCrates()},militaryReadyAt:0,defense:0,chests:0}}
export function refreshOrders(s:GameState,now=Date.now()){const t=trade(s);for(let i=0;i<t.orders.length;i++)if(t.orders[i].readyAt&&now>=t.orders[i].readyAt!)t.orders[i]=makeOrder()}
const inventory=(s:GameState)=>economy(s).inventory;
function has(s:GameState,goods:Record<string,number>){const inv=inventory(s);return Object.entries(goods).every(([id,n])=>(inv[id]??0)>=n)}
function consume(s:GameState,goods:Record<string,number>){const inv=inventory(s);for(const [id,n] of Object.entries(goods))inv[id]-=n}
export function fulfillOrder(s:GameState,index:number,now=Date.now()){const order=trade(s).orders[index];if(!order||order.readyAt)return 'invalid';if(!has(s,{[order.item]:order.amount}))return 'goods';consume(s,{[order.item]:order.amount});s.coins+=order.coins;s.xp=(s.xp??0)+order.xp;order.readyAt=now+ORDER_COOLDOWN;return 'ok'}
export function rejectOrder(s:GameState,index:number,now=Date.now()){const order=trade(s).orders[index];if(!order||order.readyAt)return false;order.readyAt=now+ORDER_COOLDOWN;return true}
export function loadCrate(s:GameState,index:number){const c=trade(s).caravan,crate=c.crates[index];if(c.returnAt||!crate||crate.loaded)return 'invalid';if(!has(s,{[crate.item]:crate.amount}))return 'goods';consume(s,{[crate.item]:crate.amount});crate.loaded=true;return 'ok'}
export function dispatchCaravan(s:GameState,now=Date.now()){const c=trade(s).caravan;if(c.returnAt||!c.crates.every(v=>v.loaded))return false;c.returnAt=now+CARAVAN_DURATION;return true}
export function claimCaravan(s:GameState,now=Date.now()){const c=trade(s).caravan;if(!c.returnAt||now<c.returnAt)return 'pending';if(used(s)+CARAVAN_REWARDS.length>economy(s).capacity)return 'full';const inv=inventory(s);for(const item of CARAVAN_REWARDS)inv[item]=(inv[item]??0)+1;c.crates=makeCrates();delete c.returnAt;return 'ok'}
export function sendBoat(s:GameState,destination:string,now=Date.now()){if((s.rankLevel??1)<5)return 'level';if(trade(s).boat)return 'busy';if(!DESTINATIONS.some(d=>d.id===destination))return 'invalid';trade(s).boat={destination,returnAt:now+BOAT_DURATION};return 'ok'}
export function claimBoat(s:GameState,now=Date.now()){const t=trade(s),b=t.boat;if(!b||now<b.returnAt)return 'pending';const d=DESTINATIONS.find(d=>d.id===b.destination);if(!d)return 'invalid';if(used(s)+2>economy(s).capacity)return 'full';const inv=inventory(s);inv[d.output]=(inv[d.output]??0)+2;delete t.boat;return 'ok'}
export function fulfillMilitary(s:GameState,now=Date.now()){const t=trade(s);if(now<t.militaryReadyAt)return 'pending';if(!has(s,MILITARY_GOODS))return 'goods';consume(s,MILITARY_GOODS);t.defense+=5;t.chests++;t.militaryReadyAt=now+MILITARY_COOLDOWN;s.xp=(s.xp??0)+10;return 'ok'}
export function openChest(s:GameState){const t=trade(s);if(!t.chests)return 'invalid';if(used(s)+2>economy(s).capacity)return 'full';const inv=inventory(s);inv.nails=(inv.nails??0)+1;inv.bluestone=(inv.bluestone??0)+1;t.chests--;return 'ok'}
export function populationCap(s:GameState){return 5+s.buildings.reduce((sum,b)=>sum+(COMMUNITY_CAPACITY[b.kind]??0),0)}
export function factoryUnlocked(s:GameState,kind:BuildingKind){const req=FACTORY_REQUIREMENTS[kind];return !req||((s.rankLevel??1)>=req.level&&s.citizens.length>=req.population)}

export {market,marketPrice,ensureContracts,fulfillContract,takeLoan} from './market';

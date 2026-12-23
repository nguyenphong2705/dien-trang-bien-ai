import type {GameState,MarketState,StockLot} from '@/types/game';
import {FARM_CROPS,farmCrop} from '@/data/crops';
import {SEED_TYPES,type SeedType} from '@/data/machinery';
export function simulatorPrice(seed:SeedType,minute:number){const i=SEED_TYPES.indexOf(seed),hour=Math.floor(minute/60),season=Math.floor(minute/(1440*30));return Math.max(.1,Number(([.8,1,1.25,.9][i]*(1+.2*Math.sin(season*Math.PI/2+i)+.1*Math.sin(hour*Math.PI/12+i))).toFixed(2)))}
const monthOf=(day:number)=>Math.floor(Math.max(0,day-1)/30);
export function market(s:GameState):MarketState {return s.market??={sales:{},contracts:[],lastContractDay:0,ledger:{revenue:0,expenses:0,lastCash:s.coins},loan:null};}
export function marketPrice(s:GameState,item:string,month=monthOf(s.day)){
 const crop=farmCrop(item),base=crop?crop.seedPrice*3:({egg:5,milk:8,wool:10,fish:7,flour:14,cheese:22,roasted:24} as Record<string,number>)[item]??5;
 const seed=Array.from(item).reduce((v,c)=>v+c.charCodeAt(0),0),season=1+.2*Math.sin((month%12)*Math.PI/6+seed%6);
 const m=market(s),supply=m.sales[`${item}:${month}`]??0,orders=month===monthOf(s.day)?m.contracts.filter(c=>c.item===item&&!c.completed&&c.deadline>=s.day).reduce((n,c)=>n+c.amount,0):0;const demand=1+.1*Math.cos(month*Math.PI/6+seed%5)+Math.min(.25,orders/100);return Math.max(1,Math.round(base*season*demand*Math.max(.6,1-Math.min(supply,200)/500)));
}
function recordPrice(s:GameState,item:string){const m=market(s),month=monthOf(s.day),history=m.priceHistory??={},series=history[item]??=[],price=marketPrice(s,item,month),last=series[series.length-1];if(last?.month===month)last.price=price;else series.push({month,price});if(series.length>12)series.splice(0,series.length-12)}
function recordMonthlyPrices(s:GameState){const m=market(s),month=monthOf(s.day);if(m.lastPriceMonth===month)return;m.lastPriceMonth=month;for(const crop of FARM_CROPS)recordPrice(s,crop.id)}
export function recordMarketSale(s:GameState,item:string,quantity:number){const m=market(s),month=monthOf(s.day),key=`${item}:${month}`;m.sales[key]=(m.sales[key]??0)+quantity;for(const key of Object.keys(m.sales)){const n=Number(key.split(':').pop());if(n<month-11)delete m.sales[key]}recordPrice(s,item)}
export function ensureContracts(s:GameState){
 const m=market(s);m.contracts=m.contracts.filter(c=>c.deadline>=s.day&&!c.completed);
 if(m.contracts.length||m.lastContractDay===s.day)return;m.lastContractDay=s.day;
 const region=s.world?.active??'asia',crops=FARM_CROPS.filter(c=>c.regions.includes(region));
 m.contracts=Array.from({length:Math.min(3,crops.length)},(_,i)=>{const c=crops[(s.day+i)%crops.length],amount=5+i*5;return {id:`${s.day}-${c.id}`,item:c.id,amount,deadline:s.day+3+i,reward:Math.round(marketPrice(s,c.id)*amount*1.25),reputation:2+i}});
}
export function fulfillContract(s:GameState,id:string){
 const m=market(s),contract=m.contracts.find(c=>c.id===id);if(!contract||contract.deadline<s.day)return 'Hợp đồng đã hết hạn';
 const lots=s.farmManager?.lots??[],matching=lots.filter(l=>l.item===contract.item&&l.freshness>0);if(matching.reduce((n,l)=>n+l.quantity,0)<contract.amount)return 'Không đủ nông sản còn tươi';
 let remaining=contract.amount;for(const lot of matching){const take=Math.min(remaining,lot.quantity);lot.quantity-=take;remaining-=take;if(!remaining)break}if(s.farmManager)s.farmManager.lots=lots.filter(l=>l.quantity>0);
 s.coins+=contract.reward;s.gameplay??={};s.gameplay.reputation=(s.gameplay.reputation??0)+contract.reputation;contract.completed=true;recordMarketSale(s,contract.item,contract.amount);return 'Đã giao hàng và nhận thưởng';
}
export function takeLoan(s:GameState,amount:number){const m=market(s);if(m.loan)return 'Đang có khoản vay';if(!Number.isInteger(amount)||amount<100||amount>5000)return 'Khoản vay không hợp lệ';
 observeCash(s);const total=Math.ceil(amount*1.12);s.coins+=amount;m.ledger.lastCash=s.coins;m.loan={remaining:total,installment:Math.ceil(total/6),nextDue:s.day+30};return 'Đã giải ngân khoản vay';}
export function observeCash(s:GameState){const m=market(s),delta=s.coins-m.ledger.lastCash;if(delta>0)m.ledger.revenue+=delta;else m.ledger.expenses-=delta;m.ledger.lastCash=s.coins;}
export function tickMarket(s:GameState){const m=market(s);recordMonthlyPrices(s);observeCash(s);const loan=m.loan;let guard=0;while(loan&&s.day>=loan.nextDue&&guard++<24){const due=loan.dueRemaining??Math.min(loan.installment,loan.remaining),paid=Math.min(Math.max(0,s.coins),due);s.coins-=paid;loan.remaining-=paid;loan.dueRemaining=due-paid;m.ledger.lastCash=s.coins;if(loan.dueRemaining>0)break;delete loan.dueRemaining;loan.nextDue+=30;if(loan.remaining<=0){m.loan=null;break}}}

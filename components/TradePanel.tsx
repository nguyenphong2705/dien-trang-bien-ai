'use client';
import {useEffect} from 'react';
import MarketPanel from './MarketPanel';
import type {GameState} from '@/types/game';
import {ITEMS} from '@/data/economy';
import {DESTINATIONS,MILITARY_GOODS} from '@/data/trade';
import {claimBoat,claimCaravan,dispatchCaravan,fulfillMilitary,fulfillOrder,loadCrate,openChest,populationCap,refreshOrders,rejectOrder,sendBoat,trade} from '@/engine/trade';

export default function TradePanel({s,refresh,notify,onOrder}:{s:GameState;refresh:()=>void;notify:(m:string)=>void;onOrder:()=>void}){
 const t=trade(s),now=Date.now();
 useEffect(()=>{refreshOrders(s);});
 const run=(fn:()=>string|boolean)=>{const v=fn();notify(v===true||v==='ok'?'Thành công':({goods:'Không đủ hàng trong thương khố',full:'Thương khố đầy',pending:'Chưa đến thời gian nhận',level:'Bến thuyền mở ở cấp 5',busy:'Thuyền đang trên đường',invalid:'Thao tác chưa hợp lệ',false:'Chưa đủ điều kiện'}[String(v)]??String(v)));refresh()};
 const wait=(until:number)=>Math.max(0,Math.ceil((until-now)/1000));
 return <section className="mt-4 rounded-2xl border border-[#8c734b]/40 bg-[#1e241d]/95 p-4 text-[#f2e8d5]" aria-label="Giao thương biên ải">
  <div className="flex flex-wrap justify-between gap-2"><h2 className="serif text-xl font-bold">Giao thương & biên phòng</h2><span className="text-sm">👥 {s.citizens.length}/{populationCap(s)} dân · ⭐ {s.xp??0} XP · 🛡 {t.defense} phòng thủ</span></div>
  <div className="mt-3 grid gap-3 lg:grid-cols-2"><div className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">🐎 Dịch trạm · Bảng cáo thị</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{t.orders.map((o,i)=><div key={i} className="rounded bg-[#51432f] p-2 text-xs">{o.readyAt?<span>Đơn mới sau {wait(o.readyAt)} giây</span>:<><b>{o.client}</b><div>{ITEMS[o.item]?.icon} {o.amount} {ITEMS[o.item]?.name} → {o.coins} bạc · {o.xp} XP</div><div className="mt-2 flex gap-2"><button className="rounded bg-[#536d43] px-2 py-1" onClick={()=>run(()=>{const result=fulfillOrder(s,i);if(result==='ok')onOrder();return result})}>Giao hàng</button><button className="rounded bg-[#774437] px-2 py-1" onClick={()=>run(()=>rejectOrder(s,i))}>Từ chối</button></div></>}</div>)}</div></div>
  <div className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">🚚 Đoàn thương buôn</h3><p className="my-2 text-xs">Chất đủ 3 thùng để nhận Gỗ Lim, Đá Xanh, Đinh Sắt và Ngói Lưu Ly.</p><div className="flex flex-wrap gap-2">{t.caravan.crates.map((c,i)=><button key={i} disabled={c.loaded||!!t.caravan.returnAt} className="rounded bg-[#705638] p-2 text-xs disabled:opacity-50" onClick={()=>run(()=>loadCrate(s,i))}>{c.loaded?'✓ ':''}{ITEMS[c.item]?.icon} {c.amount} {ITEMS[c.item]?.name}</button>)}</div><div className="mt-3">{t.caravan.returnAt?<button className="rounded bg-[#536d43] p-2 text-xs" onClick={()=>run(()=>claimCaravan(s))}>{wait(t.caravan.returnAt)?'Trở về sau '+wait(t.caravan.returnAt)+' giây':'Nhận vật liệu'}</button>:<button className="rounded bg-[#536d43] p-2 text-xs" onClick={()=>run(()=>dispatchCaravan(s))}>Xuất phát</button>}</div></div>
  <div className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">⛵ Bến thuyền biên giới</h3><p className="my-2 text-xs">Mở ở cấp chức vụ 5 · mỗi chuyến nhận hai đặc sản.</p>{t.boat?<button className="rounded bg-[#536d43] p-2 text-xs" onClick={()=>run(()=>claimBoat(s))}>{wait(t.boat.returnAt)?'Thuyền về sau '+wait(t.boat.returnAt)+' giây':'Nhận đặc sản'}</button>:<div className="flex flex-wrap gap-2">{DESTINATIONS.map(d=><button key={d.id} className="rounded bg-[#705638] p-2 text-xs" onClick={()=>run(()=>sendBoat(s,d.id))}>{d.icon} {d.name}</button>)}</div>}</div>
  <div className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">⚔ Lệnh quân nhu</h3><p className="my-2 text-xs">{Object.entries(MILITARY_GOODS).map(([id,n])=>n+' '+ITEMS[id].name).join(' · ')} → 1 rương + 5 phòng thủ + 10 XP</p><div className="flex flex-wrap gap-2"><button className="rounded bg-[#536d43] p-2 text-xs" onClick={()=>run(()=>fulfillMilitary(s))}>{wait(t.militaryReadyAt)?'Lệnh mới sau '+wait(t.militaryReadyAt)+' giây':'Giao quân nhu'}</button><button className="rounded bg-[#705638] p-2 text-xs" onClick={()=>run(()=>openChest(s))}>🎁 Mở rương ({t.chests})</button></div></div></div>
 <MarketPanel s={s} refresh={refresh} notify={notify}/>
 </section>
}

'use client';
import {useState} from 'react';
import type {GameState} from '@/types/game';
import {FARM_CROPS,farmCrop} from '@/data/crops';
import {market,marketPrice,ensureContracts,fulfillContract,takeLoan} from '@/engine/trade';

export default function MarketPanel({s,refresh,notify}:{s:GameState;refresh:()=>void;notify:(message:string)=>void}){
 const [selected,setSelected]=useState('rice');const m=market(s);ensureContracts(s);
 const current=Math.floor(Math.max(0,s.day-1)/30),past=(m.priceHistory?.[selected]??[]).filter(p=>p.month<current).slice(-11),values=[...past.map(p=>p.price),marketPrice(s,selected)],max=Math.max(...values,1),points=values.map((v,i)=>`${values.length===1?110:i*220/(values.length-1)},${58-v/max*50}`).join(' ');
 const run=(fn:()=>string)=>{notify(fn());refresh()};
 return <div className="mt-3 grid gap-3 lg:grid-cols-2 text-xs">
  <section className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">📈 Thị trường nông sản</h3><label className="mt-2 block">Cây trồng <select className="ml-2 rounded bg-white p-1 text-slate-900" value={selected} onChange={e=>setSelected(e.target.value)}>{FARM_CROPS.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="mt-2">Giá hiện tại: <b>{marketPrice(s,selected)} bạc / đơn vị</b></div><svg role="img" aria-label="Giá 12 tháng gần nhất" viewBox="0 0 220 65" className="mt-2 h-20 w-full rounded bg-[#51432f]"><polyline points={points} fill="none" stroke="#9bd596" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg><div className="mt-1 text-[#c9b99a]">Tối đa 12 tháng đã ghi · giá thay đổi theo mùa, lượng bán và nhu cầu hợp đồng.</div></section>
  <section className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">📋 Hợp đồng cung ứng</h3><div className="mt-2 space-y-2">{m.contracts.map(c=><div key={c.id} className="rounded bg-[#51432f] p-2"><b>{farmCrop(c.item)?.name??c.item} × {c.amount}</b> · hạn ngày {c.deadline}<div>Thưởng {c.reward} bạc · +{c.reputation} uy tín</div><button className="mt-1 rounded bg-[#536d43] px-2 py-1" onClick={()=>run(()=>fulfillContract(s,c.id))}>Giao hàng</button></div>)}</div></section>
  <section className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">🏦 Ngân hàng</h3>{m.loan?<div className="mt-2">Còn nợ {m.loan.remaining} bạc · kỳ trả {m.loan.installment} bạc · ngày {m.loan.nextDue}</div>:<div className="mt-2 flex flex-wrap gap-2">{[500,1000,2000].map(amount=><button key={amount} className="rounded bg-[#536d43] p-2" onClick={()=>run(()=>takeLoan(s,amount))}>Vay {amount} bạc</button>)}</div>}<p className="mt-2 text-[#c9b99a]">Tổng trả bằng 112% khoản vay, chia sáu kỳ hàng tháng.</p></section>
  <section className="rounded-xl bg-[#342e23] p-3"><h3 className="font-bold">🧾 Chênh lệch dòng tiền ước tính</h3><div className="mt-2">Thu hoạt động: {Math.floor(m.ledger.revenue).toLocaleString('vi-VN')} bạc</div><div>Chi hoạt động: {Math.floor(m.ledger.expenses).toLocaleString('vi-VN')} bạc</div><div className="mt-1 font-bold">Chênh lệch: {Math.floor(m.ledger.revenue-m.ledger.expenses).toLocaleString('vi-VN')} bạc</div><p className="mt-1 text-[#c9b99a]">Tổng thu và chi ước tính theo thay đổi số dư; giải ngân và trả nợ theo dõi riêng.</p></section>
 </div>;
}

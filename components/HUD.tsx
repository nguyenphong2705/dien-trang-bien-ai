'use client';
import {CloudSun, Droplets, Factory, Hammer, MapPin, Pause, Sprout, Tractor, Trash2, Warehouse} from 'lucide-react';
import type {GameState} from '@/types/game';
import {weatherForDay} from '@/engine/gameLoop';
import {FARM_REGIONS} from '@/data/regions';

export type Speed = 0|1|2|4;
export type Heatmap = 'none'|'moisture'|'fertility'|'ph';
export type FarmRegion = 'asia'|'europe'|'america';
export type DockAction = 'field'|'build'|'animals'|'factory'|'garage'|'remove';
export default function HUD({s,speed,onSpeed,heatmap,onHeatmap,region,onRegion,onAction}:{s:GameState;speed:Speed;onSpeed:(v:Speed)=>void;heatmap:Heatmap;onHeatmap:(v:Heatmap)=>void;region:FarmRegion;onRegion:(v:FarmRegion)=>void;onAction:(v:DockAction)=>void}) {
 const month=Math.floor((s.day-1)/30)%12+1, day=(s.day-1)%30+1,season=['Xuân','Hạ','Thu','Đông'][Math.floor((month-1)/3)];
 const items:[DockAction,string,typeof Sprout][]=[['field','Kéo tạo ruộng',Sprout],['build','Công trình',Warehouse],['animals','Chăn nuôi',Sprout],['factory','Nhà máy',Factory],['garage','Gara & máy móc',Tractor],['remove','Phá dỡ',Trash2]];
 return <div className="w-full text-slate-800">
  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/80 bg-white/90 p-3 shadow-sm backdrop-blur-xl">
   <div className="min-w-28 rounded-xl bg-emerald-50 px-4 py-2"><div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Ngân sách</div><b className="text-lg text-slate-900">{Math.floor(s.coins).toLocaleString('vi-VN')} <span className="text-xs">bạc</span></b></div>
   <div className="px-2"><div className="text-[10px] font-semibold uppercase text-slate-500">Lịch nông trại</div><b className="text-sm">Ngày {day} · Tháng {month} · {season}</b></div>
   <div className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2"><CloudSun className="text-sky-600" size={20}/><div><div className="text-[10px] text-slate-500">Thời tiết</div><b className="text-xs">{s.weather}</b></div></div>
   <div className="flex gap-1" aria-label="Dự báo thời tiết 5 ngày">{Array.from({length:5},(_,i)=><div key={i} className="rounded-lg bg-slate-50 px-2 py-1 text-center text-[10px]"><div className="text-slate-500">+{i+1}</div><div className="font-semibold">{weatherForDay(s.day+i+1)}</div></div>)}</div>
   <div className="flex rounded-xl bg-slate-100 p-1" aria-label="Tốc độ mô phỏng">{([0,1,2,4] as Speed[]).map(n=><button key={n} onClick={()=>onSpeed(n)} aria-pressed={speed===n} className={'rounded-lg px-3 py-2 text-xs font-bold '+(speed===n?'bg-emerald-600 text-white shadow-sm':'text-slate-600 hover:bg-white')}>{n===0?<Pause size={14}/>:n+'×'}</button>)}</div>
   <label className="flex items-center gap-1 rounded-xl bg-slate-100 px-2 text-slate-600"><MapPin size={15}/><select aria-label="Chọn vùng" value={region} onChange={e=>onRegion(e.target.value as FarmRegion)} className="bg-transparent py-2 text-xs font-semibold outline-none">{FARM_REGIONS.map(r=><option key={r.id} value={r.id}>{r.name}{s.world?.unlocked.includes(r.id)||r.id==='asia'?'':` · cấp ${r.requiredLevel}, ${r.unlockCost} bạc`}</option>)}</select></label>
  </div>
  <div className="fixed bottom-3 left-1/2 z-40 flex w-[min(1100px,calc(100%-1.5rem))] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/95 p-2 shadow-xl backdrop-blur-xl">
   <div className="flex flex-wrap gap-1">{items.map(([id,label,Icon])=><button key={id} onClick={()=>onAction(id)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"><Icon size={16}/>{label}</button>)}</div>
   <label className="flex items-center gap-1 rounded-xl bg-emerald-50 px-2 text-emerald-800"><Droplets size={15}/><select aria-label="Lớp phủ đất" value={heatmap} onChange={e=>onHeatmap(e.target.value as Heatmap)} className="bg-transparent py-2 text-xs font-semibold outline-none"><option value="none">Tắt lớp phủ</option><option value="moisture">Độ ẩm</option><option value="fertility">Độ phì NPK</option><option value="ph">Độ pH</option></select></label>
  </div>
 </div>;
}

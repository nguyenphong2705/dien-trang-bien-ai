'use client';
import type {GameState} from '@/types/game';
import {CAREER,careerLevel,requirements,promote} from '@/engine/progression';

export default function CareerPanel({s,refresh,notify}:{s:GameState;refresh:()=>void;notify:(message:string)=>void}) {
  const level=careerLevel(s), tier=Math.floor((level-1)/10), checks=requirements(s);
  return <section className="mb-4 rounded-xl border border-[#dfe9d9] bg-[#f5f9f2] p-3" aria-label="Tiến trình chức vụ">
    <div className="text-[10px] font-bold uppercase tracking-wider text-[#718369]">Chức vụ · Tier {tier+1}</div>
    <h3 className="mt-1 text-sm font-bold">{CAREER[tier].title} · Level {(level-1)%10+1}/10</h3>
    <p className="mt-1 text-[10px] text-[#718369]">{CAREER[tier].grade} · {CAREER[tier].base}</p>
    <details className="mt-2" open><summary className="cursor-pointer text-xs font-semibold">Điều kiện cấp tiếp theo</summary><ul className="mt-2 space-y-1">{checks.map(c=><li key={c.label} className={'flex justify-between gap-2 text-[10px] '+(c.current>=c.required?'text-[#5f8057]':'text-[#a34d3e]')}><span>{c.current>=c.required?'✓':'○'} {c.label}{c.spend?' (tiêu hao)':''}</span><span>{Math.floor(c.current).toLocaleString('vi-VN')} / {c.required.toLocaleString('vi-VN')}</span></li>)}</ul></details>
    <button onClick={()=>{const result=promote(s);notify(result.reason);if(result.ok)refresh()}} disabled={level>=60} className="mt-3 w-full rounded-lg bg-[#536b45] p-2 text-xs font-bold text-white disabled:opacity-50">{level>=60?'Đã đạt cấp tối đa':level%10===0?'Thăng chức':'Nâng cấp chức vụ'}</button>
    <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold">Xem 6 cấp chức vụ</summary><ol className="mt-2 space-y-1">{CAREER.map((rank,i)=><li key={rank.title} className={'rounded-md p-2 text-[10px] '+(i===tier?'bg-[#dfead9] font-bold':'bg-white')}><span>Tier {i+1} · {rank.title}</span><span className="block text-[#718369]">{rank.grade} · {rank.base}</span></li>)}</ol></details>
  </section>;
}

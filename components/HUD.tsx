import {GameState} from '@/types/game';

function formatResource(value: number) {
  const divisor = value >= 1_000_000_000 ? 1_000_000_000 : value >= 1_000_000 ? 1_000_000 : 1;
  if (divisor === 1) return value.toLocaleString('vi-VN');
  const formatted = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2}).format(value / divisor);
  return formatted + (divisor === 1_000_000_000 ? 'G' : 'M');
}

export default function HUD({s}:{s:GameState}) {
  const resources: [string, string, number][] = [['🪙','Quan tiền',s.coins],['🌾','Lương thực',s.food],['🪵','Gỗ',s.wood],['🪨','Đá',s.stone],['👥','Dân cư',s.citizens.length]];
  return <div className="resources flex items-center gap-4">{resources.map(([icon,label,value])=><div key={label} className="flex min-w-[75px] items-center gap-2 border-r border-[#e7e8dd] pr-4"><span className="text-xl">{icon}</span><div><div className="whitespace-nowrap text-[10px] text-[#98a18e]">{label}</div><div className="text-sm font-bold" title={value.toLocaleString('vi-VN')}>{formatResource(value)}</div></div></div>)}</div>;
}

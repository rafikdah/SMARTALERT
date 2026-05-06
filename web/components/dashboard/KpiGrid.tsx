import { Clock, TrendingDown, TrendingUp, Wrench, Zap } from 'lucide-react';
import type { KpiData } from '@/lib/data';

interface KpiGridProps { data: KpiData }

interface CardProps {
  label: string;
  value: string;
  unit: string;
  trend: number;
  icon: React.ReactNode;
  iconBg: string;
}

function KpiCard({ label, value, unit, trend, icon, iconBg }: CardProps) {
  const positive = trend > 0;
  const TrendIcon = positive ? TrendingUp : TrendingDown;
  const trendColor = trend > 0 ? 'text-emerald-500' : 'text-red-400';

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex items-start gap-4">
      <div className={`${iconBg} w-11 h-11 rounded-lg flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">
          {value} <span className="text-sm font-normal text-gray-500">{unit}</span>
        </p>
        <div className={`flex items-center gap-1 mt-1 text-xs font-medium ${trendColor}`}>
          <TrendIcon className="w-3.5 h-3.5" />
          <span>{Math.abs(trend)}% vs last period</span>
        </div>
      </div>
    </div>
  );
}

export default function KpiGrid({ data }: KpiGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <KpiCard label="MTTR" value={String(data.mttr)} unit="min" trend={data.mttrTrend} iconBg="bg-blue-50" icon={<Clock className="w-5 h-5 text-blue-500" />} />
      <KpiCard label="MTBF" value={String(data.mtbf)} unit="hrs" trend={data.mtbfTrend} iconBg="bg-emerald-50" icon={<Zap className="w-5 h-5 text-emerald-500" />} />
      <KpiCard label="Total Downtime" value={String(data.downtime)} unit="hrs" trend={data.downtimeTrend} iconBg="bg-red-50" icon={<TrendingDown className="w-5 h-5 text-red-400" />} />
      <KpiCard label="Interventions" value={String(data.interventions)} unit="" trend={data.interventionsTrend} iconBg="bg-violet-50" icon={<Wrench className="w-5 h-5 text-violet-500" />} />
    </div>
  );
}

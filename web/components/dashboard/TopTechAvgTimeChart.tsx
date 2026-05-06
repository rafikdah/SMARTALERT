'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import type { TechPerf } from '@/lib/api';

const COLORS = ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'];

interface Props { data: TechPerf[] }

export default function TopTechAvgTimeChart({ data }: Props) {
  // Only techs with at least 1 intervention, sorted by lowest avg time
  const eligible = data.filter((t) => t.interventions > 0);
  const top5 = [...eligible].sort((a, b) => a.avgDureeMinutes - b.avgDureeMinutes).slice(0, 5);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Top 5 Technicians — Lowest Avg. Intervention Time (min)</h2>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={top5} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="nom" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} unit=" min" />
          <Tooltip formatter={(v: number) => [`${v} min`, 'Avg. Time']} labelFormatter={(l) => `Tech: ${l}`} />
          <Bar dataKey="avgDureeMinutes" radius={[4, 4, 0, 0]}>
            {top5.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import type { MachinePerf } from '@/lib/api';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];

interface Props { data: MachinePerf[] }

export default function TopDowntimeChart({ data }: Props) {
  const top5 = [...data].sort((a, b) => b.downtimeMinutes - a.downtimeMinutes).slice(0, 5);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Top 5 Machines — Downtime (min)</h2>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={top5} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="nom" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} unit=" min" />
          <Tooltip formatter={(v: number) => [`${v} min`, 'Downtime']} />
          <Bar dataKey="downtimeMinutes" radius={[4, 4, 0, 0]}>
            {top5.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

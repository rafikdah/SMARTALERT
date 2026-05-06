'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { MachinePerf } from '@/lib/api';

interface Props { data: MachinePerf[] }

export default function WeakMtbfChart({ data }: Props) {
  const worst = [...data].sort((a, b) => a.mtbf - b.mtbf).slice(0, 8);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Machines with Lowest MTBF (hr)</h2>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={worst} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="nom" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 11 }} unit=" hr" />
          <Tooltip formatter={(v: number) => [`${v} hr`, 'MTBF']} />
          <Bar dataKey="mtbf" name="MTBF (hr)" fill="#f97316" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

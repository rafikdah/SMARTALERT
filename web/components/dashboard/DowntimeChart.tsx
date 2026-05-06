'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { DowntimePoint } from '@/lib/data';

interface Props { data: DowntimePoint[] }

export default function DowntimeChart({ data }: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Downtime by Department</h2>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="department" tick={{ fontSize: 11 }} />
          <YAxis yAxisId="left"  tick={{ fontSize: 11 }} unit=" hr" />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="left"  dataKey="downtime"      name="Downtime (hr)" fill="#f87171" radius={[4,4,0,0]} />
          <Bar yAxisId="right" dataKey="interventions" name="Interventions"  fill="#818cf8" radius={[4,4,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

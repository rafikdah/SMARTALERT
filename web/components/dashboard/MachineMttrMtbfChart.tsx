'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { MachinePerf } from '@/lib/api';

interface Props {
  data: MachinePerf[];
  selected: string;
  onSelect: (nom: string) => void;
}

export default function MachineMttrMtbfChart({ data, selected, onSelect }: Props) {
  const machine = data.find((m) => m.nom === selected);
  const chartData = machine
    ? [
        { name: 'MTTR', value: machine.mttr, unit: 'min' },
        { name: 'MTBF', value: machine.mtbf * 60, unit: 'min' },
        { name: 'Downtime', value: machine.downtimeMinutes, unit: 'min' },
      ]
    : [];

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">MTBF / MTTR / Downtime by Machine</h2>
        <select
          className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white"
          value={selected}
          onChange={(e) => onSelect(e.target.value)}
        >
          {data.map((m) => (
            <option key={m.machineId} value={m.nom}>{m.nom}</option>
          ))}
        </select>
      </div>
      {machine && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">MTTR</p>
            <p className="text-lg font-bold text-blue-600">{machine.mttr} min</p>
          </div>
          <div className="bg-green-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">MTBF</p>
            <p className="text-lg font-bold text-green-600">{machine.mtbf} hr</p>
          </div>
          <div className="bg-red-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Total Downtime</p>
            <p className="text-lg font-bold text-red-600">{machine.downtimeMinutes} min</p>
          </div>
        </div>
      )}
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 11 }} unit=" min" />
          <Tooltip formatter={(v: number) => [`${v} min`]} />
          <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

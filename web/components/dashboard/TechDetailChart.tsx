'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { TechPerf } from '@/lib/api';

interface Props {
  data: TechPerf[];
  selected: string;
  onSelect: (nom: string) => void;
}

export default function TechDetailChart({ data, selected, onSelect }: Props) {
  const tech = data.find((t) => `${t.prenom} ${t.nom}` === selected);

  const chartData = tech
    ? [
        { name: 'Interventions', value: tech.interventions },
        { name: 'Avg. Duration (min)', value: tech.avgDureeMinutes },
        { name: 'Total (min)', value: tech.totalDureeMinutes },
      ]
    : [];

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Technician Detail</h2>
        <select
          className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white"
          value={selected}
          onChange={(e) => onSelect(e.target.value)}
        >
          {data.map((t) => (
            <option key={t.technicienId} value={`${t.prenom} ${t.nom}`}>
              {t.prenom} {t.nom}
            </option>
          ))}
        </select>
      </div>

      {tech && (
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Interventions</p>
            <p className="text-lg font-bold text-blue-600">{tech.interventions}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Avg. Duration</p>
            <p className="text-lg font-bold text-green-600">{tech.avgDureeMinutes} min</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Department</p>
            <p className="text-sm font-bold text-purple-600">{tech.departement}</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500">Shift</p>
            <p className="text-sm font-bold text-orange-600">{tech.shift}</p>
          </div>
        </div>
      )}

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

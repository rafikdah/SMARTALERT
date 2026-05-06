const fs = require('fs');
const path = require('path');

const write = (filePath, content) => {
  const full = path.join(__dirname, filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  console.log('wrote', filePath);
};

// ── page.tsx ──────────────────────────────────────────────────────────────────
write('app/page.tsx', `'use client';

import { useState } from 'react';
import Sidebar from '@/components/dashboard/Sidebar';
import Topbar from '@/components/dashboard/Topbar';
import KpiGrid from '@/components/dashboard/KpiGrid';
import MttrMtbfChart from '@/components/dashboard/MttrMtbfChart';
import DowntimeChart from '@/components/dashboard/DowntimeChart';
import IncidentShiftChart from '@/components/dashboard/IncidentShiftChart';
import InterventionsChart from '@/components/dashboard/InterventionsChart';
import { kpiData, mttrMtbfData, downtimeData, shiftData, interventionsData, type Filters } from '@/lib/data';

export default function DashboardPage() {
  const [filters, setFilters] = useState<Filters>({ department: 'All', shift: 'All', dateRange: 'Last 7 days' });
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar filters={filters} onChange={setFilters} />
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          <KpiGrid data={kpiData} />
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <MttrMtbfChart data={mttrMtbfData} />
            <DowntimeChart data={downtimeData} />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <IncidentShiftChart data={shiftData} />
            <InterventionsChart data={interventionsData} />
          </div>
        </main>
      </div>
    </div>
  );
}
`);

// ── layout.tsx ────────────────────────────────────────────────────────────────
write('app/layout.tsx', `import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SmartAlert Dashboard',
  description: 'Industrial maintenance operations monitoring',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className + ' bg-gray-50 text-gray-900 antialiased'}>
        {children}
      </body>
    </html>
  );
}
`);

// ── globals.css ───────────────────────────────────────────────────────────────
write('app/globals.css', `@tailwind base;
@tailwind components;
@tailwind utilities;
`);

// ── Sidebar.tsx ───────────────────────────────────────────────────────────────
write('components/dashboard/Sidebar.tsx', `'use client';

import { Activity, BarChart2, Bell, Cog, LayoutDashboard, Users, Wrench } from 'lucide-react';

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard', active: true },
  { icon: Bell,            label: 'Alerts' },
  { icon: Wrench,          label: 'Interventions' },
  { icon: BarChart2,       label: 'Reports' },
  { icon: Users,           label: 'Users' },
  { icon: Cog,             label: 'Settings' },
];

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 bg-gray-900 flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-800">
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
          <Activity className="w-4 h-4 text-white" />
        </div>
        <span className="text-white font-semibold tracking-wide">SmartAlert</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ icon: Icon, label, active }) => (
          <button
            key={label}
            className={\`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors \${
              active
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            }\`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-800">
        <p className="text-xs text-gray-500">v1.0.0</p>
      </div>
    </aside>
  );
}
`);

// ── Topbar.tsx ────────────────────────────────────────────────────────────────
write('components/dashboard/Topbar.tsx', `'use client';

import { Calendar, ChevronDown } from 'lucide-react';
import { DEPARTMENTS, SHIFTS, DATE_RANGES, type Filters } from '@/lib/data';

interface TopbarProps {
  filters: Filters;
  onChange: (f: Filters) => void;
}

function Select({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="appearance-none bg-white border border-gray-200 text-gray-700 text-sm rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
      >
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-2.5 w-4 h-4 text-gray-400" />
    </div>
  );
}

export default function Topbar({ filters, onChange }: TopbarProps) {
  const set = (key: keyof Filters) => (v: string) => onChange({ ...filters, [key]: v });

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Operations Dashboard</h1>
        <p className="text-xs text-gray-500">Real-time maintenance KPIs</p>
      </div>

      <div className="flex items-center gap-3">
        <Select value={filters.department} options={DEPARTMENTS} onChange={set('department')} />
        <Select value={filters.shift}      options={SHIFTS}       onChange={set('shift')} />

        <div className="relative flex items-center">
          <Calendar className="absolute left-3 w-4 h-4 text-gray-400" />
          <select
            value={filters.dateRange}
            onChange={e => set('dateRange')(e.target.value)}
            className="appearance-none bg-white border border-gray-200 text-gray-700 text-sm rounded-lg pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {DATE_RANGES.map(o => <option key={o}>{o}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-2.5 w-4 h-4 text-gray-400" />
        </div>
      </div>
    </header>
  );
}
`);

// ── KpiGrid.tsx ───────────────────────────────────────────────────────────────
write('components/dashboard/KpiGrid.tsx', `import { Clock, TrendingDown, TrendingUp, Wrench, Zap } from 'lucide-react';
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
      <div className={\`\${iconBg} w-11 h-11 rounded-lg flex items-center justify-center shrink-0\`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">
          {value} <span className="text-sm font-normal text-gray-500">{unit}</span>
        </p>
        <div className={\`flex items-center gap-1 mt-1 text-xs font-medium \${trendColor}\`}>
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
`);

// ── MttrMtbfChart.tsx ─────────────────────────────────────────────────────────
write('components/dashboard/MttrMtbfChart.tsx', `'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { MttrMtbfPoint } from '@/lib/data';

interface Props { data: MttrMtbfPoint[] }

export default function MttrMtbfChart({ data }: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">MTTR & MTBF Over Time</h2>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis yAxisId="left"  tick={{ fontSize: 11 }} unit=" min" />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} unit=" hr" />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line yAxisId="left"  type="monotone" dataKey="mttr" name="MTTR (min)" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
          <Line yAxisId="right" type="monotone" dataKey="mtbf" name="MTBF (hr)"  stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
`);

// ── DowntimeChart.tsx ─────────────────────────────────────────────────────────
write('components/dashboard/DowntimeChart.tsx', `'use client';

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
`);

// ── IncidentShiftChart.tsx ────────────────────────────────────────────────────
write('components/dashboard/IncidentShiftChart.tsx', `'use client';

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { ShiftIncidentPoint } from '@/lib/data';

interface Props { data: ShiftIncidentPoint[] }

export default function IncidentShiftChart({ data }: Props) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-1">Incidents by Shift</h2>
      <p className="text-xs text-gray-500 mb-4">Total: {total} incidents</p>
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="shift"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={3}
            label={({ shift, percent }) => \`\${shift} \${(percent * 100).toFixed(0)}%\`}
            labelLine={false}
          >
            {data.map((entry) => (
              <Cell key={entry.shift} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(v: number) => [v, 'Incidents']} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
`);

// ── InterventionsChart.tsx ────────────────────────────────────────────────────
write('components/dashboard/InterventionsChart.tsx', `'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { InterventionPoint } from '@/lib/data';

interface Props { data: InterventionPoint[] }

export default function InterventionsChart({ data }: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-900 mb-4">Interventions by Department & Shift</h2>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="department" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Morning"   name="Morning"   fill="#6366f1" radius={[3,3,0,0]} />
          <Bar dataKey="Afternoon" name="Afternoon" fill="#8b5cf6" radius={[3,3,0,0]} />
          <Bar dataKey="Night"     name="Night"     fill="#ec4899" radius={[3,3,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
`);

console.log('All files written successfully.');

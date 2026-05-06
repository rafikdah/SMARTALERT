'use client';

import { Calendar, ChevronDown, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { DATE_RANGES, type Filters } from '@/lib/data';

interface TopbarProps {
  filters: Filters;
  onChange: (f: Filters) => void;
  departments: string[];
  shifts: string[];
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

export default function Topbar({ filters, onChange, departments, shifts }: TopbarProps) {
  const router = useRouter();
  const set = (key: keyof Filters) => (v: string) => onChange({ ...filters, [key]: v });

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Operations Dashboard</h1>
        <p className="text-xs text-gray-500">Real-time maintenance KPIs</p>
      </div>

      <div className="flex items-center gap-3">
        <Select value={filters.department} options={departments} onChange={set('department')} />
        <Select value={filters.shift}      options={shifts}       onChange={set('shift')} />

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

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-500 transition-colors ml-2"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

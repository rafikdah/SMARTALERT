'use client';

import { Activity, BarChart2, Bell, Cog, LayoutDashboard, LogOut, Users, Wrench } from 'lucide-react';
import { useRouter } from 'next/navigation';

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
  { icon: Bell,            label: 'Alerts',    href: '/alerts' },
  { icon: Wrench,          label: 'Interventions' },
  { icon: BarChart2,       label: 'Reports',   href: '/reports' },
  { icon: Users,           label: 'Users',     href: '/users' },
  { icon: Cog,             label: 'Settings' },
];

interface SidebarProps { activePage?: string }

export default function Sidebar({ activePage }: SidebarProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  };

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
        {NAV.map(({ icon: Icon, label, href }) => {
          const isActive = activePage ? activePage === label : !href || href === '/';
          return (
            <button
              key={label}
              onClick={() => href && router.push(href)}
              disabled={!href}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : href
                  ? 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  : 'text-gray-600 cursor-not-allowed'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-800 flex items-center justify-between">
        <p className="text-xs text-gray-500">v1.0.0</p>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </aside>
  );
}

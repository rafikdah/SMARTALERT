'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/dashboard/Sidebar';
import TopDowntimeChart from '@/components/dashboard/TopDowntimeChart';
import WeakMtbfChart from '@/components/dashboard/WeakMtbfChart';
import MachineMttrMtbfChart from '@/components/dashboard/MachineMttrMtbfChart';
import { fetchMachineReports, fetchDepartements, type MachinePerf } from '@/lib/api';
import { Loader2, LogOut } from 'lucide-react';

export default function ReportsPage() {
  const router = useRouter();
  const [data, setData] = useState<MachinePerf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [departments, setDepts] = useState<string[]>(['All']);
  const [department, setDepartment] = useState('All');
  const [selectedMachine, setSelectedMachine] = useState('');
  const [myRole, setMyRole] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d: { role?: string | null }) => setMyRole(d.role ?? null))
      .catch(() => {});
  }, []);

  const load = useCallback(async (dept: string) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchMachineReports(dept === 'All' ? undefined : dept);
      setData(result);
      if (result.length > 0 && !selectedMachine) {
        setSelectedMachine(result[0].nom);
      }
    } catch (err: any) {
      if (err.message === 'UNAUTHORIZED') { router.replace('/login'); return; }
      setError(err.message ?? 'Erreur');
    } finally {
      setLoading(false);
    }
  }, [router, selectedMachine]);

  useEffect(() => {
    fetchDepartements().then(setDepts);
    load('All');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeptChange = (dept: string) => {
    setDepartment(dept);
    load(dept);
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar activePage="Reports" />
      <div className="flex-1 flex flex-col overflow-hidden">
          {/* Topbar simple */}
          <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Reports</h1>
              <p className="text-xs text-gray-500">Machine performance</p>
            </div>
            <button
              onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); router.replace('/login'); }}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-500 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </header>
        <main className="flex-1 overflow-y-auto p-6">
          {/* Header + onglets + filtre */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex gap-2">
              <button className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white font-medium">
                Machines
              </button>
              {['PLANT_MANAGER', 'MAINTENANCE_MANAGER'].includes(myRole ?? '') && (
                <button
                  onClick={() => router.push('/reports/technicians')}
                  className="px-4 py-2 text-sm rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  Technicians
                </button>
              )}
            </div>
            <select
              className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white shadow-sm"
              value={department}
              onChange={(e) => handleDeptChange(e.target.value)}
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : error ? (
            <div className="text-red-500 text-sm">{error}</div>
          ) : (
            <div className="space-y-6">
              {/* Row 1 : top 5 downtime */}
              <TopDowntimeChart data={data} />

              {/* Row 2 : MTBF faibles */}
              <WeakMtbfChart data={data} />

              {/* Row 3 : détail par machine */}
              <MachineMttrMtbfChart
                data={data}
                selected={selectedMachine}
                onSelect={setSelectedMachine}
              />

              {/* Table récap */}
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                  <h2 className="text-sm font-semibold text-gray-900">All Machines Summary</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">Machine</th>
                        <th className="px-4 py-3 text-left">Department</th>
                        <th className="px-4 py-3 text-right">Interventions</th>
                        <th className="px-4 py-3 text-right">Downtime (min)</th>
                        <th className="px-4 py-3 text-right">MTTR (min)</th>
                        <th className="px-4 py-3 text-right">MTBF (hr)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.map((m) => (
                        <tr
                          key={m.machineId}
                          className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => setSelectedMachine(m.nom)}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900">{m.nom}</td>
                          <td className="px-4 py-3 text-gray-500">{m.departement}</td>
                          <td className="px-4 py-3 text-right">{m.interventions}</td>
                          <td className="px-4 py-3 text-right font-medium text-red-600">{m.downtimeMinutes}</td>
                          <td className="px-4 py-3 text-right text-blue-600">{m.mttr}</td>
                          <td className="px-4 py-3 text-right text-green-600">{m.mtbf}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

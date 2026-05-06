'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/dashboard/Sidebar';
import TopTechInterventionsChart from '@/components/dashboard/TopTechInterventionsChart';
import TopTechAvgTimeChart from '@/components/dashboard/TopTechAvgTimeChart';
import TechDetailChart from '@/components/dashboard/TechDetailChart';
import { getToken, clearToken, fetchTechReports, fetchDepartements, fetchShifts, type TechPerf } from '@/lib/api';
import { Loader2, LogOut } from 'lucide-react';

export default function TechReportsPage() {
  const router = useRouter();
  const [data, setData] = useState<TechPerf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [departments, setDepts] = useState<string[]>(['All']);
  const [shifts, setShifts] = useState<string[]>(['All']);
  const [department, setDepartment] = useState('All');
  const [shift, setShift] = useState('All');
  const [selectedTech, setSelectedTech] = useState('');

  const load = useCallback(async (dept: string, sh: string) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchTechReports(
        dept !== 'All' ? dept : undefined,
        sh !== 'All' ? sh : undefined,
      );
      setData(result);
      if (result.length > 0) {
        setSelectedTech(`${result[0].prenom} ${result[0].nom}`);
      }
    } catch (err: any) {
      if (err.message === 'UNAUTHORIZED') { router.replace('/login'); return; }
      setError(err.message ?? 'Error');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getToken()) { router.replace('/login'); return; }
    Promise.all([fetchDepartements(), fetchShifts()]).then(([d, s]) => {
      setDepts(d);
      setShifts(s);
    });
    load('All', 'All');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilter = (dept: string, sh: string) => {
    setDepartment(dept);
    setShift(sh);
    load(dept, sh);
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar activePage="Reports" />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Technician Performance</h1>
            <p className="text-xs text-gray-500">Maintenance technician evaluation</p>
          </div>
          <button
            onClick={() => { clearToken(); router.replace('/login'); }}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {/* Navigation onglets + filtres */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex gap-2">
              <button
                onClick={() => router.push('/reports')}
                className="px-4 py-2 text-sm rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Machines
              </button>
              <button className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white font-medium">
                Technicians
              </button>
            </div>
            <div className="flex gap-2">
              <select
                className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white shadow-sm"
                value={department}
                onChange={(e) => handleFilter(e.target.value, shift)}
              >
                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select
                className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white shadow-sm"
                value={shift}
                onChange={(e) => handleFilter(department, e.target.value)}
              >
                {shifts.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : error ? (
            <div className="text-red-500 text-sm">{error}</div>
          ) : (
            <div className="space-y-6">
              {/* Row 1 : Top 5 interventions + Top 5 temps moyen */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TopTechInterventionsChart data={data} />
                <TopTechAvgTimeChart data={data} />
              </div>

              {/* Row 2 : Détail technicien */}
              {data.length > 0 && (
                <TechDetailChart
                  data={data}
                  selected={selectedTech}
                  onSelect={setSelectedTech}
                />
              )}

              {/* Table récap */}
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                  <h2 className="text-sm font-semibold text-gray-900">All Technicians Summary</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">Technician</th>
                        <th className="px-4 py-3 text-left">Department</th>
                        <th className="px-4 py-3 text-left">Shift</th>
                        <th className="px-4 py-3 text-right">Interventions</th>
                        <th className="px-4 py-3 text-right">Avg. Duration (min)</th>
                        <th className="px-4 py-3 text-right">Total (min)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.map((t) => (
                        <tr
                          key={t.technicienId}
                          className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => setSelectedTech(`${t.prenom} ${t.nom}`)}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900">{t.prenom} {t.nom}</td>
                          <td className="px-4 py-3 text-gray-500">{t.departement}</td>
                          <td className="px-4 py-3 text-gray-500">{t.shift}</td>
                          <td className="px-4 py-3 text-right font-medium text-blue-600">{t.interventions}</td>
                          <td className="px-4 py-3 text-right text-green-600">{t.avgDureeMinutes}</td>
                          <td className="px-4 py-3 text-right text-gray-700">{t.totalDureeMinutes}</td>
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

'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/dashboard/Sidebar';
import Topbar from '@/components/dashboard/Topbar';
import KpiGrid from '@/components/dashboard/KpiGrid';
import MttrMtbfChart from '@/components/dashboard/MttrMtbfChart';
import DowntimeChart from '@/components/dashboard/DowntimeChart';
import IncidentShiftChart from '@/components/dashboard/IncidentShiftChart';
import InterventionsChart from '@/components/dashboard/InterventionsChart';
import { getToken, fetchDashboard, fetchDepartements, fetchShifts, type DashboardData } from '@/lib/api';
import type { Filters } from '@/lib/data';
import { Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>({
    department: 'All',
    shift: 'All',
    dateRange: 'Last 7 days',
  });
  const [data, setData]           = useState<DashboardData | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [departments, setDepts]   = useState<string[]>(['All']);
  const [shifts, setShifts]       = useState<string[]>(['All']);

  const load = useCallback(async (f: Filters) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchDashboard(f);
      setData(result);
    } catch (err: any) {
      if (err.message === 'UNAUTHORIZED') {
        router.replace('/login');
        return;
      }
      setError(err.message ?? 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Redirect to login if no token, then load data
  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    // Load departments and shifts from DB in parallel with dashboard data
    Promise.all([fetchDepartements(), fetchShifts()]).then(([depts, shfts]) => {
      setDepts(depts);
      setShifts(shfts);
    });
    load(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (f: Filters) => {
    setFilters(f);
    load(f);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar activePage="Dashboard" />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar filters={filters} onChange={handleFilterChange} departments={departments} shifts={shifts} />
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          )}
          {error && !loading && (
            <div className="flex items-center justify-center h-64">
              <p className="text-red-500 text-sm">{error}</p>
            </div>
          )}
          {data && !loading && (
            <>
              <KpiGrid data={data.kpi} />
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <MttrMtbfChart data={data.mttrMtbf} />
                <DowntimeChart data={data.downtimeByDept} />
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <IncidentShiftChart data={data.incidentsByShift} />
                <InterventionsChart data={data.interventionsByDeptShift} shiftNames={data.shiftNames} />
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

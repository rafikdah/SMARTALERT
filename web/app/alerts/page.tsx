'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/dashboard/Sidebar';
import { getToken, fetchAlerts, fetchDepartements, type Alert } from '@/lib/api';
import { Search, RefreshCw, Filter, Loader2, ChevronDown } from 'lucide-react';

const STATUS_OPTIONS = [
  'ALL', 'NEW', 'ACCEPTED', 'IN_PROGRESS',
  'AWAITING_VALIDATION', 'BEING_VALIDATED', 'CLOSED', 'REJECTED',
];

const STATUS_STYLE: Record<string, string> = {
  NEW:                 'bg-yellow-100 text-yellow-800',
  ACCEPTED:            'bg-blue-100 text-blue-800',
  IN_PROGRESS:         'bg-indigo-100 text-indigo-800',
  AWAITING_VALIDATION: 'bg-orange-100 text-orange-800',
  BEING_VALIDATED:     'bg-purple-100 text-purple-800',
  CLOSED:              'bg-emerald-100 text-emerald-800',
  REJECTED:            'bg-red-100 text-red-800',
};

const STATUS_LABEL: Record<string, string> = {
  NEW: 'New',
  ACCEPTED: 'Accepted',
  IN_PROGRESS: 'In Progress',
  AWAITING_VALIDATION: 'Awaiting Validation',
  BEING_VALIDATED: 'Being Validated',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
};

function formatDate(d: string) {
  const date = new Date(d);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateTime(d: string) {
  const date = new Date(d);
  return date.toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function AlertsPage() {
  const router = useRouter();

  const [alerts, setAlerts]           = useState<Alert[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatus]     = useState('ALL');
  const [deptFilter, setDept]         = useState('ALL');
  const [dateFrom, setDateFrom]       = useState('');
  const [dateTo, setDateTo]           = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected]       = useState<Alert | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, depts] = await Promise.all([
        fetchAlerts(),
        fetchDepartements(),
      ]);
      setAlerts(data);
      setDepartments(depts);
    } catch (err: any) {
      if (err.message === 'UNAUTHORIZED') router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getToken()) { router.replace('/login'); return; }
    load();
  }, [load, router]);

  const filtered = alerts.filter(a => {
    const date = new Date(a.horodatageCreation);
    const matchSearch = !search ||
      a.description.toLowerCase().includes(search.toLowerCase()) ||
      a.machine?.nom?.toLowerCase().includes(search.toLowerCase()) ||
      `ALT${String(a.id).padStart(3, '0')}`.includes(search.toUpperCase());
    const matchStatus = statusFilter === 'ALL' || a.statut === statusFilter;
    const matchDept   = deptFilter === 'ALL' || a.machine?.departement?.nom === deptFilter;
    const matchFrom   = !dateFrom || date >= new Date(dateFrom + 'T00:00:00');
    const matchTo     = !dateTo   || date <= new Date(dateTo + 'T23:59:59');
    return matchSearch && matchStatus && matchDept && matchFrom && matchTo;
  });

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar activePage="Alerts" />
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Alerts</h1>
            <p className="text-xs text-gray-500">{filtered.length} alert{filtered.length !== 1 ? 's' : ''} found</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search alerts..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
              />
            </div>
            <button
              onClick={() => setShowFilters(v => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors ${showFilters ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Filter className="w-4 h-4" />
              Filters
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>
            <button
              onClick={load}
              className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white border-b border-gray-200 px-6 py-4 space-y-4">
            {/* Status filters */}
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Status</p>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => setStatus(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      statusFilter === s
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {STATUS_LABEL[s] ?? s}
                  </button>
                ))}
              </div>
            </div>
            {/* Department + Date */}
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Department</p>
                <div className="flex flex-wrap gap-2">
                  {departments.map(d => (
                    <button
                      key={d}
                      onClick={() => setDept(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        deptFilter === d
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 items-end">
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">From</p>
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">To</p>
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {(dateFrom || dateTo || statusFilter !== 'ALL' || deptFilter !== 'ALL') && (
                  <button
                    onClick={() => { setDateFrom(''); setDateTo(''); setStatus('ALL'); setDept('ALL'); }}
                    className="px-3 py-2 text-sm text-red-500 hover:text-red-700 border border-red-200 rounded-lg"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-hidden flex gap-0">
          {/* Table */}
          <div className={`flex-1 overflow-y-auto p-6 ${selected ? 'max-w-[60%]' : ''}`}>
            {loading ? (
              <div className="flex justify-center items-center h-48">
                <Loader2 className="w-7 h-7 text-blue-500 animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-gray-400">
                <p className="text-sm">No alerts match your filters.</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">ID</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Machine</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Department</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Description</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Created</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Creator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filtered.map(alert => (
                      <tr
                        key={alert.id}
                        onClick={() => setSelected(alert.id === selected?.id ? null : alert)}
                        className={`cursor-pointer transition-colors hover:bg-blue-50/50 ${selected?.id === alert.id ? 'bg-blue-50' : ''}`}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-gray-500 font-medium">
                          ALT{String(alert.id).padStart(3, '0')}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">{alert.machine?.nom ?? '—'}</td>
                        <td className="px-4 py-3 text-gray-600">{alert.machine?.departement?.nom ?? '—'}</td>
                        <td className="px-4 py-3 text-gray-700 max-w-xs">
                          <p className="truncate">{alert.description}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${STATUS_STYLE[alert.statut] ?? 'bg-gray-100 text-gray-700'}`}>
                            {STATUS_LABEL[alert.statut] ?? alert.statut}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDate(alert.horodatageCreation)}</td>
                        <td className="px-4 py-3 text-gray-600">{alert.createur?.nom ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detail Panel */}
          {selected && (
            <div className="w-[40%] border-l border-gray-200 bg-white overflow-y-auto p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">
                  ALT{String(selected.id).padStart(3, '0')}
                </h2>
                <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
              </div>

              <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${STATUS_STYLE[selected.statut]}`}>
                {STATUS_LABEL[selected.statut]}
              </span>

              <Section title="Machine">
                <Row label="Name" value={selected.machine?.nom} />
                <Row label="Department" value={selected.machine?.departement?.nom} />
              </Section>

              <Section title="Description">
                <p className="text-sm text-gray-700 leading-relaxed">{selected.description}</p>
              </Section>

              <Section title="Timeline">
                <Row label="Created"    value={formatDateTime(selected.horodatageCreation)} />
                {selected.heureAcceptation        && <Row label="Accepted"    value={formatDateTime(selected.heureAcceptation)} />}
                {selected.heureDebutIntervention  && <Row label="Started"     value={formatDateTime(selected.heureDebutIntervention)} />}
                {selected.heureDemandeValidation  && <Row label="Req. valid." value={formatDateTime(selected.heureDemandeValidation)} />}
                {selected.heureAcceptationQualite && <Row label="Quality acc."value={formatDateTime(selected.heureAcceptationQualite)} />}
                {selected.heureFermeture          && <Row label="Closed"      value={formatDateTime(selected.heureFermeture)} />}
              </Section>

              <Section title="Team">
                <Row label="Creator"  value={selected.createur  ? `${selected.createur.nom} (${selected.createur.role})`  : undefined} />
                <Row label="Tech"     value={selected.accepteur  ? `${selected.accepteur.nom} (${selected.accepteur.role})`  : undefined} />
                <Row label="Validator"value={selected.validateur ? `${selected.validateur.nom} (${selected.validateur.role})` : undefined} />
              </Section>

              {selected.intervention && (
                <Section title="Intervention">
                  <Row label="Cause"    value={selected.intervention.causeRacine} />
                  <Row label="Solution" value={selected.intervention.solution} />
                  {selected.intervention.piecesUtilisees && (
                    <Row label="Parts" value={selected.intervention.piecesUtilisees} />
                  )}
                  {selected.intervention.dureeMinutes != null && (
                    <Row label="Duration" value={`${selected.intervention.dureeMinutes} min`} />
                  )}
                </Section>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">{title}</p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4">
      <span className="text-xs text-gray-500 shrink-0">{label}</span>
      <span className="text-xs text-gray-800 text-right">{value}</span>
    </div>
  );
}

// All backend calls go through /api/proxy/[...path] so the HttpOnly sa_token
// cookie is forwarded server-side. Never read the token in client code.

// ─── Auth ─────────────────────────────────────────────────────────────────────
export async function login(matricule: string, password: string): Promise<{ role: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricule, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as Record<string, unknown>;
    throw new Error((err.message as string) ?? 'Login failed');
  }
  return res.json();
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' });
}

/** Returns the current user's role from the server-decoded JWT. */
export async function getMyRole(): Promise<string | null> {
  const res = await fetch('/api/auth/me');
  if (!res.ok) return null;
  const data = await res.json() as { role?: string | null };
  return data.role ?? null;
}

// ─── 401 helper ───────────────────────────────────────────────────────────────
async function handleUnauthorized(): Promise<never> {
  await fetch('/api/auth/logout', { method: 'POST' });
  if (typeof window !== 'undefined') window.location.href = '/login';
  throw new Error('UNAUTHORIZED');
}

// ─── Alerts ───────────────────────────────────────────────────────────────────
export interface Alert {
  id: number;
  description: string;
  statut: string;
  horodatageCreation: string;
  heureAcceptation?: string | null;
  heureDebutIntervention?: string | null;
  heureDemandeValidation?: string | null;
  heureAcceptationQualite?: string | null;
  heureFermeture?: string | null;
  machine?: { nom: string; departement?: { nom: string } };
  createur?: { nom: string; role: string };
  accepteur?: { nom: string; role: string } | null;
  validateur?: { nom: string; role: string } | null;
  intervention?: {
    causeRacine: string;
    solution: string;
    piecesUtilisees?: string | null;
    dureeMinutes?: number | null;
  } | null;
}

export async function fetchAlerts(): Promise<Alert[]> {
  const res = await fetch('/api/proxy/alerts');
  if (res.status === 401) return handleUnauthorized();
  if (!res.ok) throw new Error('Failed to load alerts');
  return res.json();
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export interface DashboardData {
  kpi: {
    mttr: number;
    mtbf: number;
    downtime: number;
    interventions: number;
    mttrTrend: number;
    mtbfTrend: number;
    downtimeTrend: number;
    interventionsTrend: number;
  };
  mttrMtbf: { date: string; mttr: number; mtbf: number }[];
  downtimeByDept: { department: string; downtime: number; interventions: number }[];
  incidentsByShift: { shift: string; value: number; color: string }[];
  shiftNames: string[];
  interventionsByDeptShift: Record<string, any>[];
}

// ─── Settings ────────────────────────────────────────────────────────────────
export async function fetchDepartements(): Promise<string[]> {
  const res = await fetch('/api/proxy/settings/departements');
  if (!res.ok) return ['All'];
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) return ['All'];
  const data: { nom: string }[] = await res.json();
  return ['All', ...data.map((d) => d.nom)];
}

export async function fetchShifts(): Promise<string[]> {
  const res = await fetch('/api/proxy/settings/shifts');
  if (!res.ok) return ['All'];
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) return ['All'];
  const data: { nom: string }[] = await res.json();
  return ['All', ...data.map((s) => s.nom)];
}

// ─── Reports ──────────────────────────────────────────────────────────────────
export interface MachinePerf {
  machineId: number;
  nom: string;
  departement: string;
  interventions: number;
  downtimeMinutes: number;
  mttr: number;
  mtbf: number;
}

export interface TechPerf {
  technicienId: number;
  nom: string;
  prenom: string;
  departement: string;
  shift: string;
  interventions: number;
  avgDureeMinutes: number;
  totalDureeMinutes: number;
}

export async function fetchMachineReports(departement?: string): Promise<MachinePerf[]> {
  const qs = departement && departement !== 'All' ? `?departement=${encodeURIComponent(departement)}` : '';
  const res = await fetch(`/api/proxy/reports/machines${qs}`);
  if (res.status === 401) return handleUnauthorized();
  if (!res.ok) throw new Error('Failed to load reports');
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) throw new Error('Invalid response from server');
  return res.json();
}

export async function fetchTechReports(departement?: string, shift?: string): Promise<TechPerf[]> {
  const params = new URLSearchParams();
  if (departement && departement !== 'All') params.set('departement', departement);
  if (shift && shift !== 'All') params.set('shift', shift);
  const qs = params.toString() ? `?${params}` : '';
  const res = await fetch(`/api/proxy/reports/technicians${qs}`);
  if (res.status === 401) return handleUnauthorized();
  if (res.status === 403) throw new Error('Accès refusé');
  if (!res.ok) throw new Error('Failed to load technician reports');
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) throw new Error('Invalid response from server');
  return res.json();
}

export async function fetchDashboard(params: {
  dateRange: string;
  department: string;
  shift: string;
}): Promise<DashboardData> {
  const qs = new URLSearchParams({
    dateRange: params.dateRange,
    department: params.department,
    shift: params.shift,
  });
  const res = await fetch(`/api/proxy/alerts/dashboard?${qs}`);
  if (res.status === 401) return handleUnauthorized();
  if (!res.ok) throw new Error('Failed to load dashboard data');
  return res.json();
}

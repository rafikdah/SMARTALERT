const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

// ─── Token helpers ────────────────────────────────────────────────────────────
export const getToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem('sa_token') : null;

export const getRole = () =>
  typeof window !== 'undefined' ? localStorage.getItem('sa_role') : null;

export const setToken = (token: string) => {
  localStorage.setItem('sa_token', token);
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const role: string = payload.role ?? '';
    localStorage.setItem('sa_role', role);
    document.cookie = `sa_role=${role}; path=/; SameSite=Lax`;
  } catch {}
};

export const clearToken = () => {
  localStorage.removeItem('sa_token');
  localStorage.removeItem('sa_role');
  document.cookie = 'sa_role=; path=/; max-age=0';
};

// ─── Auth ─────────────────────────────────────────────────────────────────────
export async function login(matricule: string, password: string): Promise<string> {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricule, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message ?? 'Login failed');
  }
  const data = await res.json();
  const token: string = data.access_token ?? data.accessToken;
  setToken(token);
  return token;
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
  const token = getToken();
  const res = await fetch(`${API}/alerts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) { clearToken(); throw new Error('UNAUTHORIZED'); }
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
  const token = getToken();
  const res = await fetch(`${API}/settings/departements`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return ['All'];
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) return ['All'];
  const data: { nom: string }[] = await res.json();
  return ['All', ...data.map((d) => d.nom)];
}

export async function fetchShifts(): Promise<string[]> {
  const token = getToken();
  const res = await fetch(`${API}/settings/shifts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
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
  const token = getToken();
  const qs = departement && departement !== 'All' ? `?departement=${encodeURIComponent(departement)}` : '';
  const res = await fetch(`${API}/reports/machines${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) { clearToken(); throw new Error('UNAUTHORIZED'); }
  if (!res.ok) throw new Error('Failed to load reports');
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) throw new Error('Invalid response from server');
  return res.json();
}

export async function fetchTechReports(departement?: string, shift?: string): Promise<TechPerf[]> {
  const token = getToken();
  const params = new URLSearchParams();
  if (departement && departement !== 'All') params.set('departement', departement);
  if (shift && shift !== 'All') params.set('shift', shift);
  const qs = params.toString() ? `?${params}` : '';
  const res = await fetch(`${API}/reports/technicians${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) { clearToken(); throw new Error('UNAUTHORIZED'); }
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
  const token = getToken();
  const qs = new URLSearchParams({
    dateRange: params.dateRange,
    department: params.department,
    shift: params.shift,
  });
  const res = await fetch(`${API}/alerts/dashboard?${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    clearToken();
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) throw new Error('Failed to load dashboard data');
  return res.json();
}

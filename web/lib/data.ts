// ─── Filter Options ───────────────────────────────────────────────────────────

export const DEPARTMENTS = ['All', 'Production', 'Maintenance', 'Quality', 'Assembly', 'Logistics'];
export const SHIFTS = ['All', 'Morning', 'Afternoon', 'Night'];
export const DATE_RANGES = ['Today', 'Last 7 days', 'Last 30 days', 'Last 90 days', 'This year'];

// ─── Types ────────────────────────────────────────────────────────────────────

export interface KpiData {
  mttr: number;        // Mean Time To Repair (minutes)
  mtbf: number;        // Mean Time Between Failures (hours)
  downtime: number;    // Total downtime (hours)
  interventions: number;
  mttrTrend: number;   // % change vs previous period
  mtbfTrend: number;
  downtimeTrend: number;
  interventionsTrend: number;
}

export interface MttrMtbfPoint {
  date: string;
  mttr: number;
  mtbf: number;
}

export interface DowntimePoint {
  department: string;
  downtime: number;
  interventions: number;
}

export interface ShiftIncidentPoint {
  shift: string;
  value: number;
  color: string;
}

export interface InterventionPoint {
  department: string;
  Morning: number;
  Afternoon: number;
  Night: number;
}

export interface Filters {
  department: string;
  shift: string;
  dateRange: string;
}

// ─── Static / Mock Data ───────────────────────────────────────────────────────

export const kpiData: KpiData = {
  mttr: 47,
  mtbf: 128,
  downtime: 38.5,
  interventions: 142,
  mttrTrend: -8.2,
  mtbfTrend: 12.4,
  downtimeTrend: -5.1,
  interventionsTrend: 3.7,
};

export const mttrMtbfData: MttrMtbfPoint[] = [
  { date: 'Apr 1',  mttr: 62, mtbf: 110 },
  { date: 'Apr 3',  mttr: 55, mtbf: 118 },
  { date: 'Apr 5',  mttr: 58, mtbf: 115 },
  { date: 'Apr 7',  mttr: 50, mtbf: 122 },
  { date: 'Apr 9',  mttr: 53, mtbf: 119 },
  { date: 'Apr 11', mttr: 45, mtbf: 130 },
  { date: 'Apr 13', mttr: 47, mtbf: 128 },
];

export const downtimeData: DowntimePoint[] = [
  { department: 'Production', downtime: 14.5, interventions: 52 },
  { department: 'Assembly',   downtime: 9.2,  interventions: 34 },
  { department: 'Logistics',  downtime: 6.8,  interventions: 28 },
  { department: 'Quality',    downtime: 4.1,  interventions: 18 },
  { department: 'Maintenance',downtime: 3.9,  interventions: 10 },
];

export const shiftData: ShiftIncidentPoint[] = [
  { shift: 'Morning',   value: 58, color: '#6366f1' },
  { shift: 'Afternoon', value: 47, color: '#8b5cf6' },
  { shift: 'Night',     value: 37, color: '#ec4899' },
];

export const interventionsData: InterventionPoint[] = [
  { department: 'Production', Morning: 22, Afternoon: 18, Night: 12 },
  { department: 'Assembly',   Morning: 14, Afternoon: 12, Night: 8  },
  { department: 'Logistics',  Morning: 11, Afternoon: 9,  Night: 8  },
  { department: 'Quality',    Morning: 7,  Afternoon: 6,  Night: 5  },
  { department: 'Maintenance',Morning: 4,  Afternoon: 4,  Night: 2  },
];

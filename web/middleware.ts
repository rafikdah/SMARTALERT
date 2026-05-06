import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Roles allowed to access the web dashboard
const MANAGER_ROLES = [
  'PLANT_MANAGER',
  'MAINTENANCE_MANAGER',
  'QUALITY_MANAGER',
  'PRODUCTION_MANAGER',
  'TEAM_LEADER',
];

// Roles allowed to access technician statistics
const TECH_REPORT_ROLES = ['PLANT_MANAGER', 'MAINTENANCE_MANAGER'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always allow the login page
  if (pathname.startsWith('/login')) return NextResponse.next();

  const token = request.cookies.get('sa_token')?.value;
  const role = request.cookies.get('sa_role')?.value;

  // Not authenticated or role not in allowed manager roles → redirect to login
  if (!token || !role || !MANAGER_ROLES.includes(role)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Technician reports restricted to PLANT_MANAGER and MAINTENANCE_MANAGER
  if (
    pathname.startsWith('/reports/technicians') &&
    !TECH_REPORT_ROLES.includes(role)
  ) {
    return NextResponse.redirect(new URL('/reports', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Exclude static assets, images, favicon, and all /api/ routes
  matcher: ['/((?!_next/static|_next/image|favicon\.ico|api/).*)'],
};

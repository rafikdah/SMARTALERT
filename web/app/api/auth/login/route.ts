import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function POST(req: NextRequest) {
  let body: { matricule?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid request body' }, { status: 400 });
  }

  const { matricule, password } = body;
  if (!matricule || !password) {
    return NextResponse.json({ message: 'matricule and password are required' }, { status: 400 });
  }

  let backendRes: Response;
  try {
    backendRes = await fetch(`${BACKEND_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matricule, password }),
    });
  } catch {
    return NextResponse.json({ message: 'Could not reach authentication server' }, { status: 502 });
  }

  if (!backendRes.ok) {
    const err = await backendRes.json().catch(() => ({})) as Record<string, unknown>;
    return NextResponse.json(
      { message: (err.message as string) ?? 'Login failed' },
      { status: backendRes.status },
    );
  }

  const data = await backendRes.json() as { access_token?: string; accessToken?: string; user?: { role?: string } };
  const token: string | undefined = data.access_token ?? data.accessToken;
  const role: string = data.user?.role ?? '';

  if (!token) {
    return NextResponse.json({ message: 'Invalid response from auth server' }, { status: 502 });
  }

  const isProd = process.env.NODE_ENV === 'production';
  const response = NextResponse.json({ ok: true, role });

  response.cookies.set('sa_token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  });

  response.cookies.set('sa_role', role, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  });

  return response;
}

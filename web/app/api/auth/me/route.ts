import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get('sa_token')?.value;

  if (!token) {
    return NextResponse.json({ role: null }, { status: 401 });
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('malformed jwt');
    // Pad base64url to standard base64
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(Buffer.from(base64, 'base64').toString('utf8')) as Record<string, unknown>;
    return NextResponse.json({ role: payload.role ?? null });
  } catch {
    return NextResponse.json({ role: null }, { status: 401 });
  }
}

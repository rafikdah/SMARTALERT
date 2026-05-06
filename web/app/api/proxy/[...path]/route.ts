import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const BACKEND_URL =
  process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function handler(
  req: NextRequest,
  { params }: { params: { path: string[] } },
) {
  const cookieStore = cookies();
  const token = cookieStore.get('sa_token')?.value;

  if (!token) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const path = params.path.join('/');
  const search = req.nextUrl.search;
  const url = `${BACKEND_URL}/${path}${search}`;

  const forwardHeaders: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  const contentType = req.headers.get('content-type');
  if (contentType) forwardHeaders['Content-Type'] = contentType;

  const init: RequestInit = {
    method: req.method,
    headers: forwardHeaders,
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    init.body = await req.text();
  }

  let backendRes: Response;
  try {
    backendRes = await fetch(url, init);
  } catch {
    return NextResponse.json({ message: 'Backend unreachable' }, { status: 502 });
  }

  const body = await backendRes.text();
  return new NextResponse(body, {
    status: backendRes.status,
    headers: {
      'Content-Type': backendRes.headers.get('content-type') ?? 'application/json',
    },
  });
}

export { handler as GET, handler as POST, handler as PUT, handler as DELETE, handler as PATCH };

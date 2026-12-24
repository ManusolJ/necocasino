import type { Env } from './env';

const LARGEST_REPORT = 10_000;

const LIMITS = { name: 100, path: 200, message: 1_000, stack: 5_000 };

export async function logError(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return refuse(405);
  }

  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return refuse(403);
  }

  if (!(Number(request.headers.get('Content-Length') ?? Infinity) <= LARGEST_REPORT)) {
    return refuse(413);
  }

  const { success } = await env.ERROR_LIMIT.limit({
    key: request.headers.get('CF-Connecting-IP') ?? '',
  });

  if (!success) {
    return refuse(429);
  }

  const report = readReport(await request.text());

  if (!report) {
    return refuse(400);
  }

  console.error(report);

  return new Response(null, { status: 204 });
}

function refuse(status: number): Response {
  return new Response(null, { status });
}

function readReport(text: string): Record<string, string> | null {
  try {
    const body = JSON.parse(text);

    if (typeof body?.message !== 'string') {
      return null;
    }

    return Object.fromEntries(
      Object.entries(LIMITS).map(([field, limit]) => [
        field,
        String(body[field] ?? '').slice(0, limit),
      ]),
    );
  } catch {
    return null;
  }
}

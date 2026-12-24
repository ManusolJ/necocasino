import type { Env } from './env';

import worker from './index';

const SITE = 'https://casino.example';

const REPORT = { name: 'TypeError', path: '/wallet', message: 'boom', stack: 'at a.js:1' };

describe('worker', () => {
  const limit = vi.fn();
  const log = vi.spyOn(console, 'error');
  const env: Env = {
    ASSETS: { fetch: async () => new Response('the page') },
    ERROR_LIMIT: { limit },
  };

  beforeEach(() => {
    log.mockReset();
    limit.mockReset().mockResolvedValue({ success: true });
  });

  function report(body: unknown, headers: Record<string, string> = {}): Promise<Response> {
    const text = JSON.stringify(body);
    const sent = { Origin: SITE, 'Content-Length': String(text.length), ...headers };

    return worker.fetch(
      {
        method: 'POST',
        url: `${SITE}/errors`,
        text: async () => text,
        headers: { get: (name: string) => sent[name as keyof typeof sent] ?? null },
      } as unknown as Request,
      env,
    );
  }

  it('should answer a file that is gone with an error nobody keeps', async () => {
    const answer = await worker.fetch(new Request(`${SITE}/chunk-gone.js`), env);

    expect(answer.status).toBe(404);
    expect(answer.headers.get('Cache-Control')).toBe('no-store');
  });

  it('should answer any other address with the page', async () => {
    const answer = await worker.fetch(new Request(`${SITE}/games/dice`), env);

    expect(await answer.text()).toBe('the page');
  });

  it('should log only what it knows of a report, and never too much', async () => {
    const answer = await report({ ...REPORT, message: 'a'.repeat(2_000), user: 'someone' });

    expect(answer.status).toBe(204);
    expect(log).toHaveBeenCalledExactlyOnceWith({ ...REPORT, message: 'a'.repeat(1_000) });
  });

  it.each([
    [403, REPORT, { Origin: 'https://example.com' }],
    [413, REPORT, { 'Content-Length': '10001' }],
    [413, REPORT, { 'Content-Length': 'many' }],
    [400, null, {}],
    [400, { message: 1 }, {}],
  ])('should answer %i and log nothing to %o with %o', async (status, body, headers) => {
    expect((await report(body, headers)).status).toBe(status);
    expect(log).not.toHaveBeenCalled();
  });

  it('should not log more than the limit lets through', async () => {
    limit.mockResolvedValue({ success: false });

    expect((await report(REPORT)).status).toBe(429);
    expect(log).not.toHaveBeenCalled();
  });

  it('should only take reports that are sent', async () => {
    expect((await worker.fetch(new Request(`${SITE}/errors`), env)).status).toBe(405);
  });
});

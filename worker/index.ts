import type { Env } from './env';

import { logError } from './log-error';

const ERRORS_PATH = '/errors';

const FILE_PATH = /\.[a-z0-9]+$/i;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === ERRORS_PATH) {
      return logError(request, env);
    }

    if (FILE_PATH.test(pathname)) {
      return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }

    return env.ASSETS.fetch(request);
  },
};

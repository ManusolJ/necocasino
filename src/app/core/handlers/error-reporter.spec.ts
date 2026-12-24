import { TestBed } from '@angular/core/testing';

import { environment } from '@env/environment';

import { ErrorReporter } from './error-reporter';

describe('ErrorReporter', () => {
  const log = vi.fn();
  const sendBeacon = vi.fn();
  let reporter: ErrorReporter;

  beforeEach(() => {
    log.mockReset();
    sendBeacon.mockReset();
    environment.errorsUrl = '/errors';
    vi.stubGlobal('navigator', { sendBeacon });
    vi.spyOn(console, 'error').mockImplementation(log);
    reporter = TestBed.inject(ErrorReporter);
  });

  afterEach(() => {
    environment.errorsUrl = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should report an error once and still show it in the console', () => {
    reporter.handleError(new Error('boom'));
    reporter.handleError(new Error('boom'));

    expect(log).toHaveBeenCalledTimes(2);
    expect(sendBeacon).toHaveBeenCalledOnce();
    const [url, body] = sendBeacon.mock.calls[0];
    expect(url).toBe('/errors');
    expect(JSON.parse(body)).toMatchObject({ name: 'Error', path: '/', message: 'boom' });
  });

  it('should stop after a few, in case everything fails at once', () => {
    for (let count = 0; count < 9; count++) {
      reporter.handleError(new Error(`boom ${count}`));
    }

    expect(sendBeacon).toHaveBeenCalledTimes(5);
  });

  it('should report nothing in development', () => {
    environment.errorsUrl = '';

    reporter.handleError(new Error('boom'));

    expect(sendBeacon).not.toHaveBeenCalled();
  });
});

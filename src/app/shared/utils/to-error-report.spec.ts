import { HttpErrorResponse } from '@angular/common/http';

import { toErrorReport } from './to-error-report';

describe('toErrorReport', () => {
  it('should tell what failed and where', () => {
    const report = toErrorReport(new TypeError('boom'), '/wallet');

    expect(report).toMatchObject({ name: 'TypeError', path: '/wallet', message: 'boom' });
    expect(report.stack).toContain('boom');
  });

  it('should leave out what the player searched for', () => {
    const url = 'https://api.example/api/games?q=secreto&sort=liked';
    const { message } = toErrorReport(new HttpErrorResponse({ url, status: 500 }), '/library');

    expect(message).toContain('https://api.example/api/games: 500');
    expect(message).not.toContain('secreto');
  });

  it.each([
    ['boom', 'boom'],
    [null, 'null'],
    [undefined, 'undefined'],
  ])('should survive %o thrown on its own', (thrown, message) => {
    expect(toErrorReport(thrown, '/')).toEqual({ name: 'Unknown', path: '/', stack: '', message });
  });

  it('should cut what is too long', () => {
    expect(toErrorReport(new Error('a'.repeat(2_000)), '/').message).toHaveLength(1_000);
  });
});

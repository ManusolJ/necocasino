import { inject, Service, DOCUMENT, ErrorHandler } from '@angular/core';

import { environment } from '@env/environment';

import { toErrorReport } from '@utils/to-error-report';

const MOST_REPORTS = 5;

@Service()
export class ErrorReporter extends ErrorHandler {
  private readonly document = inject(DOCUMENT);

  private readonly reported = new Set<string>();

  override handleError(error: unknown): void {
    super.handleError(error);

    if (!environment.errorsUrl) {
      return;
    }

    const report = toErrorReport(error, this.document.location.pathname);

    if (this.reported.has(report.message) || this.reported.size >= MOST_REPORTS) {
      return;
    }

    this.reported.add(report.message);
    navigator.sendBeacon(environment.errorsUrl, JSON.stringify(report));
  }
}

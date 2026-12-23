import type { Observable } from 'rxjs';

import { shareReplay } from 'rxjs';
import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '@env/environment';

import type { CsrfToken } from '@models/csrf-token';

@Service()
export class CsrfStore {
  private readonly http = inject(HttpClient);

  private token: Observable<CsrfToken> | null = null;

  read(): Observable<CsrfToken> {
    this.token ??= this.http
      .get<CsrfToken>(`${environment.apiUrl}/api/csrf`)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));

    return this.token;
  }

  forget(): void {
    this.token = null;
  }
}

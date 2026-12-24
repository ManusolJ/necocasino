import type { Observable } from 'rxjs';

import { Router } from '@angular/router';
import { tap, share, finalize } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, signal, Service } from '@angular/core';

import { environment } from '@env/environment';

import { CsrfStore } from '@core/services/csrf-store';

import type { Me } from '@models/me';

export const ME_URL = `${environment.apiUrl}/api/me`;

@Service()
export class SessionStore {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly csrfStore = inject(CsrfStore);

  private loading: Observable<Me> | null = null;

  private readonly current = signal<Me | null>(null);

  readonly me = this.current.asReadonly();

  load(): Observable<Me> {
    this.loading ??= this.http.get<Me>(ME_URL).pipe(
      tap((me) => this.current.set(me)),
      finalize(() => (this.loading = null)),
      share(),
    );

    return this.loading;
  }

  logOut(): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/logout`, null).pipe(tap(() => this.end()));
  }

  end(): void {
    this.current.set(null);
    this.csrfStore.forget();
    void this.router.navigateByUrl('/auth');
  }
}

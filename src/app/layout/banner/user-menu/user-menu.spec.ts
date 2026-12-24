import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ME_URL, SessionStore } from '@core/services/session-store';

import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  it.each([true, false])('should lead to the panel only for an admin (%s)', (admin) => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const fixture = TestBed.createComponent(UserMenu);
    TestBed.inject(SessionStore).load().subscribe();
    TestBed.inject(HttpTestingController).expectOne(ME_URL).flush({ user: {}, guild: {}, admin });
    fixture.detectChanges();

    for (const path of ['/admin', '/admin/players']) {
      expect(fixture.nativeElement.querySelector(`a[href="${path}"]`) !== null).toBe(admin);
    }
  });
});

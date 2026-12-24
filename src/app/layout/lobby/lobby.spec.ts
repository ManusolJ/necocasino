import { Component } from '@angular/core';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { Lobby } from './lobby';

@Component({ template: '<input />' })
class Page {}

describe('Lobby', () => {
  let page: HTMLElement;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: '',
            component: Lobby,
            children: [
              { path: 'home', component: Page },
              { path: 'library', component: Page },
            ],
          },
        ]),
      ],
    });

    harness = await RouterTestingHarness.create('/home');
    page = harness.routeNativeElement as HTMLElement;
    document.body.append(harness.fixture.nativeElement);
  });

  afterEach(() => harness.fixture.nativeElement.remove());

  async function go(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  it('should leave the focus alone on the first page', () => {
    expect(document.activeElement).toBe(document.body);
  });

  it('should move the focus to the content of each new page', async () => {
    page.querySelector<HTMLElement>('nav a')?.focus();

    await go('/library');

    expect(TestBed.inject(Location).path()).toBe('/library');
    expect(document.activeElement).toBe(page.querySelector('main'));
  });

  it('should not take the focus from a filter that only changes the address', async () => {
    const filter = page.querySelector('input');
    filter?.focus();

    await go('/home?q=da');

    expect(document.activeElement).toBe(filter);
  });
});

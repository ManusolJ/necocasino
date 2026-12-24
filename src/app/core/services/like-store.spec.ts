import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@env/environment';

import { LikeStore } from './like-store';

const likeUrl = (kind: string) => `${environment.apiUrl}/api/games/${kind}/like`;

describe('LikeStore', () => {
  let store: LikeStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    store = TestBed.inject(LikeStore);
    http = TestBed.inject(HttpTestingController);
  });

  it('should keep each game apart', () => {
    store.setLiked('dice', true);
    store.setLiked('coin_toss', false);

    http.expectOne({ url: likeUrl('dice'), method: 'PUT' }).error(new ProgressEvent('error'));
    http
      .expectOne({ url: likeUrl('coin_toss'), method: 'DELETE' })
      .flush({ kind: 'coin_toss', liked: false, likeCount: 7 });

    expect(store.state('dice')).toMatchObject({ sending: false, failed: true, answer: null });
    expect(store.state('coin_toss')).toMatchObject({ failed: false, answer: { likeCount: 7 } });
  });

  it('should keep the name of a game inside its part of the address', () => {
    store.setLiked('../admin', true);

    http.expectOne(likeUrl('..%2Fadmin'));
  });
});

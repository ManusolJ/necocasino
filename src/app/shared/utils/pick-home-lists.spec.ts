import type { HomeAnswer } from '@models/home-answer';
import type { ListedGame } from '@models/listed-game';

import { HOME_PAGE_SECTIONS } from '@constants/home-sections';

import { pickHomeLists } from './pick-home-lists';

function answers(...games: (string[] | 'failed' | null)[]): HomeAnswer[] {
  return games.map((kinds, index) => ({
    section: HOME_PAGE_SECTIONS[index],
    games: Array.isArray(kinds) ? kinds.map((kind) => ({ kind }) as ListedGame) : kinds,
  }));
}

function shown(...games: (string[] | 'failed' | null)[]): string[] {
  return pickHomeLists(answers(...games)).map(({ section }) => section.id);
}

describe('pickHomeLists', () => {
  it('should not repeat a small catalogue', () => {
    expect(shown([], ['a', 'b', 'c'], ['c', 'b', 'a'], ['a', 'b', 'c'], [])).toEqual(['newest']);
  });

  it('should bring a list back when it has a game of its own', () => {
    expect(shown(['a', 'b'], ['b', 'c'], ['d', 'a'], ['a'], ['e'])).toEqual([
      'favorites',
      'newest',
      'popular',
      'featured-multi',
    ]);
  });

  it('should not open with a row of one favourite', () => {
    expect(shown(['z'], ['a', 'b'], ['b', 'a'], [], [])).toEqual(['newest', 'favorites']);
    expect(shown(['a'], ['a', 'b'], ['b', 'a'], [], [])).toEqual(['newest']);
  });

  it('should wait for the lists above, so nothing is put in over a list already there', () => {
    expect(shown(null, ['a'], ['b'], [], [])).toEqual([]);
    expect(shown([], ['a'], null, ['b'], [])).toEqual(['newest']);
  });

  it('should go on past a list that failed', () => {
    expect(shown('failed', ['a'], 'failed', ['b'], [])).toEqual(['newest', 'featured-single']);
  });
});

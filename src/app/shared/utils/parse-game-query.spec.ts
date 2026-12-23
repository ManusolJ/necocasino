import { parseGameQuery } from './parse-game-query';
import { gameQueryParams } from './game-query-params';

function clean(params: Record<string, string | string[]>): Record<string, string> {
  return gameQueryParams(parseGameQuery(params));
}

describe('parseGameQuery', () => {
  it('should keep every filter the library knows', () => {
    const params = {
      q: 'poker',
      mode: 'multi',
      players: '5+',
      favorites: '1',
      featured: '1',
      sort: 'liked',
    };

    expect(clean(params)).toEqual(params);
  });

  it.each([
    [{ q: '   ' }],
    [{ mode: 'both' }],
    [{ sort: 'oldest' }],
    [{ favorites: 'true' }],
    [{ players: '2' }],
    [{ sort: ['name', 'liked'] }],
  ])('should ignore %o, which the API would refuse or means nothing', (params) => {
    expect(clean(params)).toEqual({});
  });

  it('should forget the number of players outside multiplayer', () => {
    expect(clean({ mode: 'single', players: '2' })).toEqual({ mode: 'single' });
  });
});

import type { HomeList } from '@models/home-list';
import type { HomeAnswer } from '@models/home-answer';

export function pickHomeLists(answers: readonly HomeAnswer[]): HomeList[] {
  const lists: HomeList[] = [];
  const seen = new Set<string>();

  for (const { section, games } of loneFavoriteSecond(answers)) {
    if (games === null) {
      break;
    }

    if (games === 'failed' || games.every(({ kind }) => seen.has(kind))) {
      continue;
    }

    games.forEach(({ kind }) => seen.add(kind));
    lists.push({ section, games });
  }

  return lists;
}

function loneFavoriteSecond(answers: readonly HomeAnswer[]): readonly HomeAnswer[] {
  const [first, second, ...others] = answers;

  return first?.section.query.favorites && first.games?.length === 1 && second
    ? [second, first, ...others]
    : answers;
}

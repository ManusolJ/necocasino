import type { ListedGame } from '@models/listed-game';
import type { HomeSection } from '@models/home-section';

export interface HomeAnswer {
  section: HomeSection;
  games: ListedGame[] | 'failed' | null;
}

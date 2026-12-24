import type { ListedGame } from '@models/listed-game';
import type { HomeSection } from '@models/home-section';

export interface HomeList {
  section: HomeSection;
  games: ListedGame[];
}

import type { GameDraft } from '@models/game-draft';

export const NEW_GAME: GameDraft = {
  name: '',
  shortDescription: '',
  description: '',
  type: 'chance',
  risk: 'medium',
  players: { min: 1, max: 1 },
  minEntryChips: 100,
  maxEntryChips: 50_000,
  featured: false,
  hidden: true,
};

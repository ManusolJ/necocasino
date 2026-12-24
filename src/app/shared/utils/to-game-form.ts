import type { GameForm } from '@models/game-form';
import type { GameDraft } from '@models/game-draft';

import { formatChips } from '@utils/format-chips';

export function toGameForm(game: GameDraft): GameForm {
  return {
    name: game.name,
    shortDescription: game.shortDescription,
    description: game.description,
    type: game.type,
    risk: game.risk,
    minPlayers: String(game.players.min),
    maxPlayers: String(game.players.max),
    minEntryChips: formatChips(game.minEntryChips),
    maxEntryChips: formatChips(game.maxEntryChips),
    featured: game.featured,
    hidden: game.hidden,
  };
}

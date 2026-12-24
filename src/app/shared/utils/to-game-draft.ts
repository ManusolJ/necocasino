import type { GameForm } from '@models/game-form';
import type { GameDraft } from '@models/game-draft';

import { parseWholeNumber } from '@utils/parse-whole-number';

export function toGameDraft(form: GameForm): GameDraft {
  return {
    name: form.name.trim(),
    shortDescription: form.shortDescription.trim(),
    description: form.description.trim(),
    type: form.type,
    risk: form.risk,
    players: {
      min: parseWholeNumber(form.minPlayers) ?? 0,
      max: parseWholeNumber(form.maxPlayers) ?? 0,
    },
    minEntryChips: parseWholeNumber(form.minEntryChips) ?? 0,
    maxEntryChips: parseWholeNumber(form.maxEntryChips) ?? 0,
    featured: form.featured,
    hidden: form.hidden,
  };
}

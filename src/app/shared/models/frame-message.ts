import type { Round } from '@models/round';
import type { Palette } from '@models/palette';
import type { GameDetail } from '@models/game-detail';
import type { ThemeValue } from '@models/theme-value';

export type FrameMessage =
  | {
      type: 'init';
      game: GameDetail;
      round: Round | null;
      chips: number;
      volume: number;
      theme: ThemeValue;
      palette: Palette;
      reducedMotion: boolean;
    }
  | { type: 'round'; requestId: string; round: Round; chips: number }
  | { type: 'error'; requestId: string; code: string; round?: Round }
  | { type: 'chips'; chips: number }
  | { type: 'volume'; volume: number }
  | { type: 'theme'; theme: ThemeValue; palette: Palette };

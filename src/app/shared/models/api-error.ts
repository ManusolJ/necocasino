import type { Round } from '@models/round';

export interface ApiError {
  error: { code: string };
  round?: Round;
}

import type { PipeTransform } from '@angular/core';

import { Pipe } from '@angular/core';

import { formatDelta } from '@utils/format-chips';

@Pipe({ name: 'delta' })
export class DeltaPipe implements PipeTransform {
  transform(amount: number): string {
    return formatDelta(amount);
  }
}

import type { PipeTransform } from '@angular/core';

import { Pipe } from '@angular/core';

import { formatChips } from '@utils/format-chips';

@Pipe({ name: 'chips' })
export class ChipsPipe implements PipeTransform {
  transform(amount: number): string {
    return formatChips(amount);
  }
}

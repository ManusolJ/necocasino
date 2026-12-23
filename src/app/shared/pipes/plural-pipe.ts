import type { PipeTransform } from '@angular/core';

import { Pipe } from '@angular/core';

@Pipe({ name: 'plural' })
export class PluralPipe implements PipeTransform {
  transform(amount: number, one: string, many: string): string {
    return Math.abs(amount) === 1 ? one : many;
  }
}

import { input, computed, Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-row-placeholders',
  host: { class: 'block divide-y divide-line', 'aria-hidden': 'true' },
  templateUrl: './row-placeholders.html',
})
export class RowPlaceholders {
  readonly count = input(10);

  protected readonly rows = computed(() => Array.from({ length: this.count() }, (_, row) => row));
}

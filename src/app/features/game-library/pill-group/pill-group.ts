import { input, output, Component } from '@angular/core';

import type { Option } from '@models/option';

@Component({
  imports: [],
  selector: 'app-pill-group',
  templateUrl: './pill-group.html',
  host: { class: 'flex min-w-0' },
})
export class PillGroup<T extends string | undefined> {
  readonly label = input.required<string>();

  readonly options = input.required<readonly Option<T>[]>();

  readonly value = input.required<T | undefined>();

  readonly picked = output<T>();
}

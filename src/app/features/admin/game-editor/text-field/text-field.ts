import type { FieldTree } from '@angular/forms/signals';

import { FormField } from '@angular/forms/signals';
import { input, computed, Component } from '@angular/core';

@Component({
  imports: [FormField],
  selector: 'app-text-field',
  templateUrl: './text-field.html',
  host: { class: 'flex min-w-0 flex-1 flex-col gap-1' },
})
export class TextField {
  readonly label = input.required<string>();

  readonly field = input.required<FieldTree<string>>();

  readonly numeric = input(false);

  readonly multiline = input(false);

  protected readonly problem = computed(() => {
    const field = this.field()();

    return field.touched() ? field.errors()[0]?.message : undefined;
  });

  protected readonly fieldId = computed(() => this.field()().name());

  protected readonly problemId = computed(() => `${this.fieldId()}-problem`);
}

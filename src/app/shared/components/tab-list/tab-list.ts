import type { ElementRef } from '@angular/core';

import { input, output, Component, viewChildren } from '@angular/core';

import type { Option } from '@models/option';

@Component({
  imports: [],
  selector: 'app-tab-list',
  host: { class: 'block' },
  templateUrl: './tab-list.html',
})
export class TabList<T extends string> {
  readonly label = input.required<string>();

  readonly panel = input.required<string>();

  readonly options = input.required<readonly Option<T>[]>();

  readonly value = input.required<T>();

  readonly picked = output<T>();

  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  protected move(event: Event, step: number): void {
    const index = this.options().findIndex(({ value }) => value === this.value());

    this.pick(event, index + step);
  }

  protected pick(event: Event, index: number): void {
    const options = this.options();
    const next = (index + options.length) % options.length;

    event.preventDefault();
    this.picked.emit(options[next].value);
    this.tabs()[next].nativeElement.focus();
  }
}

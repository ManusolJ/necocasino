import { input, output, Component, booleanAttribute } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-switch',
  host: { class: 'flex' },
  templateUrl: './switch.html',
})
export class Switch {
  readonly checked = input.required<boolean>();

  readonly pending = input(false, { transform: booleanAttribute });

  readonly toggled = output<boolean>();

  protected toggle(): void {
    if (!this.pending()) {
      this.toggled.emit(!this.checked());
    }
  }
}

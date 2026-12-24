import { NgIcon } from '@ng-icons/core';
import { input, output, Component, booleanAttribute } from '@angular/core';

@Component({
  imports: [NgIcon],
  selector: 'app-state-message',
  templateUrl: './state-message.html',
  host: { class: 'flex flex-col items-center gap-3 px-6 py-12 text-center' },
})
export class StateMessage {
  readonly icon = input<string>();

  readonly heading = input<string>();

  readonly action = input<string>();

  readonly pending = input(false, { transform: booleanAttribute });

  readonly acted = output();
}

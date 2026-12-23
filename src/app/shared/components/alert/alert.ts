import { NgIcon } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { input, Component } from '@angular/core';

import type { AlertTone } from '@models/alert-tone';

@Component({
  imports: [NgIcon],
  selector: 'app-alert',
  host: { class: 'contents' },
  templateUrl: './alert.html',
})
export class Alert {
  readonly tone = input<AlertTone>('error');

  protected readonly icons = { info: lucideInfo };
}

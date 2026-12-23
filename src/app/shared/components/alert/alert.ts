import { NgIcon } from '@ng-icons/core';
import { Component } from '@angular/core';
import { lucideInfo } from '@ng-icons/lucide';

@Component({
  imports: [NgIcon],
  selector: 'app-alert',
  host: { class: 'contents' },
  templateUrl: './alert.html',
})
export class Alert {
  protected readonly icons = { info: lucideInfo };
}

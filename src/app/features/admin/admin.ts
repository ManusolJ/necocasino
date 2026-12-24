import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { inject, computed, Component } from '@angular/core';
import { lucidePlus, lucideInbox, lucidePencil, lucideCloudOff } from '@ng-icons/lucide';

import { AdminCatalog } from '@core/services/admin-catalog';

import { apiErrorCode } from '@utils/api-error-code';

import { StateMessage } from '@shared/components/state-message/state-message';

@Component({
  imports: [NgIcon, RouterLink, StateMessage],
  selector: 'app-admin',
  templateUrl: './admin.html',
  host: { class: 'flex flex-col gap-6 lg:gap-8' },
})
export class Admin {
  protected readonly icons = {
    plus: lucidePlus,
    inbox: lucideInbox,
    pencil: lucidePencil,
    cloudOff: lucideCloudOff,
  };

  protected readonly games = inject(AdminCatalog).list();

  protected readonly refused = computed(() => apiErrorCode(this.games.error()) === 'not_admin');
}

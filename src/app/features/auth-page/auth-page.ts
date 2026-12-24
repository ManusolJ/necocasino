import { input, inject, signal, computed, Component } from '@angular/core';

import { environment } from '@env/environment';

import { ThemeStore } from '@core/services/theme-store';

import { Logo } from '@shared/components/logo/logo';
import { Alert } from '@shared/components/alert/alert';
import { ButtonLink } from '@shared/directives/button-link';

const ERROR_MESSAGES: ReadonlyMap<string, string> = new Map([
  ['not_member', 'Tu cuenta de Discord no está en el servidor. Únete y vuelve a intentarlo.'],
  ['blocked', 'Un administrador ha bloqueado tu cuenta en el casino.'],
  ['state_mismatch', 'El inicio de sesión se interrumpió o caducó. Vuelve a intentarlo.'],
  ['discord_unavailable', 'Discord no responde ahora mismo. Inténtalo de nuevo en unos minutos.'],
  ['rate_limited', 'Demasiados intentos seguidos. Espera un minuto y vuelve a intentarlo.'],
]);

@Component({
  imports: [Logo, Alert, ButtonLink],
  selector: 'app-auth',
  templateUrl: './auth-page.html',
  host: { class: 'flex flex-1 flex-col', '(window:pageshow)': 'opening.set(false)' },
})
export class Auth {
  private readonly themeStore = inject(ThemeStore);

  readonly error = input<string>();

  protected readonly opening = signal(false);

  protected readonly loginUrl = `${environment.apiUrl}/oauth2/authorization/discord`;

  protected readonly coverArt = computed(() => `/cover-art-${this.themeStore.theme()}.svg`);

  protected readonly errorMessage = computed(() => ERROR_MESSAGES.get(this.error() ?? ''));

  protected showOpening(event: MouseEvent): void {
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey;

    this.opening.set(!opensElsewhere);
  }
}

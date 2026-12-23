import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { lucideHeart, lucideGauge, lucideUsers } from '@ng-icons/lucide';
import { input, inject, signal, computed, Component, linkedSignal } from '@angular/core';

import { environment } from '@env/environment';

import { LikeStore } from '@core/services/like-store';

import type { GameRisk } from '@models/game-risk';
import type { ListedGame } from '@models/listed-game';

import { ChipsPipe } from '@shared/pipes/chips-pipe';

const RISK_LABELS: Record<GameRisk, string> = {
  low: 'Riesgo bajo',
  high: 'Riesgo alto',
  medium: 'Riesgo medio',
  variable: 'Riesgo variable',
};

@Component({
  imports: [NgIcon, ChipsPipe, RouterLink],
  selector: 'app-game-card',
  templateUrl: './game-card.html',
  host: { class: 'flex' },
})
export class GameCard {
  private readonly likeStore = inject(LikeStore);

  readonly game = input.required<ListedGame>();

  protected readonly icons = { heart: lucideHeart, gauge: lucideGauge, users: lucideUsers };

  private readonly failedArt = signal<string | null>(null);

  protected readonly art = computed(() => `${environment.gamesUrl}/${this.game().kind}/art.svg`);

  protected readonly showArt = computed(() => this.failedArt() !== this.art());

  protected readonly risk = computed(() => RISK_LABELS[this.game().risk]);

  protected readonly players = computed(() => {
    const { min, max } = this.game().players;

    if (min === max) {
      return `${min} ${min === 1 ? 'jugador' : 'jugadores'}`;
    }

    return `${min}–${max} jugadores`;
  });

  private readonly likeState = computed(() => this.likeStore.state(this.game().kind));

  private readonly pressed = linkedSignal({ source: this.game, computation: () => false });

  protected readonly like = computed(() => {
    const { answer, answeredAt } = this.likeState();

    return answer && answeredAt >= this.game().requestedAt ? answer : this.game();
  });

  protected readonly sending = computed(() => this.likeState().sending);

  protected readonly likeFailed = computed(() => this.pressed() && this.likeState().failed);

  protected toggleLike(): void {
    this.pressed.set(true);
    this.likeStore.setLiked(this.game().kind, !this.like().liked);
  }

  protected hideArt(): void {
    this.failedArt.set(this.art());
  }
}

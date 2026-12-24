import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { lucideHeart, lucideGauge, lucideUsers } from '@ng-icons/lucide';
import { input, inject, computed, Component, linkedSignal } from '@angular/core';

import { LikeStore } from '@core/services/like-store';

import type { ListedGame } from '@models/listed-game';

import { RISK_LABELS } from '@constants/risk-labels';

import { describePlayers } from '@utils/describe-players';

import { ChipsPipe } from '@shared/pipes/chips-pipe';
import { GameArt } from '@shared/components/game-art/game-art';

@Component({
  imports: [NgIcon, GameArt, ChipsPipe, RouterLink],
  selector: 'app-game-card',
  templateUrl: './game-card.html',
  host: { class: 'flex' },
})
export class GameCard {
  private readonly likeStore = inject(LikeStore);

  readonly game = input.required<ListedGame>();

  protected readonly icons = { heart: lucideHeart, gauge: lucideGauge, users: lucideUsers };

  protected readonly risk = computed(() => RISK_LABELS[this.game().risk]);

  protected readonly players = computed(() => describePlayers(this.game().players));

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
}

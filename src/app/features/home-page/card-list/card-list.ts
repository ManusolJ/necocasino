import { NgIcon } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { lucideMoveRight } from '@ng-icons/lucide';
import { input, computed, Component } from '@angular/core';

import type { HomeList } from '@models/home-list';

import { gameQueryParams } from '@utils/game-query-params';

import { GameCard } from '@shared/components/game-card/game-card';

@Component({
  imports: [NgIcon, GameCard, RouterLink],
  selector: 'app-card-list',
  templateUrl: './card-list.html',
})
export class CardList {
  readonly list = input.required<HomeList>();

  protected readonly icons = { arrowRight: lucideMoveRight };

  protected readonly section = computed(() => this.list().section);

  protected readonly headingId = computed(() => `home-${this.section().id}`);

  protected readonly libraryParams = computed(() =>
    gameQueryParams({ ...this.section().query, limit: undefined }),
  );
}

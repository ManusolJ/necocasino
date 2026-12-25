import { input, output, computed, Component } from '@angular/core';

import type { NecoRemark } from '@models/neco-remark';

import { NECO_ANIMATIONS } from '@constants/neco-animations';

@Component({
  imports: [],
  selector: 'app-neco',
  styleUrl: './neco.css',
  templateUrl: './neco.html',
  host: { class: 'flex flex-col items-center gap-2 md:flex-row md:gap-4' },
})
export class Neco {
  readonly remark = input.required<NecoRemark>();

  readonly poked = output();

  readonly performed = output();

  protected readonly animation = computed(() => NECO_ANIMATIONS[this.remark().pose]);
}

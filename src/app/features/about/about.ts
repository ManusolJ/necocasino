import { NgIcon } from '@ng-icons/core';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { lucideMoveRight } from '@ng-icons/lucide';

@Component({
  imports: [NgIcon, RouterLink],
  selector: 'app-about',
  templateUrl: './about.html',
  host: { class: 'flex flex-col gap-6 lg:gap-8' },
})
export class About {
  protected readonly icons = { arrowRight: lucideMoveRight };
}

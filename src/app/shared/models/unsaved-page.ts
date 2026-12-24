import type { Signal } from '@angular/core';

export interface UnsavedPage {
  readonly unsaved: Signal<boolean>;
}

import type { UrlTree } from '@angular/router';

export function pathOf(url: string | UrlTree): string {
  return url.toString().split(/[?#]/)[0];
}

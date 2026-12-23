import type { HttpRequest } from '@angular/common/http';

import { environment } from '@env/environment';

export function isApiRequest(request: HttpRequest<unknown>): boolean {
  return request.url.startsWith(`${environment.apiUrl}/`);
}

export const API_ERROR_MESSAGES: ReadonlyMap<string, string> = new Map([
  ['excluded', 'Estás excluido de las actividades del bot, así que no puedes cambiar fichas.'],
  ['invalid_amount', 'Esa cantidad no es válida.'],
  ['insufficient_chips', 'No tienes tantas fichas.'],
  ['insufficient_points', 'No tienes tantos puntos.'],
  ['cash_out_limit_reached', 'Te pasas del límite de puntos de hoy.'],
  ['rate_limited', 'Vas demasiado rápido. Espera un momento y vuelve a intentarlo.'],
]);

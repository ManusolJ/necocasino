export const API_ERROR_MESSAGES: ReadonlyMap<string, string> = new Map([
  ['excluded', 'Estás excluido de las actividades del bot, así que no puedes cambiar fichas.'],
  ['invalid_amount', 'Esa cantidad no es válida.'],
  ['insufficient_chips', 'No tienes tantas fichas.'],
  ['insufficient_points', 'No tienes tantos puntos.'],
  ['cash_out_limit_reached', 'Te pasas del límite de puntos de hoy.'],
  ['entry_out_of_range', 'Esa entrada no está permitida en este juego.'],
  [
    'round_already_open',
    'Ya tienes una partida abierta en este juego. Recarga la página para seguirla.',
  ],
  ['round_out_of_sync', 'La partida ha avanzado en otra pestaña.'],
  ['round_settled', 'Esa partida ya ha terminado.'],
  ['action_not_allowed', 'Ahora no puedes hacer eso.'],
  ['not_admin', 'Ya no tienes permiso para administrar el casino.'],
  ['game_not_found', 'Este juego ya no está disponible.'],
  ['rate_limited', 'Vas demasiado rápido. Espera un momento y vuelve a intentarlo.'],
]);

export const ADMIN_ERROR_MESSAGES: ReadonlyMap<string, string> = new Map([
  ['invalid_amount', 'Esas fichas no caben en su saldo.'],
  ['insufficient_chips', 'No tiene tantas fichas.'],
  ['insufficient_points', 'No tiene tantos puntos.'],
  ['no_bot_account', 'El bot todavía no lo conoce, así que no tiene dónde guardar sus puntos.'],
  ['player_is_admin', 'Es administrador, así que no se puede bloquear.'],
  ['player_not_found', 'Este jugador no existe.'],
  ['not_admin', 'Ya no tienes permiso para administrar el casino.'],
]);

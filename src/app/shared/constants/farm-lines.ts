import type { FarmItem } from '@models/farm-item';
import type { NecoRemark } from '@models/neco-remark';

export const WAITING_FOR_VISIT: readonly string[] = [
  'Llegas tarde, jornalero. Ficha y agarra la azada.',
  'Nyaha~ mi mano de obra barata favorita. Ficha, que esto no se riega solo.',
  '¿Has desayunado? Yo tampoco. Ficha y ponte a cultivar mi Pepsi.',
];

export const WAITING_FOR_HARVEST: readonly string[] = [
  'Eso de ahí ya está. Lo recogería yo, pero tengo las patas limpias.',
  'Burunyaa~ ¿no hueles eso? Es tu trabajo sin hacer.',
  'Hay cosas listas para recoger. Te lo digo desde aquí, por no molestar.',
];

export const WAITING_FOR_CROPS: readonly string[] = [
  'Está creciendo. Mirarlo fijamente no ayuda, ya lo he probado.',
  'Ahora toca esperar. Es la parte del trabajo que mejor se me da.',
  'La tierra necesita silencio, plebeyo. Y yo también.',
];

export const WAITING_FOR_SEEDS: readonly string[] = [
  'Parcelas vacías. Como tu agenda.',
  'Yo pongo la tierra y tú pones el lomo. Es un trato justo, lo he escrito yo.',
  '¿Ves toda esa tierra sin nada? Yo veo tu falta de ambición.',
];

export const WAITING_FOR_BUILDING: readonly string[] = [
  '¿La parcela nueva? Voy, voy. En cuanto termine esta llamada.',
  'La obra va según lo previsto: no he empezado.',
  'Estoy hablando con el arquitecto. Soy yo. Me caigo genial.',
];

export const FRIDAYS: readonly string[] = [
  'Es viernes. Hoy el Monster se paga doble. No hagas preguntas, trae latas.',
  '¡VIERNES! El pacto sagrado sigue en pie: Monster al doble. Burunyaa~',
];

export const NIGHTS: readonly string[] = [
  'Zzz... cinco minutos más... o cinco horas...',
  'Zzz... no, ese pilk es mío... zzz...',
  'Zzz... vete a dormir... que la leche no se va a escapar...',
];

export const PLANTED: Partial<Record<FarmItem, readonly string[]>> = {
  milk: [
    'Leche de la tierra. No preguntes por la vaca. Vuelve en {time}.',
    'Plantas un cartón y sale otro cartón. La ciencia ha muerto. Vuelve en {time}.',
  ],
  pepsi: [
    'Semillas de Pepsi. Me las vendió un señor con gabardina. Estará en {time}.',
    'Tarda {time}. Si la agitas antes, la limpias tú.',
  ],
  brick: [
    'Un ladrillo. Por fin una planta con más conversación que tú. Vuelve en {time}.',
    'Riégalo bien, que lo quiero duro. Le faltan {time}.',
  ],
  cheese: [
    'Queso de huerta. Podría hacerlo en la cocina, pero está lejos. Vuelve en {time}.',
    'Le faltan {time}. No le soples a los agujeros, que se cierran.',
  ],
  monster: [
    'Monster plantado. Si oyes gritos bajo tierra, es que agarra bien. Vuelve en {time}.',
    'Le faltan {time}. Son más horas de las que has dormido tú.',
  ],
};

export const HARVESTED: Partial<Record<FarmItem, readonly string[]>> = {
  milk: ['Recién ordeñada del suelo. Ahora échale Pepsi.', 'Leche. Está tibia. No sé por qué.'],
  pepsi: [
    'Ha salido fría y todo. No sé cómo lo hace la tierra ni quiero saberlo.',
    'Pepsi de la huerta. Ahora búscale una leche que la quiera.',
  ],
  brick: [
    '¡Qué hermosura de ladrillo! Guárdalo, que nunca se sabe a quién habrá que tirárselo.',
    'Otro ladrillo. Ya casi tienes media personalidad.',
  ],
  cheese: [
    'Queso. Huele casi tan fuerte como tu habitación.',
    'Un poco para ti y un mucho para mí.',
  ],
  monster: [
    '¡MONSTER! Dámelo. No, véndemelo. No, dámelo.',
    'Mira cómo tiembla. Y eso que todavía no te la has bebido.',
  ],
};

export const HARVESTED_SEVERAL: readonly string[] = [
  'Menuda cosecha. Casi parece que sabes lo que haces.',
  'Nyaha~ todo a la nevera. Yo superviso.',
  'Buen trabajo, jornalero. He sudado solo de verte.',
];

export const HARVESTED_DOUBLE: readonly string[] = [
  '¿Han salido dos? Yo no he visto nada y tú tampoco.',
  'Burunyaa~ ¡doble! Será por lo que enterré ahí anoche.',
];

export const MIXED: Partial<Record<FarmItem, readonly NecoRemark[]>> = {
  pilk: [
    { line: 'PILK. El néctar de los dioses, o sea, mío.', pose: 'cheer', sound: 'burunyuu' },
    {
      line: 'Leche y Pepsi. La gente lo llama crimen. Yo lo llamo merienda.',
      pose: 'laugh',
      sound: 'burunyuu',
    },
  ],
  nachos: [
    {
      line: 'Nachos sin nachos: queso con Pepsi. Los nachos estaban muy ricos.',
      pose: 'shrug',
      sound: 'cheese',
    },
  ],
  shake: [
    {
      line: 'Calcio para los huesos y taquicardia para todo lo demás.',
      pose: 'shock',
      sound: 'voice',
    },
  ],
  lobotomy: [
    {
      line: 'La he probado y ahora veo el sonido. Diez de diez.',
      pose: 'hospital',
      sound: 'voice',
    },
    {
      line: 'El doctor dice que no me la beba. El doctor también soy yo.',
      pose: 'hospital',
      sound: 'voice',
    },
  ],
};

export const SOLD: readonly string[] = [
  'Toma, {chips}. Y no te las gastes en... bueno, sí, gástatelas en mi casino.',
  '{chips}. Yo lo revendo por el triple, pero eso es cosa mía.',
  'Trato hecho: {chips}. Volverán a mí tarde o temprano, nyaha~',
];

export const SOLD_BRICK = '¿{chips} por esto? Te estoy haciendo un favor.';

export const SOLD_MONSTER =
  '¿Monster sin ser viernes? Te doy {chips}, hereje. Los viernes pago el doble.';

export const SOLD_FRIDAY_MONSTER = 'Viernes, lata, caos. Toma {chips} y no duermas nunca más.';

export const BUILDING: readonly string[] = [
  'Podría construirla ahora mismo, pero no tengo ganas. Vuelve en {time}.',
  'Tardo cinco minutos en hacerla y {time} en levantarme.',
  'La obra empieza en cuanto acabe mi siesta. Calcula {time}.',
];

export const BUILT = 'Ya tienes tu parcela. No mires debajo.';

export const FIRST_DAY = 'Primer día. Toma {chips} y un ladrillo. El ladrillo es simbólico.';

export const LONGEST_STREAK =
  'Racha de {streak}. Esto ya no es un trabajo, es un síndrome. Toma {chips}.';

export const CLOCKED_IN: readonly string[] = [
  'Racha de {streak}. Toma {chips} y un ladrillo, por existir.',
  'Otra vez aquí. Me gusta tu falta de alternativas. {chips} y un ladrillo.',
];

export const POKES: readonly NecoRemark[] = [
  { line: '¿Qué?', pose: 'glare', sound: 'voice' },
  { line: 'Deja de tocarme y ponte a cultivar.', pose: 'impatient', sound: 'voice' },
  { line: 'Las manos quietas, jornalero.', pose: 'glare', sound: 'voice' },
  { line: 'Tengo un ladrillo y muy mala puntería.', pose: 'laugh', sound: 'voice' },
  { line: 'Estás jugando con fuerzas que no comprendes.', pose: 'shock', sound: 'voice' },
  { line: '¡ME ESTOY DESMORONANDO!', pose: 'break-apart', sound: 'falling-apart' },
  { line: 'Mira lo que has hecho. Ahora soy esto.', pose: 'cat', sound: 'voice' },
  { line: 'Te cambio tu silencio por esta langosta.', pose: 'crab', sound: 'voice' },
];

export const REFUSALS: ReadonlyMap<string, string> = new Map([
  [
    'farm_limit_reached',
    'No me queda tanto presupuesto hoy. Me lo he gastado en latas. Vuelve mañana.',
  ],
  [
    'farm_already_visited',
    'Ya has fichado hoy. No intentes cobrar dos veces, que esa es mi táctica.',
  ],
  ['not_enough_items', 'Te faltan cosas. Yo pongo el talento y tú los ingredientes.'],
  ['insufficient_chips', '¿Con qué fichas? Nyaha~ qué tierno.'],
  ['already_building', 'Una obra cada vez. Bastante cansada estoy ya de la primera.'],
  ['farm_full', 'No queda más tierra. El resto es de una vecina y me da miedo.'],
  ['crop_locked', 'Eso todavía te viene grande. Consigue más parcelas.'],
  ['crop_not_ready', 'Aún está verde. Y eso que no es una planta.'],
  ['plot_not_empty', 'Ahí ya hay algo plantado, lumbrera.'],
  ['rate_limited', '¡Más despacio, que me mareo!'],
]);

export const UNEXPLAINED_REFUSAL = 'Algo ha explotado y no he sido yo. Vuelve a intentarlo.';

export const LOST_ANSWER =
  'Se ha ido la conexión. Mira cómo ha quedado la granja antes de repetir nada.';

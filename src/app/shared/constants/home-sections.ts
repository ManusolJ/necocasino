import {
  lucideUser,
  lucideFlame,
  lucideHeart,
  lucideUsers,
  lucideSparkles,
} from '@ng-icons/lucide';

import type { HomeSection } from '@models/home-section';

const SECTION_LIMIT = 6;

export const HOME_PAGE_SECTIONS: readonly HomeSection[] = [
  {
    id: 'favorites',
    name: 'Tus favoritos',
    icon: lucideHeart,
    cta: 'Ver favoritos',
    query: {
      favorites: true,
      limit: SECTION_LIMIT,
    },
  },
  {
    id: 'newest',
    name: 'Novedades',
    icon: lucideSparkles,
    cta: 'Ver novedades',
    query: {
      sort: 'newest',
      limit: SECTION_LIMIT,
    },
  },
  {
    id: 'popular',
    name: 'Más populares',
    icon: lucideFlame,
    cta: 'Ver populares',
    query: {
      sort: 'liked',
      limit: SECTION_LIMIT,
    },
  },
  {
    id: 'featured-single',
    name: 'Destacados de un jugador',
    icon: lucideUser,
    query: {
      featured: true,
      mode: 'single',
      limit: SECTION_LIMIT,
    },
  },
  {
    id: 'featured-multi',
    name: 'Destacados multijugador',
    icon: lucideUsers,
    query: {
      featured: true,
      mode: 'multi',
      limit: SECTION_LIMIT,
    },
  },
];

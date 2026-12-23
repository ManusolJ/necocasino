import type { Routes } from '@angular/router';

export const LOBBY_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@layout/lobby/lobby').then((mod) => mod.Lobby),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
      },
      {
        path: 'home',
        title: 'Inicio - Necocasino',
        loadComponent: () => import('@features/home-page/home').then((mod) => mod.Home),
      },
      {
        path: 'library',
        title: 'Biblioteca - Necocasino',
        loadComponent: () => import('@features/game-library/library').then((mod) => mod.Library),
      },
      {
        path: 'games/:kind',
        title: 'Juego - Necocasino',
        loadComponent: () => import('@features/game/game').then((mod) => mod.Game),
      },
      {
        path: 'wallet',
        title: 'Cartera - Necocasino',
        loadComponent: () => import('@features/wallet/wallet').then((mod) => mod.Wallet),
      },
      {
        path: 'about',
        title: 'Acerca de - Necocasino',
        loadComponent: () => import('@features/about/about').then((mod) => mod.About),
      },
    ],
  },
];

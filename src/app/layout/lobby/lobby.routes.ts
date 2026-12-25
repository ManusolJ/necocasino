import type { Routes } from '@angular/router';

import { adminGuard } from '@core/guards/admin-guard';
import { unsavedGuard } from '@core/guards/unsaved-guard';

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
        path: 'farm',
        title: 'La granja - Necocasino',
        loadComponent: () => import('@features/farm/farm').then((mod) => mod.Farm),
      },
      {
        path: 'leaderboard',
        title: 'Ranking - Necocasino',
        loadComponent: () =>
          import('@features/leaderboard/leaderboard').then((mod) => mod.Leaderboard),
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
      {
        path: 'admin',
        title: 'Administrar juegos - Necocasino',
        canActivate: [adminGuard],
        loadComponent: () => import('@features/admin/admin').then((mod) => mod.Admin),
      },
      {
        path: 'admin/games/:kind',
        title: 'Editar juego - Necocasino',
        canActivate: [adminGuard],
        canDeactivate: [unsavedGuard],
        loadComponent: () =>
          import('@features/admin/game-editor/game-editor').then((mod) => mod.GameEditor),
      },
      {
        path: 'admin/players',
        title: 'Administrar jugadores - Necocasino',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('@features/admin/player-list/player-list').then((mod) => mod.PlayerList),
      },
      {
        path: 'admin/players/:id',
        title: 'Jugador - Necocasino',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('@features/admin/player-account/player-account').then((mod) => mod.PlayerAccount),
      },
    ],
  },
];

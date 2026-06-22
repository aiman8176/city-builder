import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { RegisterComponent } from './pages/register/register';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: 'game',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/game/game').then(m => m.GameComponent)
  },
  {
    path: 'leaderboard',
    loadComponent: () => import('./pages/leaderboard/leaderboard').then(m => m.LeaderboardComponent)
  },
  {
    path: 'city/:userId',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/city-view/city-view').then(m => m.CityViewComponent)
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/admin/admin').then(m => m.AdminComponent)
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];

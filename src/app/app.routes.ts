import { Routes } from '@angular/router'
import { adminGuard, authGuard, guestGuard } from './core/services/auth/auth.guards'
import { Shell } from './layout/shell/shell'

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar · Inventory Control',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Cadastrar usuário · Inventory Control',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
  },
  {
    path: '',
    component: Shell,
    // canActivateChild re-checks on every navigation inside the shell, catching a token that expired meanwhile
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard · Inventory Control',
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'products',
        title: 'Produtos · Inventory Control',
        loadComponent: () => import('./pages/products/products').then((m) => m.Products),
      },
      {
        path: 'categories',
        title: 'Categorias · Inventory Control',
        loadComponent: () => import('./pages/categories/categories').then((m) => m.Categories),
      },
      {
        path: 'movements',
        title: 'Movimentações · Inventory Control',
        loadComponent: () => import('./pages/movements/movements').then((m) => m.Movements),
      },
    ],
  },
  { path: '**', redirectTo: '' },
]

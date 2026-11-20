import { Routes } from '@angular/router'
import { Shell } from './layout/shell/shell'

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar · Inventory Control',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Shell,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard · Inventory Control',
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'produtos',
        title: 'Produtos · Inventory Control',
        loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.Placeholder),
        data: {
          heading: 'Produtos',
          description:
            'Aqui vai ficar a listagem de produtos, com cadastro, estoque atual e ativação.',
        },
      },
      {
        path: 'categorias',
        title: 'Categorias · Inventory Control',
        loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.Placeholder),
        data: {
          heading: 'Categorias',
          description: 'Aqui vai ficar o gerenciamento das categorias dos produtos.',
        },
      },
      {
        path: 'movimentacoes',
        title: 'Movimentações · Inventory Control',
        loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.Placeholder),
        data: {
          heading: 'Movimentações',
          description:
            'Aqui vai ficar o histórico de entradas e saídas, com o registro de novas movimentações.',
        },
      },
    ],
  },
  { path: '**', redirectTo: '' },
]

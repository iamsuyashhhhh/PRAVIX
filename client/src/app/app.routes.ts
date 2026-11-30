
import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';
import { adminGuard } from './core/guards/admin-guard';
import { employeeGuard } from './core/guards/employee-guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: 'accept-invitation',
    loadComponent: () =>
      import('./features/auth/accept-invitation/accept-invitation')
        .then(m => m.AcceptInvitation)
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/layout/layout').then(m => m.Layout),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/dashboard/dashboard').then(m => m.Dashboard)
      },
      {
        path: 'projects',
        loadComponent: () =>
          import('./features/admin/projects/projects').then(m => m.Projects)
      },
      {
        path: 'tasks',
        loadComponent: () =>
          import('./features/admin/tasks/tasks').then(m => m.Tasks)
      },
      {
        path: 'employees',
        loadComponent: () =>
          import('./features/admin/employees/employees').then(m => m.Employees)
      },
      {
        path: 'time-tracking',
        loadComponent: () =>
          import('./features/admin/time-tracking/time-tracking')
            .then(m => m.TimeTracking)
      },
      {
        path: 'project-costs',
        loadComponent: () =>
          import('./features/admin/project-costs/project-costs')
            .then(m => m.ProjectCosts)
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: 'employee',
    canActivate: [authGuard, employeeGuard],
    loadComponent: () =>
      import('./features/employee/layout/layout').then(m => m.Layout),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/employee/dashboard/dashboard').then(m => m.Dashboard)
      },
      {
        path: 'projects',
        loadComponent: () =>
          import('./features/employee/projects/projects').then(m => m.Projects)
      },
      {
        path: 'tasks',
        loadComponent: () =>
          import('./features/employee/tasks/tasks').then(m => m.Tasks)
      },
      {
        path: 'time-tracking',
        loadComponent: () =>
          import('./features/employee/time-tracking/time-tracking')
            .then(m => m.TimeTracking)
      },
      {
        path: 'performance',
        loadComponent: () =>
          import('./features/employee/performance/performance')
            .then(m => m.Performance)
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

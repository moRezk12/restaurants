import { Routes } from '@angular/router';
import { adminAuthGuard } from '../../core/guards/admin-auth.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/admin-login/admin-login.component').then((m) => m.AdminLoginComponent),
    title: 'تسجيل دخول الإدارة | أصالة للمأكولات والمشاوي',
  },
  {
    path: '',
    canActivate: [adminAuthGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'overview',
      },
      {
        path: 'overview',
        loadComponent: () =>
          import('./pages/admin-overview/admin-overview.component').then(
            (m) => m.AdminOverviewComponent,
          ),
        title: 'لوحة التحكم | نظرة عامة',
      },
      {
        path: 'menu',
        loadComponent: () =>
          import('./pages/admin-menu/admin-menu.component').then((m) => m.AdminMenuComponent),
        title: 'لوحة التحكم | إدارة المنيو والأصناف',
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./pages/admin-categories/admin-categories.component').then(
            (m) => m.AdminCategoriesComponent,
          ),
        title: 'لوحة التحكم | إدارة الأقسام',
      },
      {
        path: 'branches',
        loadComponent: () =>
          import('./pages/admin-branches/admin-branches.component').then(
            (m) => m.AdminBranchesComponent,
          ),
        title: 'لوحة التحكم | إدارة الفروع والواتساب',
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./pages/admin-orders/admin-orders.component').then(
            (m) => m.AdminOrdersComponent,
          ),
        title: 'لوحة التحكم | سجل الطلبات',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/admin-settings/admin-settings.component').then(
            (m) => m.AdminSettingsComponent,
          ),
        title: 'لوحة التحكم | الإعدادات والسوشيال ميديا',
      },
    ],
  },
];

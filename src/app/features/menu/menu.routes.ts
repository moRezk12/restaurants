import { Routes } from '@angular/router';

export const MENU_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/menu-page/menu-page.component').then((m) => m.MenuPageComponent),
    title: 'المنيو الكامل | أصالة للمأكولات والمشاوي',
  },
];

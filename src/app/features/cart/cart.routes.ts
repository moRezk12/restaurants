import { Routes } from '@angular/router';

export const CART_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/cart-page/cart-page.component').then((m) => m.CartPageComponent),
    title: 'سلة المشتريات وإرسال الطلب | أصالة للمأكولات والمشاوي',
  },
];

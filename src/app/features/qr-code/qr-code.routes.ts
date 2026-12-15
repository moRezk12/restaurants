import { Routes } from '@angular/router';

export const QR_CODE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/qr-page/qr-page.component').then((m) => m.QrPageComponent),
    title: 'رمز QR للمنيو والفروع | أصالة للمأكولات والمشاوي',
  },
];

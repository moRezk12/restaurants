import { Routes } from '@angular/router';

export const BRANCHES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/branches-page/branches-page.component').then(
        (m) => m.BranchesPageComponent,
      ),
    title: 'الفروع واللوكيشن | أصالة للمأكولات والمشاوي',
  },
];

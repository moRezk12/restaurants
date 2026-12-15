import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { AdminAuthService } from '../../services/admin-auth.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent {
  protected readonly store = inject(RestaurantStoreService);
  protected readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly sidebarOpen = signal(false);

  protected readonly navItems = [
    { path: '/admin/overview', label: 'نظرة عامة', icon: '📊' },
    { path: '/admin/menu', label: 'إدارة المنيو والأصناف', icon: '🍽️' },
    { path: '/admin/categories', label: 'إدارة الأقسام', icon: '📂' },
    { path: '/admin/branches', label: 'إدارة الفروع والواتساب', icon: '📍' },
    { path: '/admin/orders', label: 'سجل الطلبات', icon: '🧾' },
    { path: '/admin/settings', label: 'الإعدادات والسوشيال', icon: '⚙️' },
  ];

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  logout(): void {
    this.auth.logout();
    this.toast.info('تم تسجيل الخروج من لوحة التحكم.');
    this.router.navigate(['/admin/login']);
  }
}

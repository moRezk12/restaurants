import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { AdminAuthService } from '../../services/admin-auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-login.component.html',
  styleUrl: './admin-login.component.css',
})
export class AdminLoginComponent {
  protected readonly store = inject(RestaurantStoreService);
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly username = signal('admin');
  protected readonly password = signal('1234');
  protected readonly error = signal('');

  submit(): void {
    this.error.set('');
    if (this.auth.login(this.username(), this.password())) {
      this.toast.success('أهلاً بك في لوحة تحكم الأدمن!');
      this.router.navigate(['/admin/overview']);
    } else {
      this.error.set('اسم المستخدم أو كلمة المرور غير صحيحة.');
    }
  }

  quickEnter(): void {
    this.auth.quickDemoLogin();
    this.toast.success('تم الدخول السريع إلى لوحة التحكم.');
    this.router.navigate(['/admin/overview']);
  }
}

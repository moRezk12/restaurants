import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { ImageUploaderComponent } from '../../../../shared/components/image-uploader/image-uploader.component';
import { SocialLink } from '../../../../shared/models/social-link.model';
import { RestaurantSettings } from '../../models/restaurant-settings.model';
import { AdminAuthService } from '../../services/admin-auth.service';

@Component({
  selector: 'app-admin-settings',
  imports: [FormsModule, ImageUploaderComponent],
  templateUrl: './admin-settings.component.html',
  styleUrl: './admin-settings.component.css',
})
export class AdminSettingsComponent {
  private readonly store = inject(RestaurantStoreService);
  private readonly auth = inject(AdminAuthService);
  private readonly toast = inject(ToastService);

  protected readonly draft = signal<RestaurantSettings>(structuredClone(this.store.settings()));
  protected readonly adminUsername = signal(this.auth.getCredentials().username);
  protected readonly adminPassword = signal(this.auth.getCredentials().password);

  updateField<K extends keyof RestaurantSettings>(key: K, value: RestaurantSettings[K]): void {
    this.draft.update((curr) => ({ ...curr, [key]: value }));
  }

  updateSocial(id: string, patch: Partial<SocialLink>): void {
    this.draft.update((curr) => ({
      ...curr,
      socialLinks: curr.socialLinks.map((link) =>
        link.id === id ? { ...link, ...patch } : link,
      ),
    }));
  }

  saveSettings(): void {
    const ok = this.store.updateSettings(this.draft());
    if (ok) {
      this.toast.success('تم حفظ إعدادات المطعم وحسابات السوشيال ميديا بنجاح!');
    } else {
      this.toast.error('تعذر الحفظ بسبب مساحة التخزين، حاول استخدام صور أصغر حجماً.');
    }
  }

  saveCredentials(): void {
    if (!this.adminUsername().trim() || this.adminPassword().length < 4) {
      this.toast.error('يرجى إدخال اسم مستخدم وكلمة مرور لا تقل عن 4 أحرف.');
      return;
    }
    this.auth.updateCredentials({
      username: this.adminUsername().trim(),
      password: this.adminPassword(),
    });
    this.toast.success('تم تحديث بيانات دخول لوحة التحكم.');
  }
}

import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { WhatsappService } from '../../../../core/services/whatsapp.service';
import { Branch } from '../../../branches/models/branch.model';

@Component({
  selector: 'app-admin-branches',
  imports: [FormsModule],
  templateUrl: './admin-branches.component.html',
  styleUrl: './admin-branches.component.css',
})
export class AdminBranchesComponent {
  protected readonly store = inject(RestaurantStoreService);
  protected readonly whatsapp = inject(WhatsappService);
  private readonly toast = inject(ToastService);

  protected readonly editingId = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly city = signal('');
  protected readonly address = signal('');
  protected readonly landmark = signal('');
  protected readonly phonesText = signal('');
  protected readonly whatsappNumber = signal('');
  protected readonly mapsUrl = signal('');
  protected readonly workingHours = signal('يومياً 12:00 ظهراً - 2:00 صباحاً');
  protected readonly deliveryFee = signal(35);
  protected readonly estimatedDeliveryMinutes = signal(35);
  protected readonly hasDelivery = signal(true);
  protected readonly hasPickup = signal(true);
  protected readonly hasDineIn = signal(true);
  protected readonly isOpen = signal(true);
  protected readonly isPrimary = signal(false);

  resetForm(): void {
    this.editingId.set(null);
    this.name.set('');
    this.city.set('');
    this.address.set('');
    this.landmark.set('');
    this.phonesText.set('');
    this.whatsappNumber.set('');
    this.mapsUrl.set('');
    this.workingHours.set('يومياً 12:00 ظهراً - 2:00 صباحاً');
    this.deliveryFee.set(35);
    this.estimatedDeliveryMinutes.set(35);
    this.hasDelivery.set(true);
    this.hasPickup.set(true);
    this.hasDineIn.set(true);
    this.isOpen.set(true);
    this.isPrimary.set(false);
  }

  startEdit(branch: Branch): void {
    this.editingId.set(branch.id);
    this.name.set(branch.name);
    this.city.set(branch.city);
    this.address.set(branch.address);
    this.landmark.set(branch.landmark ?? '');
    this.phonesText.set(branch.phones.join(', '));
    this.whatsappNumber.set(branch.whatsappNumber);
    this.mapsUrl.set(branch.mapsUrl);
    this.workingHours.set(branch.workingHours);
    this.deliveryFee.set(branch.deliveryFee);
    this.estimatedDeliveryMinutes.set(branch.estimatedDeliveryMinutes);
    this.hasDelivery.set(branch.hasDelivery);
    this.hasPickup.set(branch.hasPickup);
    this.hasDineIn.set(branch.hasDineIn);
    this.isOpen.set(branch.isOpen);
    this.isPrimary.set(Boolean(branch.isPrimary));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save(): void {
    if (!this.name().trim() || !this.address().trim() || !this.whatsappNumber().trim()) {
      this.toast.error('يرجى إدخال اسم الفرع والعنوان ورقم الواتساب الخاص بالفرع.');
      return;
    }

    const phones = this.phonesText()
      .split(/[,\n،]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const payload: Omit<Branch, 'id'> = {
      name: this.name().trim(),
      city: this.city().trim() || 'القاهرة',
      address: this.address().trim(),
      landmark: this.landmark().trim() || undefined,
      phones: phones.length > 0 ? phones : [this.whatsappNumber().trim()],
      whatsappNumber: this.whatsapp.normalizePhone(this.whatsappNumber()),
      mapsUrl:
        this.mapsUrl().trim() ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(this.address().trim())}`,
      workingHours: this.workingHours().trim(),
      deliveryFee: Math.max(0, Number(this.deliveryFee()) || 0),
      estimatedDeliveryMinutes: Math.max(10, Number(this.estimatedDeliveryMinutes()) || 35),
      hasDelivery: this.hasDelivery(),
      hasPickup: this.hasPickup(),
      hasDineIn: this.hasDineIn(),
      isOpen: this.isOpen(),
      isPrimary: this.isPrimary(),
    };

    const currentId = this.editingId();
    if (currentId) {
      this.store.updateBranch(currentId, payload);
      this.toast.success('تم تحديث بيانات الفرع بنجاح.');
    } else {
      this.store.addBranch(payload);
      this.toast.success('تمت إضافة الفرع الجديد بنجاح.');
    }
    this.resetForm();
  }

  deleteBranch(branch: Branch): void {
    if (confirm(`هل تريد حذف "${branch.name}" نهائياً؟`)) {
      this.store.deleteBranch(branch.id);
      if (this.editingId() === branch.id) {
        this.resetForm();
      }
      this.toast.success('تم حذف الفرع.');
    }
  }
}

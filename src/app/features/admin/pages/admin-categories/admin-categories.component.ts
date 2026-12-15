import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { ImageUploaderComponent } from '../../../../shared/components/image-uploader/image-uploader.component';
import { Category } from '../../../menu/models/category.model';

@Component({
  selector: 'app-admin-categories',
  imports: [FormsModule, ImageUploaderComponent],
  templateUrl: './admin-categories.component.html',
  styleUrl: './admin-categories.component.css',
})
export class AdminCategoriesComponent {
  protected readonly store = inject(RestaurantStoreService);
  private readonly toast = inject(ToastService);

  protected readonly editingId = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly icon = signal('🍽️');
  protected readonly imageUrl = signal('images/hero-feast.jpg');
  protected readonly sortOrder = signal(1);
  protected readonly active = signal(true);

  protected readonly iconChoices = ['🔥', '🍔', '🍕', '🍝', '🥗', '🍯', '🍹', '🥩', '🍗', '🐟', '🥪', '☕'];

  startCreate(): void {
    this.editingId.set(null);
    this.name.set('');
    this.description.set('');
    this.icon.set('🍽️');
    this.imageUrl.set('images/hero-feast.jpg');
    this.sortOrder.set(this.store.categories().length + 1);
    this.active.set(true);
  }

  startEdit(cat: Category): void {
    this.editingId.set(cat.id);
    this.name.set(cat.name);
    this.description.set(cat.description);
    this.icon.set(cat.icon);
    this.imageUrl.set(cat.imageUrl ?? '');
    this.sortOrder.set(cat.sortOrder);
    this.active.set(cat.active);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save(): void {
    if (!this.name().trim()) {
      this.toast.error('يرجى إدخال اسم القسم.');
      return;
    }

    const payload = {
      name: this.name().trim(),
      slug: this.name().trim().toLowerCase().replace(/\s+/g, '-'),
      description: this.description().trim(),
      icon: this.icon() || '🍽️',
      imageUrl: this.imageUrl().trim() || 'images/hero-feast.jpg',
      sortOrder: Number(this.sortOrder()) || 1,
      active: this.active(),
    };

    const currentId = this.editingId();
    if (currentId) {
      this.store.updateCategory(currentId, payload);
      this.toast.success('تم تحديث القسم بنجاح.');
    } else {
      this.store.addCategory(payload);
      this.toast.success('تمت إضافة القسم الجديد بنجاح.');
    }
    this.startCreate();
  }

  toggleActive(cat: Category): void {
    this.store.updateCategory(cat.id, { active: !cat.active });
    this.toast.info(cat.active ? 'تم إخفاء القسم من المنيو.' : 'تم تفعيل القسم في المنيو.');
  }

  deleteCategory(cat: Category): void {
    const count = this.store.getItemCountInCategory(cat.id);
    const msg =
      count > 0
        ? `هذا القسم يحتوي على ${count} صنف. هل تريد حذفه بالتأكيد؟`
        : `هل تريد حذف قسم "${cat.name}"؟`;
    if (confirm(msg)) {
      this.store.deleteCategory(cat.id);
      if (this.editingId() === cat.id) {
        this.startCreate();
      }
      this.toast.success('تم حذف القسم.');
    }
  }
}

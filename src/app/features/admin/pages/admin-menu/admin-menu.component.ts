import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExcelExportService } from '../../../../core/services/excel-export.service';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { ImageUploaderComponent } from '../../../../shared/components/image-uploader/image-uploader.component';
import {
  MenuItem,
  MenuItemAddon,
  MenuItemVariant,
} from '../../../menu/models/menu-item.model';

@Component({
  selector: 'app-admin-menu',
  imports: [FormsModule, RouterLink, ImageUploaderComponent],
  templateUrl: './admin-menu.component.html',
  styleUrl: './admin-menu.component.css',
})
export class AdminMenuComponent {
  protected readonly store = inject(RestaurantStoreService);
  private readonly excel = inject(ExcelExportService);
  private readonly toast = inject(ToastService);

  protected readonly searchQuery = signal('');
  protected readonly filterCategoryId = signal('all');
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected readonly name = signal('');
  protected readonly categoryId = signal('');
  protected readonly description = signal('');
  protected readonly price = signal(150);
  protected readonly originalPrice = signal<number | null>(null);
  protected readonly imageUrl = signal('images/mixed-grill.jpg');
  protected readonly calories = signal<number | null>(null);
  protected readonly prepTimeMinutes = signal<number | null>(15);
  protected readonly available = signal(true);
  protected readonly featured = signal(false);
  protected readonly isSpicy = signal(false);
  protected readonly isVegetarian = signal(false);
  protected readonly isNew = signal(false);

  protected readonly variants = signal<MenuItemVariant[]>([]);
  protected readonly addons = signal<MenuItemAddon[]>([]);

  protected readonly newVariantName = signal('');
  protected readonly newVariantDelta = signal(0);
  protected readonly newAddonName = signal('');
  protected readonly newAddonPrice = signal(25);

  protected readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.filterCategoryId();
    return this.store.menuItems().filter((item) => {
      if (cat !== 'all' && item.categoryId !== cat) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  });

  openNewForm(): void {
    this.editingId.set(null);
    this.name.set('');
    this.categoryId.set(this.store.categories()[0]?.id ?? '');
    this.description.set('');
    this.price.set(150);
    this.originalPrice.set(null);
    this.imageUrl.set('images/mixed-grill.jpg');
    this.calories.set(null);
    this.prepTimeMinutes.set(15);
    this.available.set(true);
    this.featured.set(false);
    this.isSpicy.set(false);
    this.isVegetarian.set(false);
    this.isNew.set(true);
    this.variants.set([]);
    this.addons.set([]);
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openEditForm(item: MenuItem): void {
    this.editingId.set(item.id);
    this.name.set(item.name);
    this.categoryId.set(item.categoryId);
    this.description.set(item.description);
    this.price.set(item.price);
    this.originalPrice.set(item.originalPrice ?? null);
    this.imageUrl.set(item.imageUrl);
    this.calories.set(item.calories ?? null);
    this.prepTimeMinutes.set(item.prepTimeMinutes ?? null);
    this.available.set(item.available);
    this.featured.set(item.featured);
    this.isSpicy.set(Boolean(item.isSpicy));
    this.isVegetarian.set(Boolean(item.isVegetarian));
    this.isNew.set(Boolean(item.isNew));
    this.variants.set(structuredClone(item.variants));
    this.addons.set(structuredClone(item.addons));
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  addVariant(): void {
    if (!this.newVariantName().trim()) {
      return;
    }
    this.variants.update((list) => [
      ...list,
      {
        id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: this.newVariantName().trim(),
        priceDelta: Number(this.newVariantDelta()) || 0,
      },
    ]);
    this.newVariantName.set('');
    this.newVariantDelta.set(0);
  }

  removeVariant(id: string): void {
    this.variants.update((list) => list.filter((v) => v.id !== id));
  }

  addAddon(): void {
    if (!this.newAddonName().trim()) {
      return;
    }
    this.addons.update((list) => [
      ...list,
      {
        id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: this.newAddonName().trim(),
        price: Math.max(0, Number(this.newAddonPrice()) || 0),
      },
    ]);
    this.newAddonName.set('');
    this.newAddonPrice.set(25);
  }

  removeAddon(id: string): void {
    this.addons.update((list) => list.filter((a) => a.id !== id));
  }

  save(): void {
    if (!this.name().trim() || !this.categoryId()) {
      this.toast.error('يرجى إدخال اسم الصنف واختيار القسم.');
      return;
    }

    const basePrice = Math.max(0, Number(this.price()) || 0);
    const orig = this.originalPrice() ? Number(this.originalPrice()) : undefined;

    const payload: Omit<MenuItem, 'id' | 'createdAt'> = {
      name: this.name().trim(),
      categoryId: this.categoryId(),
      description: this.description().trim(),
      price: basePrice,
      originalPrice: orig && orig > basePrice ? orig : undefined,
      imageUrl: this.imageUrl().trim() || 'images/hero-feast.jpg',
      calories: this.calories() ? Number(this.calories()) : undefined,
      prepTimeMinutes: this.prepTimeMinutes() ? Number(this.prepTimeMinutes()) : undefined,
      available: this.available(),
      featured: this.featured(),
      isSpicy: this.isSpicy(),
      isVegetarian: this.isVegetarian(),
      isNew: this.isNew(),
      variants: this.variants(),
      addons: this.addons(),
    };

    const currentId = this.editingId();
    if (currentId) {
      this.store.updateMenuItem(currentId, payload);
      this.toast.success('تم تحديث الصنف بنجاح.');
    } else {
      this.store.addMenuItem(payload);
      this.toast.success('تمت إضافة الصنف الجديد إلى المنيو!');
    }
    this.closeForm();
  }

  deleteItem(item: MenuItem): void {
    if (confirm(`هل أنت متأكد من حذف الصنف "${item.name}"؟`)) {
      this.store.deleteMenuItem(item.id);
      this.toast.success('تم حذف الصنف من المنيو.');
    }
  }

  exportMenuExcel(): void {
    if (this.store.menuItems().length === 0) {
      this.toast.warning('لا توجد أصناف لتصديرها إلى Excel.');
      return;
    }
    this.excel.exportMenu(
      this.store.menuItems(),
      this.store.categories(),
      this.store.settings().currency,
    );
    this.toast.success('تم تصدير المنيو والأقسام إلى ملف Excel (.xlsx) بنجاح!');
  }
}

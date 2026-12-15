import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MenuItem, MenuItemAddon, MenuItemVariant } from '../../models/menu-item.model';

export interface ItemDetailConfirmEvent {
  item: MenuItem;
  quantity: number;
  variant?: MenuItemVariant;
  addons: MenuItemAddon[];
  notes: string;
}

@Component({
  selector: 'app-item-detail-modal',
  imports: [FormsModule],
  templateUrl: './item-detail-modal.component.html',
  styleUrl: './item-detail-modal.component.css',
})
export class ItemDetailModalComponent {
  readonly item = input<MenuItem | null>(null);
  readonly currency = input<string>('ج.م');

  readonly closeModal = output<void>();
  readonly confirmAdd = output<ItemDetailConfirmEvent>();

  protected readonly selectedVariantId = signal<string>('');
  protected readonly selectedAddonIds = signal<string[]>([]);
  protected readonly quantity = signal<number>(1);
  protected readonly notes = signal<string>('');

  constructor() {
    effect(() => {
      const current = this.item();
      if (current) {
        this.selectedVariantId.set(current.variants[0]?.id ?? '');
        this.selectedAddonIds.set([]);
        this.quantity.set(1);
        this.notes.set('');
      }
    });
  }

  protected readonly selectedVariant = computed<MenuItemVariant | undefined>(() => {
    const current = this.item();
    if (!current || current.variants.length === 0) {
      return undefined;
    }
    return current.variants.find((v) => v.id === this.selectedVariantId()) ?? current.variants[0];
  });

  protected readonly selectedAddons = computed<MenuItemAddon[]>(() => {
    const current = this.item();
    if (!current) {
      return [];
    }
    const ids = new Set(this.selectedAddonIds());
    return current.addons.filter((a) => ids.has(a.id));
  });

  protected readonly unitPrice = computed(() => {
    const current = this.item();
    if (!current) {
      return 0;
    }
    const variantDelta = this.selectedVariant()?.priceDelta ?? 0;
    const addonsSum = this.selectedAddons().reduce((sum, a) => sum + a.price, 0);
    return current.price + variantDelta + addonsSum;
  });

  protected readonly totalPrice = computed(() => this.unitPrice() * this.quantity());

  toggleAddon(addonId: string): void {
    this.selectedAddonIds.update((ids) =>
      ids.includes(addonId) ? ids.filter((id) => id !== addonId) : [...ids, addonId],
    );
  }

  isAddonSelected(addonId: string): boolean {
    return this.selectedAddonIds().includes(addonId);
  }

  changeQty(delta: number): void {
    this.quantity.update((q) => Math.max(1, q + delta));
  }

  submit(): void {
    const current = this.item();
    if (!current) {
      return;
    }
    this.confirmAdd.emit({
      item: current,
      quantity: this.quantity(),
      variant: this.selectedVariant(),
      addons: this.selectedAddons(),
      notes: this.notes().trim(),
    });
    this.closeModal.emit();
  }
}

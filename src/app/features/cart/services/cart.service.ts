import { computed, inject, Injectable, signal } from '@angular/core';
import { RestaurantStoreService } from '../../../core/services/restaurant-store.service';
import { StorageService } from '../../../core/services/storage.service';
import { ToastService } from '../../../core/services/toast.service';
import { MenuItem, MenuItemAddon, MenuItemVariant } from '../../menu/models/menu-item.model';
import { CartItem } from '../models/cart-item.model';

const CART_STORAGE_KEY = 'cart_items';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly storage = inject(StorageService);
  private readonly store = inject(RestaurantStoreService);
  private readonly toast = inject(ToastService);

  private readonly _items = signal<CartItem[]>([]);
  private readonly _drawerOpen = signal(false);

  readonly items = this._items.asReadonly();
  readonly drawerOpen = this._drawerOpen.asReadonly();

  readonly totalCount = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0),
  );

  readonly subtotal = computed(() =>
    this._items().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );

  readonly isEmpty = computed(() => this._items().length === 0);

  constructor() {
    this._items.set(this.storage.get<CartItem[]>(CART_STORAGE_KEY, []));
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === this.storage.prefix + CART_STORAGE_KEY) {
          this._items.set(this.storage.get<CartItem[]>(CART_STORAGE_KEY, []));
        }
      });
    }
  }

  openDrawer(): void {
    this._drawerOpen.set(true);
  }

  closeDrawer(): void {
    this._drawerOpen.set(false);
  }

  toggleDrawer(): void {
    this._drawerOpen.update((v) => !v);
  }

  addItem(
    menuItem: MenuItem,
    options?: {
      quantity?: number;
      variant?: MenuItemVariant;
      addons?: MenuItemAddon[];
      notes?: string;
    },
  ): void {
    const qty = Math.max(1, options?.quantity ?? 1);
    const chosenVariant = options?.variant ?? menuItem.variants[0];
    const chosenAddons = [...(options?.addons ?? [])].sort((a, b) => a.id.localeCompare(b.id));
    const notes = (options?.notes ?? '').trim();

    const variantDelta = chosenVariant?.priceDelta ?? 0;
    const addonsTotal = chosenAddons.reduce((sum, addon) => sum + addon.price, 0);
    const unitPrice = menuItem.price + variantDelta + addonsTotal;

    const signature = this.buildSignature(menuItem.id, chosenVariant?.id, chosenAddons, notes);

    this._items.update((list) => {
      const existing = list.find((i) => i.cartItemId === signature);
      if (existing) {
        return list.map((i) =>
          i.cartItemId === signature ? { ...i, quantity: i.quantity + qty } : i,
        );
      }
      const next: CartItem = {
        cartItemId: signature,
        menuItemId: menuItem.id,
        name: menuItem.name,
        imageUrl: menuItem.imageUrl,
        basePrice: menuItem.price,
        quantity: qty,
        selectedVariant: chosenVariant,
        selectedAddons: chosenAddons,
        notes: notes || undefined,
        unitPrice,
      };
      return [...list, next];
    });

    this.persist();
    this.toast.success(`تمت إضافة "${menuItem.name}" إلى السلة`);
  }

  updateQuantity(cartItemId: string, delta: number): void {
    this._items.update((list) =>
      list
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
    this.persist();
  }

  removeItem(cartItemId: string): void {
    this._items.update((list) => list.filter((i) => i.cartItemId !== cartItemId));
    this.persist();
  }

  clearCart(): void {
    this._items.set([]);
    this.persist();
  }

  getItemQuantityInCart(menuItemId: string): number {
    return this._items()
      .filter((i) => i.menuItemId === menuItemId)
      .reduce((sum, i) => sum + i.quantity, 0);
  }

  getCurrency(): string {
    return this.store.settings().currency;
  }

  private buildSignature(
    menuItemId: string,
    variantId: string | undefined,
    addons: MenuItemAddon[],
    notes: string,
  ): string {
    const addonsKey = addons.map((a) => a.id).join(',');
    return `${menuItemId}__${variantId ?? 'std'}__${addonsKey}__${notes.toLowerCase()}`;
  }

  private persist(): void {
    this.storage.set(CART_STORAGE_KEY, this._items());
  }
}

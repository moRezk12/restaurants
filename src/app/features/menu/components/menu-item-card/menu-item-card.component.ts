import { Component, computed, inject, input, output } from '@angular/core';
import { CartService } from '../../../cart/services/cart.service';
import { MenuItem } from '../../models/menu-item.model';

@Component({
  selector: 'app-menu-item-card',
  imports: [],
  templateUrl: './menu-item-card.component.html',
  styleUrl: './menu-item-card.component.css',
})
export class MenuItemCardComponent {
  private readonly cart = inject(CartService);

  readonly item = input.required<MenuItem>();
  readonly categoryName = input<string>('');
  readonly currency = input<string>('ج.م');

  readonly openDetail = output<MenuItem>();
  readonly quickAdd = output<MenuItem>();

  protected readonly inCartQuantity = computed(() =>
    this.cart.getItemQuantityInCart(this.item().id),
  );

  protected readonly discountPercent = computed(() => {
    const it = this.item();
    if (!it.originalPrice || it.originalPrice <= it.price) {
      return 0;
    }
    return Math.round(((it.originalPrice - it.price) / it.originalPrice) * 100);
  });

  protected readonly hasOptions = computed(() => {
    const it = this.item();
    return it.variants.length > 0 || it.addons.length > 0;
  });

  onQuickAdd(event: MouseEvent): void {
    event.stopPropagation();
    this.quickAdd.emit(this.item());
  }
}

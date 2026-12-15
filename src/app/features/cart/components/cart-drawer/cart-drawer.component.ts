import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink],
  templateUrl: './cart-drawer.component.html',
  styleUrl: './cart-drawer.component.css',
})
export class CartDrawerComponent {
  protected readonly cart = inject(CartService);
  protected readonly store = inject(RestaurantStoreService);

  onBranchChange(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.store.selectBranch(id);
  }
}

import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CartDrawerComponent } from '../../../features/cart/components/cart-drawer/cart-drawer.component';
import { CartService } from '../../../features/cart/services/cart.service';
import { RestaurantStoreService } from '../../services/restaurant-store.service';
import { FooterComponent } from '../footer/footer.component';
import { NavbarComponent } from '../navbar/navbar.component';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, NavbarComponent, FooterComponent, CartDrawerComponent],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.css',
})
export class PublicLayoutComponent {
  protected readonly cart = inject(CartService);
  protected readonly store = inject(RestaurantStoreService);
}

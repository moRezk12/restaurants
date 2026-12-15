import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RestaurantStoreService } from '../../../core/services/restaurant-store.service';
import { CartService } from './cart.service';

describe('CartService', () => {
  let cart: CartService;
  let store: RestaurantStoreService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(RestaurantStoreService);
    cart = TestBed.inject(CartService);
  });

  it('adds items with variants and addons and calculates subtotal accurately', () => {
    const cat = store.addCategory({
      name: 'المشويات',
      slug: 'grills',
      description: 'مشويات',
      icon: '🔥',
      sortOrder: 1,
      active: true,
    });
    const grill = store.addMenuItem({
      categoryId: cat.id,
      name: 'صينية مشاوي',
      description: 'مشاوي مشكلة',
      price: 495,
      imageUrl: 'images/hero-feast.jpg',
      available: true,
      featured: true,
      variants: [
        { id: 'v1', name: 'فردي', priceDelta: 0 },
        { id: 'v2', name: 'كيلو', priceDelta: 380 },
      ],
      addons: [{ id: 'a1', name: 'ثومية', price: 25 }],
    });

    cart.addItem(grill, { quantity: 2, variant: grill.variants[1], addons: [grill.addons[0]] });

    expect(cart.totalCount()).toBe(2);
    expect(cart.subtotal()).toBe((495 + 380 + 25) * 2);

    const itemId = cart.items()[0].cartItemId;
    cart.updateQuantity(itemId, -1);
    expect(cart.totalCount()).toBe(1);

    cart.clearCart();
    expect(cart.isEmpty()).toBe(true);
  });
});

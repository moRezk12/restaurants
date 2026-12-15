import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RestaurantStoreService } from './restaurant-store.service';

describe('RestaurantStoreService', () => {
  let store: RestaurantStoreService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(RestaurantStoreService);
  });

  it('starts completely zeroed out with empty categories, items, branches, and orders', () => {
    expect(store.categories().length).toBe(0);
    expect(store.menuItems().length).toBe(0);
    expect(store.branches().length).toBe(0);
    expect(store.orders().length).toBe(0);
    expect(store.enabledSocialLinks().length).toBe(0);
  });

  it('supports full admin CRUD for categories, menu items, branches, and order confirm/cancel', () => {
    const newCat = store.addCategory({
      name: 'مأكولات بحرية',
      slug: 'seafood',
      description: 'أسماك وجمبري مشوي',
      icon: '🐟',
      sortOrder: 1,
      active: true,
    });
    expect(store.categories().length).toBe(1);

    const newItem = store.addMenuItem({
      categoryId: newCat.id,
      name: 'جمبري مشوي بالزبدة',
      description: 'جمبري جامبو طازج',
      price: 390,
      imageUrl: 'images/hero-feast.jpg',
      available: true,
      featured: true,
      variants: [],
      addons: [],
    });
    expect(store.menuItems().length).toBe(1);

    const newBranch = store.addBranch({
      name: 'فرع المعادي',
      city: 'القاهرة',
      address: 'شارع 9 المعادي',
      phones: ['01099988877'],
      whatsappNumber: '201099988777',
      mapsUrl: 'https://maps.google.com',
      workingHours: '12م - 2ص',
      deliveryFee: 30,
      estimatedDeliveryMinutes: 30,
      hasDelivery: true,
      hasPickup: true,
      hasDineIn: true,
      isOpen: true,
    });
    expect(store.branches().length).toBe(1);
    expect(store.selectedBranch()?.id).toBe(newBranch.id);

    const now = new Date().toISOString();
    store.addOrder({
      id: 'ord_1',
      orderNumber: 'ORD-0001',
      branchId: newBranch.id,
      branchName: newBranch.name,
      branchWhatsapp: newBranch.whatsappNumber,
      orderType: 'delivery',
      customer: { name: 'كريم', phone: '01012345678', address: 'المعادي' },
      items: [
        {
          cartItemId: 'c1',
          menuItemId: newItem.id,
          name: newItem.name,
          imageUrl: newItem.imageUrl,
          basePrice: 390,
          quantity: 1,
          selectedAddons: [],
          unitPrice: 390,
        },
      ],
      subtotal: 390,
      deliveryFee: 30,
      total: 420,
      currency: 'ج.م',
      status: 'new',
      whatsappUrl: 'https://wa.me/201099988777',
      whatsappMessage: 'test',
      whatsappSent: true,
      whatsappSentAt: now,
      createdAt: now,
    });

    expect(store.newOrdersCount()).toBe(1);
    expect(store.confirmedRevenue()).toBe(0);

    // Confirm order -> confirmed count and confirmed revenue update immediately
    expect(store.confirmOrder('ord_1')).toBe(true);
    expect(store.completedOrdersCount()).toBe(1);
    expect(store.confirmedRevenue()).toBe(420);

    // Once confirmed, order is permanently locked: CANNOT be cancelled, changed, or deleted
    expect(store.cancelOrder('ord_1')).toBe(false);
    expect(store.deleteOrder('ord_1')).toBe(false);
    expect(store.updateOrderStatus('ord_1', 'new')).toBe(false);
    expect(store.getOrderById('ord_1')?.status).toBe('completed');
    expect(store.completedOrdersCount()).toBe(1);
    expect(store.confirmedRevenue()).toBe(420);

    // Unconfirmed orders can still be cancelled and deleted
    store.addOrder({
      id: 'ord_2',
      orderNumber: 'ORD-0002',
      branchId: newBranch.id,
      branchName: newBranch.name,
      branchWhatsapp: newBranch.whatsappNumber,
      orderType: 'pickup',
      customer: { name: 'عمر', phone: '01112223344' },
      items: [],
      subtotal: 100,
      deliveryFee: 0,
      total: 100,
      currency: 'ج.م',
      status: 'new',
      whatsappUrl: 'https://wa.me/201099988777',
      whatsappMessage: 'test2',
      whatsappSent: true,
      whatsappSentAt: now,
      createdAt: now,
    });
    expect(store.cancelOrder('ord_2')).toBe(true);
    expect(store.cancelledOrdersCount()).toBe(1);
    expect(store.deleteOrder('ord_2')).toBe(true);
    expect(store.getOrderById('ord_2')).toBeUndefined();

    // Clear all data returns everything to zero
    store.clearAllData();
    expect(store.categories().length).toBe(0);
    expect(store.menuItems().length).toBe(0);
    expect(store.branches().length).toBe(0);
    expect(store.orders().length).toBe(0);
  });

  it('exports and restores valid JSON backups', () => {
    store.updateSettings({ name: 'مطعم الاختبار الذهبي' });
    const json = store.exportBackupJson();
    store.clearAllData();
    expect(store.settings().name).not.toBe('مطعم الاختبار الذهبي');

    const restored = store.importBackupJson(json);
    expect(restored.ok).toBe(true);
    expect(store.settings().name).toBe('مطعم الاختبار الذهبي');
  });
});

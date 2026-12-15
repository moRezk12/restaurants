import { describe, expect, it } from 'vitest';
import { Branch } from '../../features/branches/models/branch.model';
import { WhatsappService } from './whatsapp.service';

describe('WhatsappService', () => {
  const service = new WhatsappService();

  const branchA: Branch = {
    id: 'b-a',
    name: 'فرع مدينة نصر',
    city: 'القاهرة',
    address: 'عباس العقاد',
    phones: ['01001234567'],
    whatsappNumber: '201001234567',
    mapsUrl: 'https://maps.google.com',
    workingHours: '12م - 2ص',
    deliveryFee: 35,
    estimatedDeliveryMinutes: 35,
    hasDelivery: true,
    hasPickup: true,
    hasDineIn: true,
    isOpen: true,
  };

  const branchB: Branch = {
    ...branchA,
    id: 'b-b',
    name: 'فرع التجمع الخامس',
    whatsappNumber: '201119876543',
  };

  it('normalizes local Egyptian and international phone numbers', () => {
    expect(service.normalizePhone('0100-123-4567')).toBe('201001234567');
    expect(service.normalizePhone('+20 111 987 6543')).toBe('201119876543');
    expect(service.normalizePhone('00966501234567')).toBe('966501234567');
  });

  it('routes WhatsApp order links to the specific selected branch number', () => {
    const linkA = service.buildOrderWhatsappLink({
      restaurantName: 'مطعمي',
      orderNumber: 'ORD-1001',
      branch: branchA,
      fallbackWhatsapp: '201000000000',
      orderType: 'delivery',
      customer: { name: 'أحمد', phone: '01009998877', address: 'عباس العقاد' },
      items: [
        {
          cartItemId: 'c1',
          menuItemId: 'item-1',
          name: 'صينية مشاوي',
          imageUrl: 'images/mixed-grill.jpg',
          basePrice: 495,
          quantity: 1,
          selectedAddons: [],
          unitPrice: 495,
        },
      ],
      subtotal: 495,
      deliveryFee: 35,
      total: 530,
      currency: 'ج.م',
    });

    const linkB = service.buildOrderWhatsappLink({
      restaurantName: 'مطعمي',
      orderNumber: 'ORD-1002',
      branch: branchB,
      fallbackWhatsapp: '201000000000',
      orderType: 'pickup',
      customer: { name: 'سارة', phone: '01112223344' },
      items: [
        {
          cartItemId: 'c2',
          menuItemId: 'item-4',
          name: 'سماش برجر',
          imageUrl: '',
          basePrice: 215,
          quantity: 2,
          selectedAddons: [],
          unitPrice: 215,
        },
      ],
      subtotal: 430,
      deliveryFee: 0,
      total: 430,
      currency: 'ج.م',
    });

    expect(linkA.targetPhone).toBe('201001234567');
    expect(linkA.url).toContain('https://wa.me/201001234567?text=');
    expect(linkB.targetPhone).toBe('201119876543');
    expect(linkB.url).toContain('https://wa.me/201119876543?text=');
  });
});

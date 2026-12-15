import { Injectable } from '@angular/core';
import { Branch } from '../../features/branches/models/branch.model';
import { CartItem } from '../../features/cart/models/cart-item.model';
import { CustomerDetails, OrderType } from '../../features/cart/models/order.model';

export interface WhatsappOrderPayload {
  restaurantName: string;
  orderNumber: string;
  branch: Branch;
  fallbackWhatsapp: string;
  orderType: OrderType;
  customer: CustomerDetails;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
}

@Injectable({
  providedIn: 'root',
})
export class WhatsappService {
  /**
   * Normalizes phone/WhatsApp number for wa.me links.
   * Handles Egyptian local numbers (e.g., 010xxxxxxxx -> 2010xxxxxxxx)
   * as well as full international numbers (+20..., 00966..., 971...).
   */
  normalizePhone(raw: string): string {
    let digits = (raw || '').replace(/[^\d]/g, '');
    if (!digits) {
      return '';
    }
    if (digits.startsWith('00')) {
      digits = digits.slice(2);
    }
    // Common Egyptian mobile format starting with 01 (11 digits)
    if (digits.length === 11 && digits.startsWith('01')) {
      digits = '2' + digits;
    }
    return digits;
  }

  resolveBranchWhatsapp(branch: Branch | null | undefined, fallbackWhatsapp: string): string {
    const branchClean = this.normalizePhone(branch?.whatsappNumber ?? '');
    if (branchClean) {
      return branchClean;
    }
    return this.normalizePhone(fallbackWhatsapp);
  }

  buildChatUrl(phoneNumber: string, text?: string): string {
    const normalized = this.normalizePhone(phoneNumber);
    if (!normalized) {
      return '';
    }
    if (!text) {
      return `https://wa.me/${normalized}`;
    }
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  }

  formatOrderMessage(payload: WhatsappOrderPayload): string {
    const orderTypeLabel: Record<OrderType, string> = {
      delivery: 'توصيل للمنزل',
      pickup: 'استلام من الفرع',
      'dine-in': 'داخل المطعم (طاولة)',
    };

    const lines: string[] = [
      `🍽️ *طلب جديد - ${payload.restaurantName}*`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `🔢 *رقم الطلب:* ${payload.orderNumber}`,
      `📍 *الفرع:* ${payload.branch.name} (${payload.branch.city})`,
      `📦 *نوع الطلب:* ${orderTypeLabel[payload.orderType]}`,
      `👤 *اسم العميل:* ${payload.customer.name.trim()}`,
      `📱 *رقم الموبايل:* ${payload.customer.phone.trim()}`,
    ];

    if (payload.orderType === 'delivery' && payload.customer.address?.trim()) {
      lines.push(`🏠 *العنوان:* ${payload.customer.address.trim()}`);
    }

    if (payload.orderType === 'dine-in' && payload.customer.tableNumber?.trim()) {
      lines.push(`🪑 *رقم الطاولة:* ${payload.customer.tableNumber.trim()}`);
    }

    if (payload.customer.notes?.trim()) {
      lines.push(`📝 *ملاحظات عامة:* ${payload.customer.notes.trim()}`);
    }

    lines.push(`━━━━━━━━━━━━━━━━━━━━`, `🛒 *تفاصيل الأصناف:*`);

    payload.items.forEach((item, index) => {
      const lineTotal = item.unitPrice * item.quantity;
      const variantText = item.selectedVariant ? ` (${item.selectedVariant.name})` : '';
      lines.push(
        `${index + 1}. *${item.name}*${variantText} × ${item.quantity} = *${lineTotal} ${payload.currency}*`,
      );

      if (item.selectedAddons.length > 0) {
        const addonsNames = item.selectedAddons.map((a) => `${a.name} (+${a.price})`).join('، ');
        lines.push(`   ➕ إضافات: ${addonsNames}`);
      }

      if (item.notes?.trim()) {
        lines.push(`   ✏️ ملاحظة: ${item.notes.trim()}`);
      }
    });

    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`💵 *المجموع الفرعي:* ${payload.subtotal} ${payload.currency}`);

    if (payload.orderType === 'delivery') {
      lines.push(
        `🛵 *رسوم التوصيل:* ${payload.deliveryFee > 0 ? `${payload.deliveryFee} ${payload.currency}` : 'مجاني'}`,
      );
    }

    lines.push(`✅ *الإجمالي النهائي:* ${payload.total} ${payload.currency}`);
    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`شكراً لاختياركم ${payload.restaurantName} 🙏`);

    return lines.join('\n');
  }

  buildOrderWhatsappLink(payload: WhatsappOrderPayload): {
    targetPhone: string;
    message: string;
    url: string;
  } {
    const targetPhone = this.resolveBranchWhatsapp(payload.branch, payload.fallbackWhatsapp);
    const message = this.formatOrderMessage(payload);
    const url = this.buildChatUrl(targetPhone, message);
    return { targetPhone, message, url };
  }
}

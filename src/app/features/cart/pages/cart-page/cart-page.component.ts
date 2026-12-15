import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { StorageService } from '../../../../core/services/storage.service';
import { ToastService } from '../../../../core/services/toast.service';
import { WhatsappService } from '../../../../core/services/whatsapp.service';
import { Branch } from '../../../branches/models/branch.model';
import { OrderRecord, OrderStatus, OrderType } from '../../models/order.model';
import { CartService } from '../../services/cart.service';

const LAST_ORDER_ID_KEY = 'last_submitted_order_id';

@Component({
  selector: 'app-cart-page',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.css',
})
export class CartPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly storage = inject(StorageService);
  protected readonly store = inject(RestaurantStoreService);
  protected readonly cart = inject(CartService);
  protected readonly whatsapp = inject(WhatsappService);
  private readonly toast = inject(ToastService);

  protected readonly orderType = signal<OrderType>('delivery');
  protected readonly customerName = signal('');
  protected readonly customerPhone = signal('');
  protected readonly customerAddress = signal('');
  protected readonly tableNumber = signal('');
  protected readonly orderNotes = signal('');
  protected readonly showMessagePreview = signal(false);
  protected readonly submittedOrderId = signal<string | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly validationError = signal('');

  protected readonly selectedBranch = computed<Branch | null>(() => this.store.selectedBranch());

  protected readonly submittedOrder = computed<OrderRecord | null>(() => {
    const id = this.submittedOrderId();
    if (!id) {
      return null;
    }
    return this.store.orders().find((o) => o.id === id) ?? null;
  });

  protected readonly deliveryFee = computed(() => {
    if (this.orderType() !== 'delivery') {
      return 0;
    }
    return this.selectedBranch()?.deliveryFee ?? 0;
  });

  protected readonly grandTotal = computed(() => this.cart.subtotal() + this.deliveryFee());

  protected readonly targetBranchWhatsapp = computed(() =>
    this.whatsapp.resolveBranchWhatsapp(
      this.selectedBranch(),
      this.store.settings().defaultWhatsappNumber,
    ),
  );

  protected readonly livePreviewMessage = computed(() => {
    const branch = this.selectedBranch();
    if (!branch || this.cart.isEmpty()) {
      return '';
    }
    return this.whatsapp.formatOrderMessage({
      restaurantName: this.store.settings().name,
      orderNumber: 'ORD-PREVIEW',
      branch,
      fallbackWhatsapp: this.store.settings().defaultWhatsappNumber,
      orderType: this.orderType(),
      customer: {
        name: this.customerName() || 'العميل',
        phone: this.customerPhone() || '01xxxxxxxxx',
        address: this.customerAddress(),
        tableNumber: this.tableNumber(),
        notes: this.orderNotes(),
      },
      items: this.cart.items(),
      subtotal: this.cart.subtotal(),
      deliveryFee: this.deliveryFee(),
      total: this.grandTotal(),
      currency: this.store.settings().currency,
    });
  });

  protected readonly statusLabels: Record<OrderStatus, string> = {
    new: 'جديد — بانتظار المراجعة',
    preparing: 'قيد التحضير في المطبخ',
    completed: 'تم تأكيد وإتمام الأوردر ✓',
    cancelled: 'تم إلغاء الأوردر ✕',
  };

  ngOnInit(): void {
    const tableParam = this.route.snapshot.queryParamMap.get('table');
    const branchParam = this.route.snapshot.queryParamMap.get('branch');
    if (branchParam) {
      this.store.selectBranch(branchParam);
    }
    if (tableParam) {
      this.orderType.set('dine-in');
      this.tableNumber.set(tableParam);
    }

    // Keep showing the locked sent order if cart is empty so user cannot re-send
    if (this.cart.isEmpty()) {
      const savedOrderId = this.storage.get<string>(LAST_ORDER_ID_KEY, '');
      if (savedOrderId && this.store.getOrderById(savedOrderId)) {
        this.submittedOrderId.set(savedOrderId);
      }
    }
  }

  selectBranch(branchId: string): void {
    this.store.selectBranch(branchId);
    this.validationError.set('');
  }

  submitOrderToWhatsapp(): void {
    // Hard guard: prevent duplicate or repeated sends
    if (this.isSubmitting() || this.submittedOrder()?.whatsappSent) {
      this.toast.warning('تم إرسال هذا الطلب بالفعل إلى الواتساب ولا يمكن إرساله مرة أخرى.');
      return;
    }

    this.validationError.set('');

    if (this.cart.isEmpty()) {
      this.validationError.set('السلة فارغة، أضف أصنافاً من المنيو أولاً.');
      return;
    }

    const branch = this.selectedBranch();
    if (!branch) {
      this.validationError.set('يرجى إضافة فرع واختياره أولاً لاستقبال الطلب على واتساب الفرع.');
      return;
    }

    if (!this.customerName().trim()) {
      this.validationError.set('يرجى إدخال اسمك الكامل.');
      return;
    }

    if (!this.customerPhone().trim() || this.customerPhone().replace(/[^\d]/g, '').length < 8) {
      this.validationError.set('يرجى إدخال رقم موبايل صحيح للتواصل.');
      return;
    }

    if (this.orderType() === 'delivery' && !this.customerAddress().trim()) {
      this.validationError.set('يرجى إدخال عنوان التوصيل بالتفصيل.');
      return;
    }

    if (this.orderType() === 'dine-in' && !this.tableNumber().trim()) {
      this.validationError.set('يرجى إدخال رقم الطاولة.');
      return;
    }

    const nowIso = new Date().toISOString();
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const customer = {
      name: this.customerName().trim(),
      phone: this.customerPhone().trim(),
      address: this.orderType() === 'delivery' ? this.customerAddress().trim() : undefined,
      tableNumber: this.orderType() === 'dine-in' ? this.tableNumber().trim() : undefined,
      notes: this.orderNotes().trim() || undefined,
    };

    const waResult = this.whatsapp.buildOrderWhatsappLink({
      restaurantName: this.store.settings().name,
      orderNumber,
      branch,
      fallbackWhatsapp: this.store.settings().defaultWhatsappNumber,
      orderType: this.orderType(),
      customer,
      items: structuredClone(this.cart.items()),
      subtotal: this.cart.subtotal(),
      deliveryFee: this.deliveryFee(),
      total: this.grandTotal(),
      currency: this.store.settings().currency,
    });

    if (!waResult.url) {
      this.validationError.set('لا يوجد رقم واتساب مسجل لهذا الفرع، يرجى إضافته من لوحة التحكم.');
      return;
    }

    this.isSubmitting.set(true);

    const record: OrderRecord = {
      id: `order_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderNumber,
      branchId: branch.id,
      branchName: branch.name,
      branchWhatsapp: waResult.targetPhone,
      orderType: this.orderType(),
      customer,
      items: structuredClone(this.cart.items()),
      subtotal: this.cart.subtotal(),
      deliveryFee: this.deliveryFee(),
      total: this.grandTotal(),
      currency: this.store.settings().currency,
      status: 'new',
      whatsappUrl: waResult.url,
      whatsappMessage: waResult.message,
      whatsappSent: true,
      whatsappSentAt: nowIso,
      createdAt: nowIso,
    };

    this.store.addOrder(record);
    this.storage.set(LAST_ORDER_ID_KEY, record.id);
    this.submittedOrderId.set(record.id);
    this.cart.clearCart();
    this.toast.success(`تم حفظ الطلب ${orderNumber} وإرساله مرة واحدة لواتساب ${branch.name}!`);

    // Open WhatsApp ONCE only
    window.open(waResult.url, '_blank', 'noopener,noreferrer');
    this.isSubmitting.set(false);
  }

  async copyOrderMessage(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toast.success('تم نسخ نص الطلب للمراجعة فقط.');
    } catch {
      this.toast.warning('تعذر النسخ التلقائي.');
    }
  }

  startNewOrder(): void {
    this.submittedOrderId.set(null);
    this.storage.remove(LAST_ORDER_ID_KEY);
  }
}

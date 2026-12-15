import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ExcelExportService } from '../../../../core/services/excel-export.service';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { WhatsappService } from '../../../../core/services/whatsapp.service';
import { OrderRecord, OrderStatus } from '../../../cart/models/order.model';

@Component({
  selector: 'app-admin-orders',
  imports: [FormsModule, DatePipe],
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.css',
})
export class AdminOrdersComponent {
  protected readonly store = inject(RestaurantStoreService);
  protected readonly whatsapp = inject(WhatsappService);
  private readonly excel = inject(ExcelExportService);
  private readonly toast = inject(ToastService);

  protected readonly branchFilter = signal('all');
  protected readonly statusFilter = signal<'all' | OrderStatus>('all');

  protected readonly filteredOrders = computed(() => {
    const br = this.branchFilter();
    const st = this.statusFilter();
    return this.store.orders().filter((order) => {
      if (br !== 'all' && order.branchId !== br) {
        return false;
      }
      if (st !== 'all' && order.status !== st) {
        return false;
      }
      return true;
    });
  });

  protected readonly statusLabels: Record<OrderStatus, string> = {
    new: 'جديد',
    preparing: 'قيد التحضير',
    completed: 'تم التأكيد والإتمام ✓',
    cancelled: 'ملغي ✕',
  };

  markPreparing(order: OrderRecord): void {
    if (order.status === 'completed') {
      this.toast.error('الأوردر مؤكد بالفعل ولا يمكن تعديله.');
      return;
    }
    this.store.updateOrderStatus(order.id, 'preparing');
    this.toast.info(`الأوردر ${order.orderNumber} الآن قيد التحضير.`);
  }

  confirmOrder(order: OrderRecord): void {
    if (order.status === 'completed') {
      return;
    }
    if (
      confirm(
        `هل تريد تأكيد إتمام الأوردر ${order.orderNumber} نهائياً؟\nملاحظة: بعد التأكيد لن يمكن إلغاء الأوردر أو حذفه.`,
      )
    ) {
      if (this.store.confirmOrder(order.id)) {
        this.toast.success(`تم تأكيد الأوردر ${order.orderNumber} نهائياً ✓`);
      }
    }
  }

  cancelOrder(order: OrderRecord): void {
    if (order.status === 'completed') {
      this.toast.error('لا يمكن إلغاء أوردر تم تأكيده بالفعل.');
      return;
    }
    if (confirm(`هل أنت متأكد من إلغاء الأوردر ${order.orderNumber}؟`)) {
      if (this.store.cancelOrder(order.id)) {
        this.toast.warning(`تم إلغاء الأوردر ${order.orderNumber} وتحديث الإحصائيات.`);
      }
    }
  }

  deleteOrder(order: OrderRecord): void {
    if (order.status === 'completed') {
      this.toast.error('لا يمكن حذف أوردر تم تأكيده بالفعل.');
      return;
    }
    if (confirm(`حذف الطلب ${order.orderNumber} نهائياً من السجل؟`)) {
      if (this.store.deleteOrder(order.id)) {
        this.toast.info('تم حذف الطلب من السجل.');
      }
    }
  }

  exportOrdersExcel(): void {
    const list = this.filteredOrders();
    if (list.length === 0) {
      this.toast.warning('لا توجد طلبات لتصديرها إلى Excel.');
      return;
    }
    this.excel.exportOrders(list, this.store.settings().currency, 'restaurant-orders');
    this.toast.success(`تم تصدير ${list.length} طلب إلى ملف Excel (.xlsx) بنجاح!`);
  }
}

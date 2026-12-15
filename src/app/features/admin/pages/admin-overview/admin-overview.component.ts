import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExcelExportService } from '../../../../core/services/excel-export.service';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { OrderRecord, OrderStatus } from '../../../cart/models/order.model';
import { CartService } from '../../../cart/services/cart.service';

@Component({
  selector: 'app-admin-overview',
  imports: [RouterLink, DatePipe],
  templateUrl: './admin-overview.component.html',
  styleUrl: './admin-overview.component.css',
})
export class AdminOverviewComponent {
  protected readonly store = inject(RestaurantStoreService);
  private readonly cart = inject(CartService);
  private readonly excel = inject(ExcelExportService);
  private readonly toast = inject(ToastService);

  protected readonly recentOrders = computed(() => this.store.orders().slice(0, 6));

  protected readonly statusLabels: Record<OrderStatus, string> = {
    new: 'جديد',
    preparing: 'قيد التحضير',
    completed: 'تم التأكيد ✓',
    cancelled: 'ملغي ✕',
  };

  confirmOrder(order: OrderRecord): void {
    if (order.status === 'completed') {
      return;
    }
    if (
      confirm(
        `هل تريد تأكيد إتمام الأوردر ${order.orderNumber} نهائياً؟\nبعد التأكيد لن يمكن إلغاؤه أو حذفه.`,
      )
    ) {
      if (this.store.confirmOrder(order.id)) {
        this.toast.success(`تم تأكيد إتمام الأوردر ${order.orderNumber} نهائياً ✓`);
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
        this.toast.warning(`تم إلغاء الأوردر ${order.orderNumber}.`);
      }
    }
  }

  exportOrdersExcel(): void {
    if (this.store.orders().length === 0) {
      this.toast.warning('لا توجد طلبات مسجلة للتصدير حالياً.');
      return;
    }
    this.excel.exportOrders(this.store.orders(), this.store.settings().currency);
    this.toast.success('تم تصدير ملف الطلبات بصيغة Excel (.xlsx) بنجاح!');
  }

  exportFullExcelReport(): void {
    this.excel.exportFullReport({
      orders: this.store.orders(),
      menuItems: this.store.menuItems(),
      categories: this.store.categories(),
      branches: this.store.branches(),
      currency: this.store.settings().currency,
    });
    this.toast.success('تم تصدير تقرير المطعم الكامل إلى Excel (.xlsx) بنجاح!');
  }

  exportBackup(): void {
    const json = this.store.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `restaurant-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success('تم تصدير النسخة الاحتياطية بنجاح.');
  }

  onImportBackup(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = this.store.importBackupJson(String(reader.result ?? ''));
      if (result.ok) {
        this.toast.success('تم استيراد النسخة الاحتياطية وتحديث جميع البيانات!');
      } else {
        this.toast.error(result.error ?? 'فشل استيراد النسخة الاحتياطية.');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }

  clearEverything(): void {
    if (
      confirm(
        'هل أنت متأكد من تصفير جميع البيانات (الأقسام، الأصناف، الفروع، الطلبات، الإعدادات) والبدء من الصفر؟',
      )
    ) {
      this.store.clearAllData();
      this.cart.clearCart();
      this.toast.info('تم تصفير جميع البيانات بنجاح — يمكنك البدء من الصفر الآن.');
    }
  }
}

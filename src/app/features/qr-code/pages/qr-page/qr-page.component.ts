import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { WhatsappService } from '../../../../core/services/whatsapp.service';
import { QrDisplayComponent } from '../../components/qr-display/qr-display.component';
import { QrTargetMode } from '../../models/qr-config.model';

@Component({
  selector: 'app-qr-page',
  imports: [FormsModule, QrDisplayComponent],
  templateUrl: './qr-page.component.html',
  styleUrl: './qr-page.component.css',
})
export class QrPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(RestaurantStoreService);
  protected readonly whatsapp = inject(WhatsappService);
  private readonly toast = inject(ToastService);

  private readonly qrDisplayRef = viewChild<QrDisplayComponent>('qrDisplay');

  protected readonly mode = signal<QrTargetMode>('menu');
  protected readonly selectedBranchId = signal<string>('');
  protected readonly tableNumber = signal<string>('1');
  protected readonly foregroundColor = signal<string>('#181411');
  protected readonly caption = signal<string>('امسح الكود لتصفح المنيو والطلب فوراً');

  protected readonly colorPresets = [
    { label: 'أسود فاخر', hex: '#181411' },
    { label: 'برتقالي توابل', hex: '#C85A17' },
    { label: 'أخضر واتساب', hex: '#15803D' },
    { label: 'كحلي أنيق', hex: '#1E293B' },
  ];

  protected readonly selectedBranch = computed(() => {
    const id = this.selectedBranchId();
    return this.store.branches().find((b) => b.id === id) ?? this.store.branches()[0] ?? null;
  });

  protected readonly baseOrigin = computed(() => {
    const custom = this.store.settings().qrBaseUrl.trim();
    if (custom) {
      return custom.replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return 'https://asalagrill.com';
  });

  protected readonly targetUrl = computed(() => {
    const origin = this.baseOrigin();
    const branch = this.selectedBranch();

    switch (this.mode()) {
      case 'menu':
        return `${origin}/menu`;
      case 'branch':
        return branch ? `${origin}/menu?branch=${branch.id}` : `${origin}/menu`;
      case 'table':
        return branch
          ? `${origin}/menu?branch=${branch.id}&table=${encodeURIComponent(this.tableNumber().trim() || '1')}`
          : `${origin}/menu?table=${encodeURIComponent(this.tableNumber().trim() || '1')}`;
      case 'whatsapp':
        return this.whatsapp.buildChatUrl(
          branch?.whatsappNumber || this.store.settings().defaultWhatsappNumber,
          `مرحباً ${this.store.settings().name}، أريد الطلب من ${branch?.name ?? 'المطعم'}`,
        );
    }
  });

  protected readonly subtitle = computed(() => {
    const branch = this.selectedBranch();
    switch (this.mode()) {
      case 'menu':
        return 'المنيو الرقمي الكامل';
      case 'branch':
        return branch ? `منيو ${branch.name}` : 'منيو الفرع';
      case 'table':
        return `${branch?.name ?? 'المطعم'} — طاولة رقم ${this.tableNumber().trim() || '1'}`;
      case 'whatsapp':
        return branch ? `واتساب ${branch.name}` : 'واتساب المطعم المباشر';
    }
  });

  ngOnInit(): void {
    const branchParam = this.route.snapshot.queryParamMap.get('branch');
    if (branchParam && this.store.branches().some((b) => b.id === branchParam)) {
      this.selectedBranchId.set(branchParam);
      this.mode.set('branch');
    } else {
      this.selectedBranchId.set(this.store.selectedBranch()?.id ?? this.store.branches()[0]?.id ?? '');
    }
  }

  downloadPng(): void {
    const slug = `${this.mode()}-${this.selectedBranch()?.id ?? 'menu'}.png`;
    this.qrDisplayRef()?.downloadBrandedPng(slug);
    this.toast.success('تم تحميل بطاقة QR Code بدقة عالية جاهزة للطباعة!');
  }

  printCard(): void {
    window.print();
  }

  async copyUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.targetUrl());
      this.toast.success('تم نسخ الرابط بنجاح.');
    } catch {
      this.toast.warning('تعذر النسخ التلقائي.');
    }
  }
}

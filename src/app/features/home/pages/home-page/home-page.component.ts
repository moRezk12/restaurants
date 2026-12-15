import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { WhatsappService } from '../../../../core/services/whatsapp.service';
import { SocialIconsComponent } from '../../../../shared/components/social-icons/social-icons.component';
import { Branch } from '../../../branches/models/branch.model';
import { CartService } from '../../../cart/services/cart.service';
import {
  ItemDetailConfirmEvent,
  ItemDetailModalComponent,
} from '../../../menu/components/item-detail-modal/item-detail-modal.component';
import { MenuItemCardComponent } from '../../../menu/components/menu-item-card/menu-item-card.component';
import { MenuItem } from '../../../menu/models/menu-item.model';
import { HomeHighlight } from '../../models/home-highlight.model';

@Component({
  selector: 'app-home-page',
  imports: [
    RouterLink,
    MenuItemCardComponent,
    ItemDetailModalComponent,
    SocialIconsComponent,
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
})
export class HomePageComponent {
  protected readonly store = inject(RestaurantStoreService);
  protected readonly cart = inject(CartService);
  protected readonly whatsapp = inject(WhatsappService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly activeDish = signal<MenuItem | null>(null);

  protected readonly featuredDishes = computed(() => this.store.featuredMenuItems().slice(0, 6));

  protected readonly highlights = computed<HomeHighlight[]>(() => [
    {
      id: 'h-menu',
      title: 'أصناف طازجة يومياً',
      description: 'مكونات منتقاة بعناية وطهي فوري على جمر الفحم.',
      metric: `${this.store.availableMenuItems().length}+ صنف`,
      icon: 'fire',
    },
    {
      id: 'h-branches',
      title: 'فروع متعددة بخدمة سريعة',
      description: 'اختر الفرع الأقرب لك مع اللوكيشن المباشر ومواعيد العمل.',
      metric: `${this.store.branches().length} فروع`,
      icon: 'map',
    },
    {
      id: 'h-whatsapp',
      title: 'طلب مباشر لواتساب الفرع',
      description: 'سلتك تصل تلقائياً لرقم الواتساب الخاص بالفرع المختار.',
      metric: '100% فوري',
      icon: 'whatsapp',
    },
    {
      id: 'h-speed',
      title: 'توصيل ساخن وسريع',
      description: 'متابعة دقيقة للطلب وتجهيز سريع خلال دقائق.',
      metric: '35 دقيقة',
      icon: 'clock',
    },
  ]);

  onQuickAdd(item: MenuItem): void {
    this.cart.addItem(item, {
      quantity: 1,
      variant: item.variants[0],
      addons: [],
    });
  }

  onConfirmDetail(event: ItemDetailConfirmEvent): void {
    this.cart.addItem(event.item, {
      quantity: event.quantity,
      variant: event.variant,
      addons: event.addons,
      notes: event.notes,
    });
  }

  selectBranchAndOrder(branch: Branch): void {
    this.store.selectBranch(branch.id);
    this.toast.success(`تم اختيار ${branch.name} لاستلام طلباتك.`);
    this.router.navigate(['/menu']);
  }
}

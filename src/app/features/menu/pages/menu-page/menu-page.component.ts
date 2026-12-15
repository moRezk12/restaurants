import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { CartService } from '../../../cart/services/cart.service';
import { CategoryTabsComponent } from '../../components/category-tabs/category-tabs.component';
import {
  ItemDetailConfirmEvent,
  ItemDetailModalComponent,
} from '../../components/item-detail-modal/item-detail-modal.component';
import { MenuItemCardComponent } from '../../components/menu-item-card/menu-item-card.component';
import { MenuItem, MenuQuickFilter } from '../../models/menu-item.model';
import { MenuFilterService, MenuSortOption } from '../../services/menu-filter.service';

@Component({
  selector: 'app-menu-page',
  imports: [
    FormsModule,
    RouterLink,
    CategoryTabsComponent,
    MenuItemCardComponent,
    ItemDetailModalComponent,
  ],
  templateUrl: './menu-page.component.html',
  styleUrl: './menu-page.component.css',
})
export class MenuPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(RestaurantStoreService);
  protected readonly filterService = inject(MenuFilterService);
  protected readonly cart = inject(CartService);

  protected readonly activeDish = signal<MenuItem | null>(null);
  protected readonly tableNumberFromQr = signal<string>('');

  protected readonly quickFilters: { id: MenuQuickFilter; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'featured', label: '★ الأكثر طلباً' },
    { id: 'offers', label: '🔥 العروض' },
    { id: 'spicy', label: '🌶️ حار' },
    { id: 'vegetarian', label: '🌿 نباتي' },
  ];

  protected readonly itemCountsByCategory = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const item of this.store.availableMenuItems()) {
      counts[item.categoryId] = (counts[item.categoryId] ?? 0) + 1;
    }
    return counts;
  });

  ngOnInit(): void {
    const queryParams = this.route.snapshot.queryParamMap;
    const categoryParam = queryParams.get('category');
    const branchParam = queryParams.get('branch');
    const tableParam = queryParams.get('table');

    if (categoryParam) {
      this.filterService.selectedCategoryId.set(categoryParam);
    }
    if (branchParam) {
      this.store.selectBranch(branchParam);
    }
    if (tableParam) {
      this.tableNumberFromQr.set(tableParam);
    }
  }

  onBranchSelect(event: Event): void {
    const branchId = (event.target as HTMLSelectElement).value;
    this.store.selectBranch(branchId);
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as MenuSortOption;
    this.filterService.sortBy.set(value);
  }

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
}

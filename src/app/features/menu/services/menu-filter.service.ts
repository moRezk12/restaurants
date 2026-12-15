import { computed, inject, Injectable, signal } from '@angular/core';
import { RestaurantStoreService } from '../../../core/services/restaurant-store.service';
import { MenuItem, MenuQuickFilter } from '../models/menu-item.model';

export type MenuSortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

@Injectable({
  providedIn: 'root',
})
export class MenuFilterService {
  private readonly store = inject(RestaurantStoreService);

  readonly selectedCategoryId = signal<string>('all');
  readonly searchQuery = signal<string>('');
  readonly quickFilter = signal<MenuQuickFilter>('all');
  readonly sortBy = signal<MenuSortOption>('featured');

  readonly filteredItems = computed<MenuItem[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const catId = this.selectedCategoryId();
    const filter = this.quickFilter();
    const sort = this.sortBy();

    const activeCatIds = new Set(this.store.activeCategories().map((c) => c.id));

    let items = this.store
      .menuItems()
      .filter((item) => item.available && activeCatIds.has(item.categoryId));

    if (catId !== 'all') {
      items = items.filter((item) => item.categoryId === catId);
    }

    if (query) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query),
      );
    }

    switch (filter) {
      case 'featured':
        items = items.filter((i) => i.featured);
        break;
      case 'offers':
        items = items.filter((i) => Boolean(i.originalPrice && i.originalPrice > i.price));
        break;
      case 'spicy':
        items = items.filter((i) => Boolean(i.isSpicy));
        break;
      case 'vegetarian':
        items = items.filter((i) => Boolean(i.isVegetarian));
        break;
      default:
        break;
    }

    const sorted = [...items];
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case 'featured':
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
        break;
    }

    return sorted;
  });

  resetFilters(): void {
    this.selectedCategoryId.set('all');
    this.searchQuery.set('');
    this.quickFilter.set('all');
    this.sortBy.set('featured');
  }
}

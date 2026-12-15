import { computed, inject, Injectable, signal } from '@angular/core';
import { RestaurantSettings } from '../../features/admin/models/restaurant-settings.model';
import { Branch } from '../../features/branches/models/branch.model';
import { OrderRecord, OrderStatus } from '../../features/cart/models/order.model';
import { Category } from '../../features/menu/models/category.model';
import { MenuItem } from '../../features/menu/models/menu-item.model';
import { SocialLink } from '../../shared/models/social-link.model';
import {
  EMPTY_BRANCHES,
  EMPTY_CATEGORIES,
  EMPTY_MENU_ITEMS,
  EMPTY_SETTINGS,
} from '../data/seed-data';
import { StorageService } from './storage.service';

const KEYS = {
  settings: 'settings',
  categories: 'categories',
  menuItems: 'menu_items',
  branches: 'branches',
  orders: 'orders',
  selectedBranchId: 'selected_branch_id',
} as const;

export interface RestaurantBackupPayload {
  version: number;
  exportedAt: string;
  settings: RestaurantSettings;
  categories: Category[];
  menuItems: MenuItem[];
  branches: Branch[];
  orders: OrderRecord[];
}

@Injectable({
  providedIn: 'root',
})
export class RestaurantStoreService {
  private readonly storage = inject(StorageService);

  private readonly _settings = signal<RestaurantSettings>(this.loadSettings());
  private readonly _categories = signal<Category[]>(this.loadCategories());
  private readonly _menuItems = signal<MenuItem[]>(this.loadMenuItems());
  private readonly _branches = signal<Branch[]>(this.loadBranches());
  private readonly _orders = signal<OrderRecord[]>(this.loadOrders());
  private readonly _selectedBranchId = signal<string>(this.loadSelectedBranchId());

  readonly settings = this._settings.asReadonly();
  readonly categories = computed(() =>
    [...this._categories()].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  readonly activeCategories = computed(() => this.categories().filter((c) => c.active));

  readonly menuItems = this._menuItems.asReadonly();
  readonly availableMenuItems = computed(() => this._menuItems().filter((i) => i.available));
  readonly featuredMenuItems = computed(() =>
    this._menuItems().filter((i) => i.available && i.featured),
  );

  readonly branches = this._branches.asReadonly();
  readonly openBranches = computed(() => this._branches().filter((b) => b.isOpen));

  readonly selectedBranchId = this._selectedBranchId.asReadonly();
  readonly selectedBranch = computed<Branch | null>(() => {
    const all = this._branches();
    if (all.length === 0) {
      return null;
    }
    const chosen = all.find((b) => b.id === this._selectedBranchId());
    return chosen ?? all.find((b) => b.isPrimary) ?? all[0];
  });

  readonly enabledSocialLinks = computed(() =>
    this._settings().socialLinks.filter((link) => link.enabled && Boolean(link.url.trim())),
  );

  readonly orders = this._orders.asReadonly();

  readonly newOrdersCount = computed(
    () => this._orders().filter((o) => o.status === 'new').length,
  );
  readonly preparingOrdersCount = computed(
    () => this._orders().filter((o) => o.status === 'preparing').length,
  );
  readonly completedOrdersCount = computed(
    () => this._orders().filter((o) => o.status === 'completed').length,
  );
  readonly cancelledOrdersCount = computed(
    () => this._orders().filter((o) => o.status === 'cancelled').length,
  );

  readonly confirmedRevenue = computed(() =>
    this._orders()
      .filter((o) => o.status === 'completed')
      .reduce((sum, o) => sum + o.total, 0),
  );

  readonly activeOrdersTotal = computed(() =>
    this._orders()
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0),
  );

  constructor() {
    this.syncSelectedBranch();
    this.listenToCrossTabStorage();
  }

  // --- Branch selection ---
  selectBranch(branchId: string): void {
    if (!this._branches().some((b) => b.id === branchId)) {
      return;
    }
    this._selectedBranchId.set(branchId);
    this.storage.set(KEYS.selectedBranchId, branchId);
  }

  // --- Categories CRUD ---
  addCategory(input: Omit<Category, 'id'>): Category {
    const created: Category = {
      ...input,
      id: this.generateId('cat'),
    };
    this._categories.update((list) => [...list, created]);
    this.persist(KEYS.categories, this._categories());
    return created;
  }

  updateCategory(id: string, patch: Partial<Omit<Category, 'id'>>): void {
    this._categories.update((list) =>
      list.map((cat) => (cat.id === id ? { ...cat, ...patch } : cat)),
    );
    this.persist(KEYS.categories, this._categories());
  }

  deleteCategory(id: string): void {
    this._categories.update((list) => list.filter((cat) => cat.id !== id));
    this.persist(KEYS.categories, this._categories());
  }

  // --- Menu Items CRUD ---
  addMenuItem(input: Omit<MenuItem, 'id' | 'createdAt'>): MenuItem {
    const created: MenuItem = {
      ...input,
      id: this.generateId('item'),
      createdAt: new Date().toISOString(),
    };
    this._menuItems.update((list) => [created, ...list]);
    this.persist(KEYS.menuItems, this._menuItems());
    return created;
  }

  updateMenuItem(id: string, patch: Partial<Omit<MenuItem, 'id' | 'createdAt'>>): void {
    this._menuItems.update((list) =>
      list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    this.persist(KEYS.menuItems, this._menuItems());
  }

  deleteMenuItem(id: string): void {
    this._menuItems.update((list) => list.filter((item) => item.id !== id));
    this.persist(KEYS.menuItems, this._menuItems());
  }

  toggleMenuItemAvailability(id: string): void {
    this._menuItems.update((list) =>
      list.map((item) => (item.id === id ? { ...item, available: !item.available } : item)),
    );
    this.persist(KEYS.menuItems, this._menuItems());
  }

  toggleMenuItemFeatured(id: string): void {
    this._menuItems.update((list) =>
      list.map((item) => (item.id === id ? { ...item, featured: !item.featured } : item)),
    );
    this.persist(KEYS.menuItems, this._menuItems());
  }

  // --- Branches CRUD ---
  addBranch(input: Omit<Branch, 'id'>): Branch {
    const created: Branch = {
      ...input,
      id: this.generateId('branch'),
    };
    this._branches.update((list) => {
      const normalized = created.isPrimary
        ? list.map((b) => ({ ...b, isPrimary: false }))
        : list;
      return [...normalized, created];
    });
    this.persist(KEYS.branches, this._branches());
    if (!this._selectedBranchId() || this._branches().length === 1) {
      this.selectBranch(created.id);
    }
    return created;
  }

  updateBranch(id: string, patch: Partial<Omit<Branch, 'id'>>): void {
    this._branches.update((list) =>
      list.map((branch) => {
        if (branch.id === id) {
          return { ...branch, ...patch };
        }
        if (patch.isPrimary) {
          return { ...branch, isPrimary: false };
        }
        return branch;
      }),
    );
    this.persist(KEYS.branches, this._branches());
  }

  deleteBranch(id: string): void {
    this._branches.update((list) => list.filter((b) => b.id !== id));
    this.persist(KEYS.branches, this._branches());
    this.syncSelectedBranch();
  }

  toggleBranchOpen(id: string): void {
    this._branches.update((list) =>
      list.map((b) => (b.id === id ? { ...b, isOpen: !b.isOpen } : b)),
    );
    this.persist(KEYS.branches, this._branches());
  }

  // --- Settings & Social Media ---
  updateSettings(patch: Partial<RestaurantSettings>): boolean {
    const next = { ...this._settings(), ...patch };
    const saved = this.storage.set(KEYS.settings, next);
    if (saved) {
      this._settings.set(next);
    }
    return saved;
  }

  updateSocialLinks(socialLinks: SocialLink[]): boolean {
    return this.updateSettings({ socialLinks });
  }

  // --- Orders Archive ---
  addOrder(order: OrderRecord): void {
    this._orders.update((list) => [order, ...list]);
    this.persist(KEYS.orders, this._orders());
  }

  getOrderById(orderId: string): OrderRecord | undefined {
    return this._orders().find((o) => o.id === orderId);
  }

  confirmOrder(orderId: string): boolean {
    const existing = this.getOrderById(orderId);
    if (!existing || existing.status === 'completed') {
      return false;
    }
    const now = new Date().toISOString();
    this._orders.update((list) =>
      list.map((order) =>
        order.id === orderId
          ? { ...order, status: 'completed', confirmedAt: now, cancelledAt: undefined }
          : order,
      ),
    );
    this.persist(KEYS.orders, this._orders());
    return true;
  }

  cancelOrder(orderId: string): boolean {
    const existing = this.getOrderById(orderId);
    // Confirmed orders are permanently locked and cannot be cancelled
    if (!existing || existing.status === 'completed' || existing.status === 'cancelled') {
      return false;
    }
    const now = new Date().toISOString();
    this._orders.update((list) =>
      list.map((order) =>
        order.id === orderId
          ? { ...order, status: 'cancelled', cancelledAt: now }
          : order,
      ),
    );
    this.persist(KEYS.orders, this._orders());
    return true;
  }

  updateOrderStatus(orderId: string, status: OrderStatus): boolean {
    const existing = this.getOrderById(orderId);
    // Once an order is confirmed (completed), its status is locked
    if (!existing || existing.status === 'completed') {
      return false;
    }
    if (status === 'completed') {
      return this.confirmOrder(orderId);
    }
    if (status === 'cancelled') {
      return this.cancelOrder(orderId);
    }
    this._orders.update((list) =>
      list.map((order) =>
        order.id === orderId
          ? { ...order, status, confirmedAt: undefined, cancelledAt: undefined }
          : order,
      ),
    );
    this.persist(KEYS.orders, this._orders());
    return true;
  }

  deleteOrder(orderId: string): boolean {
    const existing = this.getOrderById(orderId);
    // Confirmed orders are permanently locked and cannot be deleted
    if (!existing || existing.status === 'completed') {
      return false;
    }
    this._orders.update((list) => list.filter((order) => order.id !== orderId));
    this.persist(KEYS.orders, this._orders());
    return true;
  }

  // --- Backup / Restore / Full Wipe ---
  exportBackupJson(): string {
    const payload: RestaurantBackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: this._settings(),
      categories: this._categories(),
      menuItems: this._menuItems(),
      branches: this._branches(),
      orders: this._orders(),
    };
    return JSON.stringify(payload, null, 2);
  }

  importBackupJson(rawJson: string): { ok: boolean; error?: string } {
    try {
      const parsed = JSON.parse(rawJson) as Partial<RestaurantBackupPayload>;
      if (
        !parsed.settings ||
        !Array.isArray(parsed.categories) ||
        !Array.isArray(parsed.menuItems) ||
        !Array.isArray(parsed.branches)
      ) {
        return { ok: false, error: 'صيغة ملف النسخة الاحتياطية غير صالحة.' };
      }
      this._settings.set(parsed.settings);
      this._categories.set(parsed.categories);
      this._menuItems.set(parsed.menuItems);
      this._branches.set(parsed.branches);
      this._orders.set(Array.isArray(parsed.orders) ? parsed.orders : []);

      this.persist(KEYS.settings, this._settings());
      this.persist(KEYS.categories, this._categories());
      this.persist(KEYS.menuItems, this._menuItems());
      this.persist(KEYS.branches, this._branches());
      this.persist(KEYS.orders, this._orders());

      this.syncSelectedBranch();
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر قراءة ملف JSON، تأكد من سلامة الملف.' };
    }
  }

  clearAllData(): void {
    this._settings.set(structuredClone(EMPTY_SETTINGS));
    this._categories.set([]);
    this._menuItems.set([]);
    this._branches.set([]);
    this._orders.set([]);
    this._selectedBranchId.set('');

    this.persist(KEYS.settings, this._settings());
    this.persist(KEYS.categories, []);
    this.persist(KEYS.menuItems, []);
    this.persist(KEYS.branches, []);
    this.persist(KEYS.orders, []);
    this.storage.remove(KEYS.selectedBranchId);
    this.storage.remove('cart_items');
    this.storage.remove('last_submitted_order_id');
  }

  getCategoryName(categoryId: string): string {
    return this._categories().find((c) => c.id === categoryId)?.name ?? 'غير مصنف';
  }

  getItemCountInCategory(categoryId: string): number {
    return this._menuItems().filter((i) => i.categoryId === categoryId).length;
  }

  private syncSelectedBranch(): void {
    const branches = this._branches();
    const currentId = this._selectedBranchId();
    if (branches.length === 0) {
      this._selectedBranchId.set('');
      this.storage.remove(KEYS.selectedBranchId);
      return;
    }
    if (!branches.some((b) => b.id === currentId)) {
      const primary = branches.find((b) => b.isPrimary) ?? branches[0];
      this.selectBranch(primary.id);
    }
  }

  private listenToCrossTabStorage(): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.addEventListener('storage', (event) => {
      if (!event.key || !event.key.startsWith(this.storage.prefix)) {
        return;
      }
      const shortKey = event.key.slice(this.storage.prefix.length);
      switch (shortKey) {
        case KEYS.settings:
          this._settings.set(this.loadSettings());
          break;
        case KEYS.categories:
          this._categories.set(this.loadCategories());
          break;
        case KEYS.menuItems:
          this._menuItems.set(this.loadMenuItems());
          break;
        case KEYS.branches:
          this._branches.set(this.loadBranches());
          this.syncSelectedBranch();
          break;
        case KEYS.orders:
          this._orders.set(this.loadOrders());
          break;
        case KEYS.selectedBranchId:
          this._selectedBranchId.set(this.loadSelectedBranchId());
          break;
      }
    });
  }

  private persist<T>(key: string, value: T): boolean {
    return this.storage.set(key, value);
  }

  private loadSettings(): RestaurantSettings {
    return this.storage.get<RestaurantSettings>(KEYS.settings, structuredClone(EMPTY_SETTINGS));
  }

  private loadCategories(): Category[] {
    return this.storage.get<Category[]>(KEYS.categories, structuredClone(EMPTY_CATEGORIES));
  }

  private loadMenuItems(): MenuItem[] {
    return this.storage.get<MenuItem[]>(KEYS.menuItems, structuredClone(EMPTY_MENU_ITEMS));
  }

  private loadBranches(): Branch[] {
    return this.storage.get<Branch[]>(KEYS.branches, structuredClone(EMPTY_BRANCHES));
  }

  private loadOrders(): OrderRecord[] {
    return this.storage.get<OrderRecord[]>(KEYS.orders, []);
  }

  private loadSelectedBranchId(): string {
    return this.storage.get<string>(KEYS.selectedBranchId, '');
  }

  private generateId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }
}

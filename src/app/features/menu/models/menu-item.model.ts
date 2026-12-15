export interface MenuItemVariant {
  id: string;
  name: string;
  priceDelta: number;
}

export interface MenuItemAddon {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  isSpicy?: boolean;
  isVegetarian?: boolean;
  isNew?: boolean;
  calories?: number;
  prepTimeMinutes?: number;
  variants: MenuItemVariant[];
  addons: MenuItemAddon[];
  createdAt: string;
}

export type MenuQuickFilter = 'all' | 'featured' | 'offers' | 'spicy' | 'vegetarian';

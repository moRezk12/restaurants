import { MenuItemAddon, MenuItemVariant } from '../../menu/models/menu-item.model';

export interface CartItem {
  cartItemId: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  basePrice: number;
  quantity: number;
  selectedVariant?: MenuItemVariant;
  selectedAddons: MenuItemAddon[];
  notes?: string;
  unitPrice: number;
}

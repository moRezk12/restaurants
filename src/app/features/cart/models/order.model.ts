import { CartItem } from './cart-item.model';

export type OrderType = 'delivery' | 'pickup' | 'dine-in';

export type OrderStatus = 'new' | 'preparing' | 'completed' | 'cancelled';

export interface CustomerDetails {
  name: string;
  phone: string;
  address?: string;
  tableNumber?: string;
  notes?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  branchId: string;
  branchName: string;
  branchWhatsapp: string;
  orderType: OrderType;
  customer: CustomerDetails;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  status: OrderStatus;
  whatsappUrl: string;
  whatsappMessage: string;
  whatsappSent: boolean;
  whatsappSentAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  createdAt: string;
}

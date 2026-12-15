export interface Branch {
  id: string;
  name: string;
  city: string;
  address: string;
  landmark?: string;
  phones: string[];
  whatsappNumber: string;
  mapsUrl: string;
  latitude?: number;
  longitude?: number;
  workingHours: string;
  deliveryFee: number;
  estimatedDeliveryMinutes: number;
  hasDelivery: boolean;
  hasPickup: boolean;
  hasDineIn: boolean;
  isOpen: boolean;
  isPrimary?: boolean;
}

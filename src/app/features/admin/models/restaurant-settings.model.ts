import { SocialLink } from '../../../shared/models/social-link.model';

export interface RestaurantSettings {
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  heroImageUrl: string;
  currency: string;
  hotline: string;
  defaultWhatsappNumber: string;
  email: string;
  workingHoursSummary: string;
  announcementBanner: string;
  qrBaseUrl: string;
  socialLinks: SocialLink[];
}

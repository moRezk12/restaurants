import { RestaurantSettings } from '../../features/admin/models/restaurant-settings.model';
import { Branch } from '../../features/branches/models/branch.model';
import { Category } from '../../features/menu/models/category.model';
import { MenuItem } from '../../features/menu/models/menu-item.model';

export const EMPTY_SETTINGS: RestaurantSettings = {
  name: 'اسم مطعمك',
  englishName: 'YOUR RESTAURANT',
  tagline: 'أضف شعار مطعمك والمنيو والفروع من لوحة تحكم الأدمن',
  description: '',
  logoUrl: '',
  heroImageUrl: '',
  currency: 'ج.م',
  hotline: '',
  defaultWhatsappNumber: '',
  email: '',
  workingHoursSummary: '',
  announcementBanner: '',
  qrBaseUrl: '',
  socialLinks: [
    {
      id: 'soc-fb',
      platform: 'facebook',
      label: 'فيسبوك',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-ig',
      platform: 'instagram',
      label: 'إنستجرام',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-tt',
      platform: 'tiktok',
      label: 'تيك توك',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-wa',
      platform: 'whatsapp',
      label: 'واتساب',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-x',
      platform: 'x',
      label: 'إكس (تويتر)',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-yt',
      platform: 'youtube',
      label: 'يوتيوب',
      url: '',
      enabled: false,
    },
    {
      id: 'soc-sc',
      platform: 'snapchat',
      label: 'سناب شات',
      url: '',
      enabled: false,
    },
  ],
};

export const EMPTY_CATEGORIES: Category[] = [];
export const EMPTY_BRANCHES: Branch[] = [];
export const EMPTY_MENU_ITEMS: MenuItem[] = [];

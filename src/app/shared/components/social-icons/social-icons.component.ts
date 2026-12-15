import { Component, input } from '@angular/core';
import { SocialLink, SocialPlatform } from '../../models/social-link.model';

@Component({
  selector: 'app-social-icons',
  imports: [],
  templateUrl: './social-icons.component.html',
  styleUrl: './social-icons.component.css',
})
export class SocialIconsComponent {
  readonly links = input.required<SocialLink[]>();
  readonly variant = input<'dark' | 'light' | 'colorful'>('colorful');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly showLabels = input<boolean>(false);

  protected getButtonClasses(platform: SocialPlatform): string {
    const sizeMap = {
      sm: 'h-8.5 min-w-8.5 px-2 text-xs',
      md: 'h-10 min-w-10 px-2.5 text-sm',
      lg: 'h-11.5 min-w-11.5 px-3.5 text-sm',
    };

    const variantStyle =
      this.variant() === 'dark'
        ? 'bg-white/10 text-[#f5ede2] border border-white/15 hover:bg-spice hover:border-spice hover:text-white'
        : this.variant() === 'light'
          ? 'bg-white text-ink border border-warm-border shadow-xs hover:border-spice hover:text-spice'
          : this.getPlatformGradient(platform);

    return `inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-all duration-200 hover:-translate-y-0.5 ${sizeMap[this.size()]} ${variantStyle}`;
  }

  protected getIconSizeClass(): string {
    return this.size() === 'sm' ? 'w-4 h-4' : this.size() === 'lg' ? 'w-5.5 h-5.5' : 'w-5 h-5';
  }

  private getPlatformGradient(platform: SocialPlatform): string {
    const map: Record<SocialPlatform, string> = {
      facebook: 'bg-[#1877f2] text-white shadow-md',
      instagram: 'bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shadow-md',
      tiktok: 'bg-[#111111] text-white shadow-md',
      whatsapp: 'bg-wa text-white shadow-md',
      x: 'bg-[#1c1917] text-white shadow-md',
      youtube: 'bg-red-600 text-white shadow-md',
      snapchat: 'bg-yellow-400 text-ink shadow-md',
    };
    return map[platform];
  }
}

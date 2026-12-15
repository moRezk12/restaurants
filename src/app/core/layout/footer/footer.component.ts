import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SocialIconsComponent } from '../../../shared/components/social-icons/social-icons.component';
import { RestaurantStoreService } from '../../services/restaurant-store.service';
import { WhatsappService } from '../../services/whatsapp.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, SocialIconsComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css',
})
export class FooterComponent {
  protected readonly store = inject(RestaurantStoreService);
  protected readonly whatsapp = inject(WhatsappService);
  protected readonly currentYear = new Date().getFullYear();
}

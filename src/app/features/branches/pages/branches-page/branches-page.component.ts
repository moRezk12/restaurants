import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RestaurantStoreService } from '../../../../core/services/restaurant-store.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SocialIconsComponent } from '../../../../shared/components/social-icons/social-icons.component';
import { BranchCardComponent } from '../../components/branch-card/branch-card.component';
import { Branch } from '../../models/branch.model';

@Component({
  selector: 'app-branches-page',
  imports: [RouterLink, BranchCardComponent, SocialIconsComponent],
  templateUrl: './branches-page.component.html',
  styleUrl: './branches-page.component.css',
})
export class BranchesPageComponent {
  protected readonly store = inject(RestaurantStoreService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly selectedCity = signal<string>('all');

  protected readonly cities = computed(() => {
    const set = new Set(this.store.branches().map((b) => b.city).filter(Boolean));
    return Array.from(set);
  });

  protected readonly filteredBranches = computed(() => {
    const city = this.selectedCity();
    if (city === 'all') {
      return this.store.branches();
    }
    return this.store.branches().filter((b) => b.city === city);
  });

  onOrderFromBranch(branch: Branch): void {
    this.store.selectBranch(branch.id);
    this.toast.success(`تم اختيار ${branch.name} للطلب عبر واتساب الفرع.`);
    this.router.navigate(['/menu']);
  }
}

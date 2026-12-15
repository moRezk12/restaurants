import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WhatsappService } from '../../../../core/services/whatsapp.service';
import { Branch } from '../../models/branch.model';

@Component({
  selector: 'app-branch-card',
  imports: [RouterLink],
  templateUrl: './branch-card.component.html',
  styleUrl: './branch-card.component.css',
})
export class BranchCardComponent {
  protected readonly whatsapp = inject(WhatsappService);

  readonly branch = input.required<Branch>();
  readonly isSelected = input<boolean>(false);
  readonly currency = input<string>('ج.م');

  readonly selectBranch = output<Branch>();
}

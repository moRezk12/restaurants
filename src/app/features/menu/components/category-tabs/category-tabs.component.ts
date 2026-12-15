import {
  AfterViewInit,
  Component,
  effect,
  ElementRef,
  HostListener,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Category } from '../../models/category.model';

@Component({
  selector: 'app-category-tabs',
  imports: [],
  templateUrl: './category-tabs.component.html',
  styleUrl: './category-tabs.component.css',
})
export class CategoryTabsComponent implements AfterViewInit {
  readonly categories = input.required<Category[]>();
  readonly selectedCategoryId = input.required<string>();
  readonly totalItemsCount = input<number>(0);
  readonly itemCountByCategory = input<Record<string, number>>({});
  readonly selectCategory = output<string>();

  private readonly scrollerRef = viewChild<ElementRef<HTMLDivElement>>('scroller');

  protected readonly hasOverflow = signal(false);
  protected readonly canScrollRight = signal(false);
  protected readonly canScrollLeft = signal(false);

  constructor() {
    effect(() => {
      this.categories();
      setTimeout(() => this.updateScrollIndicators(), 40);
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.updateScrollIndicators(), 40);
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateScrollIndicators();
  }

  getCount(categoryId: string): number {
    return this.itemCountByCategory()[categoryId] ?? 0;
  }

  onScroll(): void {
    this.updateScrollIndicators();
  }

  scrollTabs(direction: 'left' | 'right'): void {
    const el = this.scrollerRef()?.nativeElement;
    if (!el) {
      return;
    }
    const offset = direction === 'left' ? -240 : 240;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  }

  private updateScrollIndicators(): void {
    const el = this.scrollerRef()?.nativeElement;
    if (!el) {
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) {
      this.hasOverflow.set(false);
      this.canScrollLeft.set(false);
      this.canScrollRight.set(false);
      return;
    }

    this.hasOverflow.set(true);
    // In RTL containers, scrollLeft is typically 0 at the right edge and negative moving left
    const absScroll = Math.abs(el.scrollLeft);
    this.canScrollRight.set(absScroll > 6);
    this.canScrollLeft.set(absScroll < maxScroll - 6);
  }
}

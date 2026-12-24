import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import {
  PACKAGE_CATEGORY_FILTERS,
  PackageCategorySlug,
  PackagesService,
  TourPackage,
} from '../../../core/services/packages.service';
import { SiteFooterComponent } from '../../../shared/components/site-footer/site-footer.component';

export type TourPackagesMode = 'full' | 'featured';

@Component({
  selector: 'app-tour-packages',
  standalone: true,
  imports: [CommonModule, RouterLink, SiteFooterComponent],
  templateUrl: './tour-packages.component.html',
  styleUrl: './tour-packages.component.css',
})
export class TourPackagesComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren('packageCard') private packageCards?: QueryList<ElementRef<HTMLElement>>;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly packagesService = inject(PackagesService);

  private observer?: IntersectionObserver;
  private hasInitializedView = false;

  readonly mode = input<TourPackagesMode>('full');
  readonly limit = input<number | null>(null);
  readonly showControls = input<boolean>(true);
  readonly selectedCategory = input<PackageCategorySlug | null>(null);

  readonly categories = PACKAGE_CATEGORY_FILTERS;
  readonly loading = this.packagesService.loading;
  readonly refreshKey = signal<number>(0);

  private readonly queryState = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => ({
        category: this.normalizeCategory(params.get('category')),
        q: (params.get('q') ?? '').trim().toLowerCase(),
      }))
    ),
    { initialValue: { category: 'all' as PackageCategorySlug, q: '' } }
  );

  readonly activeCategory = computed<PackageCategorySlug>(() => {
    const external = this.selectedCategory();
    return external !== null ? external : this.queryState().category;
  });

  readonly searchQuery = computed<string>(() => this.queryState().q);

  readonly filteredPackages = computed<TourPackage[]>(() => {
    const category = this.activeCategory();
    const query = this.searchQuery();
    const baseList =
      this.mode() === 'featured'
        ? this.packagesService.featuredPackages()
        : this.packagesService.activePackages();

    const matches = baseList.filter((pkg) => {
      const matchesCategory =
        category === 'all' ||
        pkg.category === category ||
        pkg.tags.includes(category) ||
        (category === '1-day' && pkg.duration.toLowerCase().startsWith('1 day'));

      const matchesQuery =
        !query ||
        pkg.title.toLowerCase().includes(query) ||
        pkg.subtitle.toLowerCase().includes(query) ||
        pkg.categoryLabel.toLowerCase().includes(query);

      return matchesCategory && matchesQuery;
    });

    const max = this.limit();
    return max !== null && max > 0 ? matches.slice(0, max) : matches;
  });

  readonly activeCategoryLabel = computed<string>(() => {
    if (this.mode() === 'featured') {
      return 'Popular Tours & Packages';
    }
    const found = this.categories.find((c) => c.slug === this.activeCategory());
    return found?.label ?? 'All Tours';
  });

  constructor() {
    effect(() => {
      this.activeCategory();
      this.searchQuery();
      this.selectedCategory();

      if (!this.hasInitializedView) return;
      this.refreshKey.update((n) => n + 1);
      queueMicrotask(() => this.observeCards(true));
    });
  }

  ngOnInit(): void {
    this.packagesService.loadPackages().subscribe();
  }

  ngAfterViewInit(): void {
    this.hasInitializedView = true;
    this.observeCards(false);

    this.packageCards?.changes.subscribe(() => {
      this.observeCards(false);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  selectCategory(slug: PackageCategorySlug): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        category: slug === 'all' ? null : slug,
        q: this.searchQuery() || null,
      },
      queryParamsHandling: 'merge',
    });
  }

  onSearchInput(value: string): void {
    const cleaned = value.trim();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        category: this.activeCategory() === 'all' ? null : this.activeCategory(),
        q: cleaned || null,
      },
      queryParamsHandling: 'merge',
    });
  }

  clearFilters(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
    });
  }

  formatPhp(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  private observeCards(forceReveal: boolean): void {
    this.observer?.disconnect();
    const cards = this.packageCards?.map((ref) => ref.nativeElement) ?? [];
    if (!cards.length) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (forceReveal || prefersReduced || typeof IntersectionObserver === 'undefined') {
      cards.forEach((card) => {
        card.classList.remove('card-refresh');
        void card.offsetWidth;
        card.classList.add('reveal', 'card-refresh');
      });
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal', 'card-refresh');
            this.observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px 40px 0px' }
    );

    cards.forEach((card) => {
      card.classList.remove('card-refresh');
      this.observer?.observe(card);
    });
  }

  private normalizeCategory(raw: string | null): PackageCategorySlug {
    const value = (raw ?? 'all').toLowerCase().trim();
    const allowed: PackageCategorySlug[] = [
      'all',
      'cebu',
      'cebu-bohol',
      'bohol',
      '1-day',
      'badian',
      'moalboal',
    ];
    return allowed.includes(value as PackageCategorySlug)
      ? (value as PackageCategorySlug)
      : 'all';
  }
}
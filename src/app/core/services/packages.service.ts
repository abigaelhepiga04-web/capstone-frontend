import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export type PackageCategorySlug =
  | 'all'
  | 'cebu'
  | 'cebu-bohol'
  | 'bohol'
  | '1-day'
  | 'badian'
  | 'moalboal';

export type PackageBadgeVariant = 'gold' | 'new' | 'blue';

export interface PackageBadge {
  text: string;
  variant: PackageBadgeVariant;
}

export interface TourPackage {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: Exclude<PackageCategorySlug, 'all'>;
  categoryLabel: string;
  tags: PackageCategorySlug[];
  duration: string;
  capacity: string;
  highlights?: string[];
  pricePhp: number;
  priceUnit: string;
  image: string;
  isActive: boolean;
  isFeatured: boolean;
  badge?: PackageBadge;
}

export interface CategoryFilterOption {
  slug: PackageCategorySlug;
  label: string;
  icon?: string;
}

export interface UpsertTourPackagePayload {
  title: string;
  subtitle: string;
  category: Exclude<PackageCategorySlug, 'all'>;
  categoryLabel?: string;
  tags?: PackageCategorySlug[];
  duration: string;
  capacity: string;
  highlights?: string[];
  pricePhp: number;
  priceUnit?: string;
  image: string;
  isActive?: boolean;
  isFeatured?: boolean;
  badge?: PackageBadge | null;
}

interface PackageListEnvelope {
  data?: TourPackage[];
  packages?: TourPackage[];
}

interface PackageItemEnvelope {
  data?: TourPackage;
  package?: TourPackage;
}

export const PACKAGE_CATEGORY_FILTERS: CategoryFilterOption[] = [
  { slug: 'all', label: 'All Tours' },
  { slug: 'cebu', label: 'Cebu Tours', icon: 'fa-solid fa-location-dot' },
  { slug: 'cebu-bohol', label: 'Cebu-Bohol Tours', icon: 'fa-solid fa-location-dot' },
  { slug: 'bohol', label: 'Bohol Tours', icon: 'fa-solid fa-location-dot' },
  { slug: '1-day', label: '1 DAY Tours', icon: 'fa-solid fa-location-dot' },
  { slug: 'badian', label: 'Badian Tours', icon: 'fa-solid fa-location-dot' },
  { slug: 'moalboal', label: 'Moalboal Tours', icon: 'fa-solid fa-location-dot' },
];

const SEED_PACKAGES: TourPackage[] = [
  {
    id: '4d3n-cebu-bohol',
    slug: '4d3n-cebu-bohol',
    title: '4D3N Cebu - Bohol Tour',
    category: 'cebu-bohol',
    categoryLabel: 'CEBU-BOHOL TOUR',
    tags: ['all', 'cebu-bohol'],
    duration: '4 Days / 3 Nights',
    capacity: 'Up to 11 pax',
    subtitle: 'Explore the beaches, waterfalls, and famous attractions of Cebu and Bohol.',
    pricePhp: 7598,
    priceUnit: '/ person',
    image: 'assets/images/tours/kawasan.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'Popular', variant: 'gold' },
  },
  {
    id: '3d2n-cebu-bohol',
    slug: '3d2n-cebu-bohol',
    title: '3D2N Cebu-Bohol Tour',
    category: 'cebu-bohol',
    categoryLabel: 'CEBU-BOHOL TOUR',
    tags: ['all', 'cebu-bohol'],
    duration: '3 Days / 2 Nights',
    capacity: 'Up to 11 pax',
    subtitle: 'Explore the beaches, waterfalls, and famous attractions of Cebu and Bohol.',
    pricePhp: 7598,
    priceUnit: '/ person',
    image: 'assets/images/tours/10k.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'Popular', variant: 'gold' },
  },
  {
    id: '2d1n-cebu-bohol',
    slug: '2d1n-cebu-bohol',
    title: '2D1N Cebu - Bohol Tour',
    category: 'cebu-bohol',
    categoryLabel: 'CEBU-BOHOL TOUR',
    tags: ['all', 'cebu-bohol'],
    duration: '2 Days / 1 Night',
    capacity: 'Up to 11 pax',
    subtitle: 'Explore the beaches, waterfalls, and famous attractions of Cebu and Bohol.',
    pricePhp: 7598,
    priceUnit: '/ person',
    image: 'assets/images/tours/10k.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'Popular', variant: 'gold' },
  },
  {
    id: '5d4n-bantayan',
    slug: '5d4n-cebu-bantayan',
    title: '5D4N Cebu - Bantayan Tour',
    category: 'cebu',
    categoryLabel: 'CEBU TOUR',
    tags: ['all', 'cebu'],
    duration: '5 Days / 4 Nights',
    capacity: 'Up to 11 pax',
    subtitle: 'Explore the beaches, waterfalls, and famous attractions of Cebu.',
    pricePhp: 10398,
    priceUnit: '/ person',
    image: 'assets/images/tours/10k.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'New', variant: 'new' },
  },
  {
    id: '2d1n-south-cebu',
    slug: '2d1n-south-cebu',
    title: '2D1N South Cebu Tour',
    category: 'cebu',
    categoryLabel: 'CEBU TOUR',
    tags: ['all', 'cebu'],
    duration: '2 Days / 1 Night',
    capacity: 'Up to 11 pax',
    subtitle: 'Explore the beaches, waterfalls, and famous attractions of Cebu.',
    pricePhp: 10398,
    priceUnit: '/ person',
    image: 'assets/images/tours/beach.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'New', variant: 'new' },
  },
  {
    id: '2d1n-city-oslob',
    slug: '2d1n-city-oslob',
    title: '2D1N City & Oslob Tour',
    category: 'cebu',
    categoryLabel: 'CEBU TOUR',
    tags: ['all', 'cebu'],
    duration: '2 Days / 1 Night',
    capacity: 'Up to 11 pax',
    subtitle: 'City Tour and Oslob-Simala heritage & coastal highlights.',
    highlights: ['City Tour', 'Oslob-Simala'],
    pricePhp: 10398,
    priceUnit: '/ person',
    image: 'assets/images/tours/beach.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'New', variant: 'new' },
  },
  {
    id: '2d1n-city-moalboal',
    slug: '2d1n-city-moalboal',
    title: '2D1N City + Moalboal-Badian Tour',
    category: 'cebu',
    categoryLabel: 'CEBU TOUR',
    tags: ['all', 'cebu', 'badian', 'moalboal'],
    duration: '2 Days / 1 Night',
    capacity: 'Up to 11 pax',
    subtitle: 'City Tour paired with Moalboal-Badian waterfalls and marine spots.',
    highlights: ['City Tour', 'Moalboal-Badian'],
    pricePhp: 10398,
    priceUnit: '/ person',
    image: 'assets/images/tours/beach.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'New', variant: 'new' },
  },
  {
    id: '2d1n-bantayan',
    slug: '2d1n-bantayan',
    title: '2D1N Bantayan Tour',
    category: 'cebu',
    categoryLabel: 'CEBU TOUR',
    tags: ['all', 'cebu'],
    duration: '2 Days / 1 Night',
    capacity: 'Up to 11 pax',
    subtitle: 'Bantayan Land tour and Bantayan Island Hopping.',
    highlights: ['Bantayan Land', 'Bantayan Island Hopping'],
    pricePhp: 10398,
    priceUnit: '/ person',
    image: 'assets/images/tours/beach.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'New', variant: 'new' },
  },
  {
    id: '3d2n-bohol',
    slug: '3d2n-bohol',
    title: '3D2N Bohol Tour',
    category: 'bohol',
    categoryLabel: 'BOHOL TOUR',
    tags: ['all', 'bohol'],
    duration: '3 Days / 2 Nights',
    capacity: 'Up to 11 pax',
    subtitle: 'Bohol Countryside City, Island Hopping, and Panglao.',
    highlights: ['Bohol Countryside City', 'Island Hopping', 'Panglao'],
    pricePhp: 10398,
    priceUnit: '/ person',
    image: 'assets/images/tours/beach.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'New', variant: 'new' },
  },
  {
    id: '1d-cebu-city',
    slug: '1d-cebu-city',
    title: '1D Cebu Tour',
    category: '1-day',
    categoryLabel: '1 DAY TOUR',
    tags: ['all', '1-day', 'cebu'],
    duration: '1 Day',
    capacity: 'Up to 11 pax',
    subtitle: 'City Tour covering Cebu landmarks and viewpoints.',
    pricePhp: 10298,
    priceUnit: '/ person',
    image: 'assets/images/tours/virgin.jpg',
    isActive: true,
    isFeatured: true,
  },
  {
    id: '1d-moalboal-badian',
    slug: '1d-moalboal-badian',
    title: '1D Cebu Tour',
    category: '1-day',
    categoryLabel: '1 DAY TOUR',
    tags: ['all', '1-day', 'cebu', 'badian', 'moalboal'],
    duration: '1 Day',
    capacity: 'Up to 11 pax',
    subtitle: 'Moalboal-Badian Tour with canyoneering and sardine run.',
    pricePhp: 5998,
    priceUnit: '/ person',
    image: 'assets/images/tours/whale.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'Popular', variant: 'blue' },
  },
  {
    id: '1d-oslob-simala',
    slug: '1d-oslob-simala',
    title: '1D Cebu Tour',
    category: '1-day',
    categoryLabel: '1 DAY TOUR',
    tags: ['all', '1-day', 'cebu'],
    duration: '1 Day',
    capacity: 'Up to 11 pax',
    subtitle: 'Oslob-Simala Tour with whale shark watching and shrine stop.',
    pricePhp: 5998,
    priceUnit: '/ person',
    image: 'assets/images/tours/whale.jpg',
    isActive: true,
    isFeatured: true,
    badge: { text: 'Popular', variant: 'blue' },
  },
  {
    id: '1d-bohol-countryside',
    slug: '1d-bohol-countryside',
    title: '1D Bohol Tour',
    category: '1-day',
    categoryLabel: '1 DAY TOUR',
    tags: ['all', '1-day', 'bohol'],
    duration: '1 Day',
    capacity: 'Up to 11 pax',
    subtitle: 'Bohol-Countryside Tour with Chocolate Hills and river cruise.',
    pricePhp: 5098,
    priceUnit: '/ person',
    image: 'assets/images/tours/kawasan.jpg',
    isActive: true,
    isFeatured: true,
  },
];

@Injectable({ providedIn: 'root' })
export class PackagesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  private readonly packagesSignal = signal<TourPackage[]>(SEED_PACKAGES);
  private readonly loadingSignal = signal<boolean>(false);

  readonly allPackages = this.packagesSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  readonly activePackages = computed(() =>
    this.packagesSignal().filter((pkg) => pkg.isActive)
  );

  readonly featuredPackages = computed(() =>
    this.activePackages().filter((pkg) => pkg.isFeatured)
  );

  loadPackages(force = false): Observable<TourPackage[]> {
    if (this.loadingSignal() && !force) {
      return of(this.packagesSignal());
    }

    this.loadingSignal.set(true);

    return this.http
      .get<TourPackage[] | PackageListEnvelope>(`${this.baseUrl}/packages`)
      .pipe(
        map((raw) => {
          const list = this.unwrapList(raw);
          if (list.length > 0) {
            this.packagesSignal.set(list);
          }
          this.loadingSignal.set(false);
          return this.packagesSignal();
        }),
        catchError(() => {
          this.loadingSignal.set(false);
          return of(this.packagesSignal());
        })
      );
  }

  getBySlug(slug: string): TourPackage | undefined {
    const normalized = slug.trim().toLowerCase();
    return this.packagesSignal().find(
      (pkg) => pkg.slug.toLowerCase() === normalized
    );
  }

  createPackage(payload: UpsertTourPackagePayload): Observable<TourPackage> {
    const optimistic = this.buildOptimistic(payload);

    return this.http
      .post<TourPackage | PackageItemEnvelope>(`${this.baseUrl}/packages`, payload, {
        headers: this.auth.authHeaders(),
      })
      .pipe(
        map((raw) => {
          const saved = this.unwrapItem(raw) ?? optimistic;
          this.packagesSignal.update((list) => [saved, ...list]);
          return saved;
        }),
        catchError(() => {
          this.packagesSignal.update((list) => [optimistic, ...list]);
          return of(optimistic);
        })
      );
  }

  updatePackage(
    id: string,
    payload: Partial<UpsertTourPackagePayload>
  ): Observable<TourPackage | null> {
    const existing = this.packagesSignal().find((p) => p.id === id);
    if (!existing) return of(null);

    const nextBadge =
      payload.badge === null ? undefined : payload.badge ?? existing.badge;

    const optimistic = this.normalizePackage({
      ...existing,
      ...payload,
      categoryLabel:
        payload.categoryLabel ??
        (payload.category
          ? this.toCategoryLabel(payload.category)
          : existing.categoryLabel),
      badge: nextBadge,
    });

    return this.http
      .patch<TourPackage | PackageItemEnvelope>(
        `${this.baseUrl}/packages/${id}`,
        payload,
        { headers: this.auth.authHeaders() }
      )
      .pipe(
        map((raw) => {
          const saved = this.unwrapItem(raw) ?? optimistic;
          this.packagesSignal.update((list) =>
            list.map((item) => (item.id === id ? saved : item))
          );
          return saved;
        }),
        catchError(() => {
          this.packagesSignal.update((list) =>
            list.map((item) => (item.id === id ? optimistic : item))
          );
          return of(optimistic);
        })
      );
  }

  deletePackage(id: string): Observable<boolean> {
    return this.http
      .delete<void>(`${this.baseUrl}/packages/${id}`, {
        headers: this.auth.authHeaders(),
      })
      .pipe(
        map(() => {
          this.packagesSignal.update((list) => list.filter((p) => p.id !== id));
          return true;
        }),
        catchError(() => {
          this.packagesSignal.update((list) => list.filter((p) => p.id !== id));
          return of(true);
        })
      );
  }

  private buildOptimistic(payload: UpsertTourPackagePayload): TourPackage {
    const slug = payload.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return this.normalizePackage({
      id: `local-${Date.now()}`,
      slug: slug || `tour-${Date.now()}`,
      title: payload.title.trim(),
      subtitle: payload.subtitle.trim(),
      category: payload.category,
      categoryLabel:
        payload.categoryLabel ?? this.toCategoryLabel(payload.category),
      tags: payload.tags ?? ['all', payload.category],
      duration: payload.duration,
      capacity: payload.capacity,
      highlights: payload.highlights,
      pricePhp: payload.pricePhp,
      priceUnit: payload.priceUnit ?? '/ person',
      image: payload.image,
      isActive: payload.isActive ?? true,
      isFeatured: payload.isFeatured ?? false,
      badge: payload.badge ?? undefined,
    });
  }

  private normalizePackage(pkg: TourPackage): TourPackage {
    const { badge, ...rest } = pkg;
    return badge ? { ...rest, badge } : { ...rest };
  }

  private toCategoryLabel(category: Exclude<PackageCategorySlug, 'all'>): string {
    const map: Record<Exclude<PackageCategorySlug, 'all'>, string> = {
      cebu: 'CEBU TOUR',
      'cebu-bohol': 'CEBU-BOHOL TOUR',
      bohol: 'BOHOL TOUR',
      '1-day': '1 DAY TOUR',
      badian: 'BADIAN TOUR',
      moalboal: 'MOALBOAL TOUR',
    };
    return map[category];
  }

  private unwrapList(raw: TourPackage[] | PackageListEnvelope): TourPackage[] {
    if (Array.isArray(raw)) {
      return raw.map((item) => this.normalizePackage(item));
    }
    const list = raw?.data ?? raw?.packages ?? [];
    return Array.isArray(list)
      ? list.map((item) => this.normalizePackage(item))
      : [];
  }

  private unwrapItem(
    raw: TourPackage | PackageItemEnvelope | null | undefined
  ): TourPackage | null {
    if (!raw || typeof raw !== 'object') return null;
    if ('slug' in raw && 'title' in raw) {
      return this.normalizePackage(raw as TourPackage);
    }
    const env = raw as PackageItemEnvelope;
    const pkg = env.data ?? env.package ?? null;
    return pkg ? this.normalizePackage(pkg) : null;
  }
}
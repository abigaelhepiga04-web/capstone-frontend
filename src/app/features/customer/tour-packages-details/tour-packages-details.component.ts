import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  PackageCategorySlug,
  PackagesService,
  TourPackage,
} from '../../../core/services/packages.service';
import { SiteFooterComponent } from '../../../shared/components/site-footer/site-footer.component';

export interface PaxPricingTier {
  pax: number;
  label: string;
  pricePerPaxPhp: number;
}

export interface ItineraryStop {
  time?: string;
  label: string;
  note?: string;
  optionalPricePhp?: number;
  optional?: boolean;
}

export interface ItineraryDay {
  day: string;
  title: string;
  callTime?: string;
  stops: ItineraryStop[];
}

export interface PaymentPolicy {
  downpaymentPerPaxPhp: number;
  methods: string[];
  balanceTiming: string;
  refundPolicy: string;
  guarantee: string;
}

export interface PackageDetailContent {
  summary: string;
  pickupInfo: string;
  pricingTiers: PaxPricingTier[];
  soloNote: string;
  paymentPolicy: PaymentPolicy;
  itinerary: ItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  notes: string[];
}

interface BookingResponse {
  reference?: string;
  bookingReference?: string;
  data?: {
    reference?: string;
    bookingReference?: string;
  };
}

interface ReviewResponse {
  message?: string;
  status?: string;
  data?: {
    status?: string;
  };
}

const CANONICAL_4D3N_CEBU_BOHOL: PackageDetailContent = {
  summary:
    '4D3N Cebu-Bohol Tour covering City, Moalboal-Badian, Oslob-Simala, and Bohol with FREE GoPro use (plus Moalboal-only underwater camera), private transfers, and exclusive rooms with AC & own CR.',
  pickupInfo:
    'FREE Hotel or Mactan-Cebu Airport pick-up and drop-off within the tour package dates.',
  pricingTiers: [
    { pax: 2, label: '2 PAX', pricePerPaxPhp: 17128 },
    { pax: 3, label: '3 PAX', pricePerPaxPhp: 13698 },
    { pax: 4, label: '4 PAX', pricePerPaxPhp: 12698 },
    { pax: 5, label: '5 PAX', pricePerPaxPhp: 11698 },
    { pax: 6, label: '6 PAX', pricePerPaxPhp: 10698 },
    { pax: 7, label: '7 PAX', pricePerPaxPhp: 10198 },
    { pax: 8, label: '8 PAX', pricePerPaxPhp: 9698 },
    { pax: 9, label: '9 PAX', pricePerPaxPhp: 9498 },
    { pax: 10, label: '10 PAX', pricePerPaxPhp: 9198 },
  ],
  soloNote:
    'SOLO travelers: contact us for custom solo/private rate availability.',
  paymentPolicy: {
    downpaymentPerPaxPhp: 500,
    methods: ['BPI', 'GCash'],
    balanceTiming: 'Full payment on the day of tour.',
    refundPolicy: 'Downpayment (DP) is non-refundable in case you decide to cancel.',
    guarantee: 'NO HIDDEN CHARGES',
  },
  itinerary: [
    {
      day: 'Day 1',
      title: 'City Tour Package',
      callTime: '8:00 AM – 8:30 AM',
      stops: [
        { time: '9:00 AM', label: 'Sirao Garden' },
        { time: '10:00 AM', label: 'Temple of Leah' },
        { time: '11:00 AM', label: 'Taoist Temple' },
        { time: '12:00 PM', label: 'Lunch at House of Lechon', note: 'c/o guest' },
        { time: '1:00 PM', label: 'French Lavie', optional: true },
        { time: '2:00 PM', label: 'Ancestral House', optional: true },
        { time: '2:30 PM', label: 'Cebu Heritage Monument' },
        { time: '3:30 PM', label: 'Fort San Pedro' },
        { time: '4:00 PM', label: "Magellan's Cross" },
        { time: '4:30 PM', label: 'Sto. Niño Church' },
        { time: '5:00 PM', label: 'CCLEX' },
        { time: '6:00 PM', label: '10,000 Roses' },
      ],
    },
    {
      day: 'Day 2',
      title: 'Moalboal–Badian Tour',
      callTime: '4:00 AM – 5:00 AM',
      stops: [
        { time: '6:30 AM', label: 'Breakfast', note: "c/o guest's account" },
        { time: '8:00 AM', label: 'Panagsama Beach' },
        { time: '8:30 AM', label: 'Snorkeling, Coral Garden, Sea Turtle Encounter & Sardines Run' },
        { time: '11:00 AM', label: 'Kawasan Falls' },
        { time: '12:00 PM', label: 'Lunch', note: "c/o guest's account" },
        {
          time: '1:00 PM',
          label: 'Canyoneering Full Course (3–4 hrs)',
          optional: true,
          optionalPricePhp: 2100,
        },
        { time: '4:00 PM', label: 'Travel to Oslob' },
        { time: '5:00 PM', label: 'Drop-off at accommodation' },
      ],
    },
    {
      day: 'Day 3',
      title: 'Oslob, Simala Tour',
      callTime: '4:00 AM – 5:00 AM',
      stops: [
        { time: '5:00 AM', label: 'Tan-awan Sunrise' },
        { time: '6:00 AM', label: 'Swim with the Whale Shark', optional: true },
        { time: '7:00 AM', label: 'Breakfast' },
        { time: '8:00 AM', label: 'Sumilon Island' },
        { time: '11:00 AM', label: 'Tumalog Falls' },
        { time: '12:30 PM', label: 'Lunch', note: 'c/o guest' },
        { time: '1:00 PM', label: 'Oslob Cuartel Heritage' },
        { time: '1:30 PM', label: 'Oslob Church' },
        { time: '3:00 PM', label: 'Simala Church' },
        { time: '4:30 PM', label: 'Carcar (Pasalubong Area)' },
        { time: '5:00 PM', label: 'Taboan Market (Dried Fish)' },
        { time: '7:00 PM – 8:00 PM', label: 'Drop-off at hotel or airport' },
      ],
    },
    {
      day: 'Day 4',
      title: 'Bohol Tour',
      callTime: '4:00 AM – 4:30 AM',
      stops: [
        { time: '5:00 AM', label: 'Breakfast' },
        { time: '6:00 AM', label: 'Travel bound to Bohol (~2 hrs)' },
        { time: '8:00 AM', label: 'Chocolate Hills' },
        { time: '10:00 AM', label: 'Butterfly Garden & Python' },
        { time: '11:00 AM', label: 'Tarsier Sanctuary' },
        {
          time: '12:00 PM',
          label: 'Loboc Floating Restaurant',
          optional: true,
          optionalPricePhp: 1000,
        },
        { time: '2:00 PM', label: 'Loboc Church' },
        { time: '3:00 PM', label: 'Manmade Forest' },
        { time: '4:00 PM', label: 'Mirror of the World / Bohollywood', optional: true },
        { time: '5:30 PM', label: 'Return to Cebu (~7:00 PM arrival)' },
      ],
    },
  ],
  inclusions: [
    'FREE use of GoPro',
    'FREE use of Underwater Camera (Moalboal only)',
    'Accommodation: exclusive rooms with AC & own CR (not shared with other guests)',
    'Transportation (Van, Car, and Ferry)',
    'Gears: snorkeling gear & life vest',
    'Guide fees, environmental fees, municipal fees & entrance fees',
    "Driver's fee & fuel included",
    'FREE Hotel / Airport pick-up and drop-off within tour package dates',
  ],
  exclusions: [
    'Airfare',
    'Food / Meals (unless stated as included)',
    'Optional activities (e.g., Canyoneering ₱2,100/pax, Loboc Floating Restaurant ₱1,000/pax)',
  ],
  notes: [
    'Exact stop order may adjust for weather, ferry schedules, or crowd caps.',
    'Any edits saved by Staff or Admin in the package catalog automatically reflect here once synced.',
  ],
};

@Component({
  selector: 'app-tour-packages-details',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SiteFooterComponent],
  templateUrl: './tour-packages-details.component.html',
  styleUrl: './tour-packages-details.component.css',
})
export class TourPackagesDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly packagesService = inject(PackagesService);

  private readonly slug = signal<string>('');
  readonly fallbackImage = 'assets/images/tours/beach.jpg';
  readonly minTravelDate = this.getTomorrowIsoDate();
  readonly stars = [1, 2, 3, 4, 5];

  readonly submitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly hoveredRating = signal<number>(0);
  readonly submittingReview = signal<boolean>(false);
  readonly reviewSuccess = signal<string | null>(null);
  readonly reviewError = signal<string | null>(null);

  readonly pkg = computed<TourPackage | undefined>(() =>
    this.packagesService.getBySlug(this.slug())
  );

  readonly breadcrumbCategoryParam = computed<PackageCategorySlug | null>(() => {
    const cat = this.pkg()?.category;
    return cat ?? null;
  });

  readonly detailContent = computed<PackageDetailContent>(() => {
    const current = this.pkg();
    if (!current) {
      return CANONICAL_4D3N_CEBU_BOHOL;
    }

    const extended = current as TourPackage & Partial<PackageDetailContent>;
    const isCanonical = current.slug === '4d3n-cebu-bohol';

    return {
      summary: extended.summary ?? (isCanonical ? CANONICAL_4D3N_CEBU_BOHOL.summary : current.subtitle),
      pickupInfo: extended.pickupInfo ?? CANONICAL_4D3N_CEBU_BOHOL.pickupInfo,
      pricingTiers: extended.pricingTiers?.length
        ? extended.pricingTiers
        : isCanonical
          ? CANONICAL_4D3N_CEBU_BOHOL.pricingTiers
          : [],
      soloNote: extended.soloNote ?? CANONICAL_4D3N_CEBU_BOHOL.soloNote,
      paymentPolicy: extended.paymentPolicy ?? CANONICAL_4D3N_CEBU_BOHOL.paymentPolicy,
      itinerary: extended.itinerary?.length
        ? extended.itinerary
        : isCanonical
          ? CANONICAL_4D3N_CEBU_BOHOL.itinerary
          : [
              {
                day: 'Day 1',
                title: current.title,
                stops: (current.highlights ?? []).map((label) => ({ label })),
              },
            ],
      inclusions: extended.inclusions?.length
        ? extended.inclusions
        : CANONICAL_4D3N_CEBU_BOHOL.inclusions,
      exclusions: extended.exclusions?.length
        ? extended.exclusions
        : CANONICAL_4D3N_CEBU_BOHOL.exclusions,
      notes: extended.notes?.length ? extended.notes : CANONICAL_4D3N_CEBU_BOHOL.notes,
    };
  });

  readonly maxGuests = computed<number>(() => {
    const tiers = this.detailContent().pricingTiers;
    if (tiers.length) {
      return Math.max(...tiers.map((t) => t.pax));
    }
    const capacity = this.pkg()?.capacity ?? '';
    const match = capacity.match(/(\d+)\s*pax/i);
    const parsed = match ? Number(match[1]) : 11;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 11;
  });

  readonly guests = signal<number>(2);

  readonly activeRatePerPax = computed<number>(() => {
    const current = this.pkg();
    if (!current) return 0;

    const count = this.guests();
    const tiers = this.detailContent().pricingTiers;
    if (!tiers.length) {
      return current.pricePhp;
    }

    const exact = tiers.find((t) => t.pax === count);
    if (exact) return exact.pricePerPaxPhp;

    const sorted = [...tiers].sort((a, b) => a.pax - b.pax);
    if (count < sorted[0].pax) return sorted[0].pricePerPaxPhp;
    return sorted[sorted.length - 1].pricePerPaxPhp;
  });

  readonly estimatedTotal = computed<number>(
    () => this.activeRatePerPax() * this.guests()
  );

  readonly downpaymentTotal = computed<number>(
    () => this.detailContent().paymentPolicy.downpaymentPerPaxPhp * this.guests()
  );

  readonly balanceOnTourDay = computed<number>(
    () => Math.max(0, this.estimatedTotal() - this.downpaymentTotal())
  );

  readonly bookingForm = this.fb.nonNullable.group({
    travelDate: [this.minTravelDate, Validators.required],
    guests: [2, [Validators.required, Validators.min(2), Validators.max(10)]],
    paymentMethod: ['GCash' as 'GCash' | 'BPI', Validators.required],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.minLength(7)]],
    pickupNotes: [''],
  });

  readonly reviewForm = this.fb.nonNullable.group({
    rating: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
    bookingNumber: ['', [Validators.required, Validators.minLength(4)]],
    comment: ['', [Validators.required, Validators.minLength(10)]],
  });

  ngOnInit(): void {
    this.packagesService.loadPackages().subscribe();

    this.route.paramMap.subscribe((params) => {
      const nextSlug = (params.get('slug') ?? '').trim();
      this.slug.set(nextSlug);
      this.errorMessage.set(null);
      this.reviewSuccess.set(null);
      this.reviewError.set(null);

      const tiers = this.detailContent().pricingTiers;
      const minPax = tiers.length ? Math.min(...tiers.map((t) => t.pax)) : 1;
      const maxPax = this.maxGuests();

      this.bookingForm.controls.guests.setValidators([
        Validators.required,
        Validators.min(minPax),
        Validators.max(maxPax),
      ]);

      const clamped = Math.max(minPax, Math.min(maxPax, this.bookingForm.controls.guests.value));
      this.bookingForm.controls.guests.setValue(clamped, { emitEvent: false });
      this.guests.set(clamped);
      this.bookingForm.controls.guests.updateValueAndValidity({ emitEvent: false });
    });

    this.bookingForm.controls.guests.valueChanges.subscribe((count) => {
      const tiers = this.detailContent().pricingTiers;
      const minPax = tiers.length ? Math.min(...tiers.map((t) => t.pax)) : 1;
      const maxPax = this.maxGuests();
      const clamped = Math.max(minPax, Math.min(maxPax, Number(count) || minPax));
      this.guests.set(clamped);
    });
  }

  selectTierPax(pax: number): void {
    this.bookingForm.controls.guests.setValue(pax);
    this.guests.set(pax);
  }

  setRating(value: number): void {
    this.reviewForm.controls.rating.setValue(value);
    this.reviewForm.controls.rating.markAsTouched();
  }

  isStarFilled(star: number): boolean {
    const active = this.hoveredRating() || this.reviewForm.controls.rating.value;
    return star <= active;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && !img.src.endsWith(this.fallbackImage)) {
      img.src = this.fallbackImage;
    }
  }

  formatPhp(amount: number): string {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  submitBooking(): void {
    const currentPkg = this.pkg();
    if (!currentPkg) return;

    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const raw = this.bookingForm.getRawValue();
    const safeGuests = this.guests();

    this.submitting.set(true);
    this.errorMessage.set(null);

    const payload = {
      packageId: currentPkg.id,
      packageSlug: currentPkg.slug,
      packageTitle: currentPkg.title,
      travelDate: raw.travelDate,
      guests: safeGuests,
      paymentMethod: raw.paymentMethod,
      ratePerPaxPhp: this.activeRatePerPax(),
      downpaymentPhp: this.downpaymentTotal(),
      balanceOnTourDayPhp: this.balanceOnTourDay(),
      totalPhp: this.estimatedTotal(),
      fullName: raw.fullName.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim(),
      pickupNotes: raw.pickupNotes.trim(),
    };

    const baseUrl = environment.apiUrl.replace(/\/+$/, '');

    this.http
      .post<BookingResponse>(`${baseUrl}/bookings`, payload)
      .pipe(
        catchError(() => {
          this.submitting.set(false);
          this.errorMessage.set(
            'Unable to submit reservation right now. Please verify your connection and try again.'
          );
          return of(null);
        })
      )
      .subscribe((res) => {
        if (!res) return;
        this.submitting.set(false);
        const ref =
          res.reference ??
          res.bookingReference ??
          res.data?.reference ??
          res.data?.bookingReference ??
          `UR-${Date.now().toString().slice(-6)}`;

        this.router.navigate(['/bookings', ref], {
          state: { booking: payload, package: currentPkg },
        });
      });
  }

  submitReview(): void {
    const currentPkg = this.pkg();
    if (!currentPkg) return;

    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    const raw = this.reviewForm.getRawValue();
    const payload = {
      packageId: currentPkg.id,
      packageSlug: currentPkg.slug,
      rating: raw.rating,
      bookingNumber: raw.bookingNumber.trim().toUpperCase(),
      comment: raw.comment.trim(),
    };

    this.submittingReview.set(true);
    this.reviewSuccess.set(null);
    this.reviewError.set(null);

    const baseUrl = environment.apiUrl.replace(/\/+$/, '');

    this.http
      .post<ReviewResponse>(`${baseUrl}/reviews`, payload)
      .pipe(
        catchError(() => {
          this.submittingReview.set(false);
          this.reviewError.set(
            'Could not submit your review right now. Please double-check your booking number and try again.'
          );
          return of(null);
        })
      )
      .subscribe((res) => {
        if (!res) return;
        this.submittingReview.set(false);
        this.reviewSuccess.set(
          res.message ??
            'Thank you! Your review has been submitted and is pending moderation.'
        );
        this.reviewForm.reset({ rating: 0, bookingNumber: '', comment: '' });
        this.hoveredRating.set(0);
      });
  }

  private getTomorrowIsoDate(): string {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  }
}
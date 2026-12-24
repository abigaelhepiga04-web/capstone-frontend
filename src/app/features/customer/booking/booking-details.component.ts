import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { CheckoutApiService } from '../../../core/services/checkout-api.service';

@Component({
  selector: 'app-booking-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './booking-details.component.html',
  styleUrl: './booking-details.component.css',
})
export class BookingDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly checkoutApi = inject(CheckoutApiService);

  readonly booking = signal<Record<string, any> | null>(null);
  readonly cancelModalOpen = signal(false);
  readonly copied = signal(false);

  readonly reference = computed(
    () => this.booking()?.['booking_reference'] || this.route.snapshot.paramMap.get('reference') || 'URT-BOOKING'
  );

  readonly cancelTemplate = computed(() => {
    const b = this.booking() || {};
    return [
      "Hello, Uncle Ron's Travel and Tours. I would like to request the cancellation of my booking.",
      '',
      `Booking Number: ${this.reference()}`,
      `Lead Guest: ${b['customer_name'] || b['lead_guest'] || 'Guest'}`,
      `Tour Package: ${b['package_title'] || b['tour_package'] || 'Tour Package'}`,
      `Tour Date: ${b['tour_date'] || 'Scheduled Date'}`,
      'Reason for Cancellation: [Optional]',
      '',
      'Please let me know the cancellation procedure and whether any refund applies. Thank you.',
    ].join('\n');
  });

  ngOnInit(): void {
    const ref = this.route.snapshot.paramMap.get('reference');
    const cachedEmail = sessionStorage.getItem('ur_lookup_email');
    if (ref && cachedEmail) {
      this.checkoutApi.lookupBooking({ booking_reference: ref, customer_email: cachedEmail }).subscribe({
        next: (data) => this.booking.set(data as Record<string, any>),
        error: () => this.booking.set(null),
      });
    }
  }

  printPage(): void {
    window.print();
  }

  openCancelModal(): void {
    this.copied.set(false);
    this.cancelModalOpen.set(true);
  }

  closeCancelModal(): void {
    this.cancelModalOpen.set(false);
  }

  copyTemplate(): void {
    navigator.clipboard?.writeText(this.cancelTemplate()).then(() => {
      this.copied.set(true);
      window.setTimeout(() => this.copied.set(false), 2000);
    });
  }
}
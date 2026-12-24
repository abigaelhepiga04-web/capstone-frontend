import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  BookingSummaryResponse,
  CheckoutApiService,
  PayMongoMethod,
} from '../../../core/services/checkout-api.service';

export type CheckoutRedirectState = 'mock' | 'success' | 'cancelled' | null;

@Component({
  selector: 'app-payment-checkout',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-checkout.component.html',
  styleUrl: './payment-checkout.component.css',
})
export class PaymentCheckoutComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly checkoutApi = inject(CheckoutApiService);
  private readonly destroyRef = inject(DestroyRef);

  @Input({ required: true }) bookingId!: number;
  @Input({ required: true }) bookingReference!: string;
  @Input({ required: true }) customerEmail!: string;
  @Input() set initialBooking(value: BookingSummaryResponse | null) {
    if (value) {
      this.booking.set(value);
    }
  }

  @Output() readonly bookingUpdated = new EventEmitter<BookingSummaryResponse>();

  readonly bannerState = signal<CheckoutRedirectState>(null);
  readonly mockSessionId = signal<string | null>(null);
  readonly booking = signal<BookingSummaryResponse | null>(null);
  readonly selectedMethod = signal<PayMongoMethod>('GCash');
  readonly copied = signal(false);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const checkout = params.get('checkout');
        this.mockSessionId.set(params.get('session_id'));

        if (checkout === 'mock' || checkout === 'success' || checkout === 'cancelled') {
          this.bannerState.set(checkout);
        } else {
          this.bannerState.set(null);
        }

        if (checkout === 'mock' || checkout === 'success') {
          this.refreshBooking();
        }
      });
  }

  refreshBooking(): void {
    const email =
      (this.customerEmail || '').trim() ||
      this.checkoutApi.getSavedLookupEmail(this.bookingReference) ||
      '';

    if (!this.bookingReference || !email) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    this.checkoutApi
      .lookupBooking({
        booking_reference: this.bookingReference,
        customer_email: email,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.booking.set(data);
          this.bookingUpdated.emit(data);
        },
        error: () => this.errorMessage.set('Could not refresh booking status.'),
      });
  }

  startCheckout(): void {
    const email =
      (this.customerEmail || '').trim() ||
      this.checkoutApi.getSavedLookupEmail(this.bookingReference) ||
      '';

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.checkoutApi
      .createCheckout(this.bookingId, {
        customer_email: email,
        payment_method: this.selectedMethod(),
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (res) => {
          if (res.checkout_url) {
            window.location.assign(res.checkout_url);
          }
        },
        error: (err) => {
          const msg =
            err?.error?.error?.message ||
            err?.error?.message ||
            'Unable to start checkout session.';
          this.errorMessage.set(msg);
        },
      });
  }

  copySessionId(): void {
    const id = this.mockSessionId();
    if (!id || !navigator.clipboard) return;
    navigator.clipboard.writeText(id).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }
}
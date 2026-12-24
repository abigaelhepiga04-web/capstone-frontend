import { Component, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { CheckoutApiService } from '../../../core/services/checkout-api.service';

@Component({
  selector: 'app-site-header',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.css',
})
export class SiteHeaderComponent {
  private readonly router = inject(Router);
  private readonly checkoutApi = inject(CheckoutApiService);

  readonly lookupOpen = signal(false);
  readonly bookingReference = signal('');
  readonly customerEmail = signal('');
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  openLookupModal(): void {
    this.errorMessage.set(null);
    this.lookupOpen.set(true);
  }

  closeLookupModal(): void {
    this.lookupOpen.set(false);
    this.errorMessage.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.lookupOpen()) {
      this.closeLookupModal();
    }
  }

  submitLookup(event: Event): void {
    event.preventDefault();
    const reference = this.bookingReference().trim();
    const email = this.customerEmail().trim().toLowerCase();

    if (!reference || !email) {
      this.errorMessage.set('Please enter both booking reference and email.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.checkoutApi
      .lookupBooking({ booking_reference: reference, customer_email: email })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (booking) => {
          this.closeLookupModal();
          this.router.navigate(['/bookings', booking.booking_reference]);
        },
        error: (err) => {
          const msg =
            err?.error?.error?.message ||
            err?.error?.message ||
            'Booking not found. Check your reference and email.';
          this.errorMessage.set(msg);
        },
      });
  }
}
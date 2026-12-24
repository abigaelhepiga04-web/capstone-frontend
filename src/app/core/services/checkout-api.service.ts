import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type PayMongoMethod = 'GCash' | 'Online Banking';

export interface CreateCheckoutPayload {
  customer_email: string;
  payment_method: PayMongoMethod;
  success_url?: string;
  cancel_url?: string;
}

export interface LookupBookingPayload {
  booking_reference: string;
  customer_email: string;
}

export interface CheckoutSessionResponse {
  checkout_id: number;
  booking_id: number;
  booking_reference: string;
  provider_session_id: string;
  checkout_amount: number | string;
  payment_method: PayMongoMethod;
  checkout_url: string;
  expires_at: string | null;
}

export interface BookingSummaryResponse {
  booking_id: number;
  booking_reference: string;
  booking_status: string;
  total_amount: number | string;
  customer_email?: string;
}

interface LookupResponseEnvelope {
  data?: BookingSummaryResponse;
  booking?: BookingSummaryResponse;
}

@Injectable({ providedIn: 'root' })
export class CheckoutApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  createCheckout(
    bookingId: number,
    payload: CreateCheckoutPayload
  ): Observable<CheckoutSessionResponse> {
    return this.http.post<CheckoutSessionResponse>(
      `${this.baseUrl}/bookings/${bookingId}/checkout`,
      payload
    );
  }

  lookupBooking(payload: LookupBookingPayload): Observable<BookingSummaryResponse> {
    const normalized: LookupBookingPayload = {
      booking_reference: payload.booking_reference.trim(),
      customer_email: payload.customer_email.trim().toLowerCase(),
    };

    return this.http
      .post<BookingSummaryResponse | LookupResponseEnvelope>(
        `${this.baseUrl}/bookings/lookup`,
        normalized
      )
      .pipe(
        tap(() =>
          this.saveLookupEmail(normalized.booking_reference, normalized.customer_email)
        ),
        // Normalize if backend wraps payload under `data` or `booking`
        tap((raw) => {
          const unwrapped = this.unwrapBooking(raw);
          if (unwrapped?.booking_reference) {
            this.saveLookupEmail(unwrapped.booking_reference, normalized.customer_email);
          }
        }),
        // Map to BookingSummaryResponse
        (source$) =>
          new Observable<BookingSummaryResponse>((subscriber) => {
            const sub = source$.subscribe({
              next: (raw) => {
                const booking = this.unwrapBooking(raw);
                if (!booking) {
                  subscriber.error(new Error('Invalid lookup response shape.'));
                  return;
                }
                subscriber.next({
                  ...booking,
                  customer_email: booking.customer_email ?? normalized.customer_email,
                });
              },
              error: (err) => subscriber.error(err),
              complete: () => subscriber.complete(),
            });
            return () => sub.unsubscribe();
          })
      );
  }

  getSavedLookupEmail(reference: string): string | null {
    try {
      return sessionStorage.getItem(`urtt_lookup_email:${reference.trim()}`);
    } catch {
      return null;
    }
  }

  private saveLookupEmail(reference: string, email: string): void {
    try {
      sessionStorage.setItem(`urtt_lookup_email:${reference.trim()}`, email);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private unwrapBooking(
    raw: BookingSummaryResponse | LookupResponseEnvelope | null | undefined
  ): BookingSummaryResponse | null {
    if (!raw || typeof raw !== 'object') return null;
    if ('booking_id' in raw && 'booking_reference' in raw) {
      return raw;
    }
    const env = raw as LookupResponseEnvelope;
    if (env.data && 'booking_id' in env.data) return env.data;
    if (env.booking && 'booking_id' in env.booking) return env.booking;
    return null;
  }
}
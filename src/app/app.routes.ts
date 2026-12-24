import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/customer/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'packages',
    loadComponent: () =>
      import('./features/customer/tour-packages/tour-packages.component').then(
        (m) => m.TourPackagesComponent
      ),
  },
  {
    path: 'packages/:slug',
    loadComponent: () =>
      import(
        './features/customer/tour-packages-details/tour-packages-details.component'
      ).then((m) => m.TourPackagesDetailsComponent),
  },
  {
    path: 'bookings/:reference',
    loadComponent: () =>
      import('./features/customer/booking/booking-details.component').then(
        (m) => m.BookingDetailsComponent
      ),
  },
  {
    path: 'find-my-booking',
    loadComponent: () =>
      import('./features/customer/find-my-booking/find-my-booking.component').then(
        (m) => m.FindMyBookingComponent
      ),
  },
  {
    path: 'reviews',
    loadComponent: () =>
      import('./features/customer/reviews/reviews.component').then(
        (m) => m.ReviewsComponent
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
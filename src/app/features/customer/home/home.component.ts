import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  PACKAGE_CATEGORY_FILTERS,
  PackageCategorySlug,
} from '../../../core/services/packages.service';
import { SiteFooterComponent } from '../../../shared/components/site-footer/site-footer.component';
import { TourPackagesComponent } from '../tour-packages/tour-packages.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, TourPackagesComponent, SiteFooterComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  readonly filterPills = PACKAGE_CATEGORY_FILTERS.filter((p) =>
    ['all', 'cebu', 'cebu-bohol', 'bohol', '1-day'].includes(p.slug)
  );

  readonly activeFilter = signal<PackageCategorySlug>('all');

  readonly whyUs = [
    { number: '01', icon: 'fa-solid fa-map-location-dot', title: 'Local Cebu Experts', text: 'Born and raised in the Visayas, we know the routes, the timing, and the spots tourist maps miss.' },
    { number: '02', icon: 'fa-solid fa-route', title: 'Handpicked Itineraries', text: 'Every package is planned around real travel times so you spend your day exploring, not commuting.' },
    { number: '03', icon: 'fa-solid fa-hand-holding-dollar', title: 'Transparent Pricing', text: 'The price you see is the price you pay. No hidden fees, no last-minute add-ons.' },
    { number: '04', icon: 'fa-solid fa-people-group', title: 'Friendly, Vetted Guides', text: 'Our drivers and tour guides are trained, background-checked, and genuinely enjoy showing off home.' },
    { number: '05', icon: 'fa-solid fa-mobile-screen-button', title: 'Easy Online Booking', text: 'Reserve your tour in minutes and get instant confirmation, no back-and-forth needed.' },
    { number: '06', icon: 'fa-solid fa-shield-halved', title: 'DOT-Accredited & Insured', text: 'Travel with peace of mind through a fully accredited agency that puts your safety first.' },
  ];

  readonly testimonials = [
    { initials: 'MS', name: 'Maria Santos', tour: '4D3N Cebu - Bohol Tour', rating: 5, comment: 'Everything was well organized from pickup to the tarsier sanctuary. Our guide was super accommodating with our itinerary requests!' },
    { initials: 'KT', name: 'Kevin Tan', tour: '5D4N Cebu - Bantayan', rating: 5, comment: "Bantayan's beaches are unreal and the whole trip felt hassle-free. Booking and payment through the site was quick too." },
    { initials: 'AR', name: 'Angela Reyes', tour: '3D2N Cebu City Tour', rating: 4, comment: "Great value for a short getaway. Would've liked a bit more free time at Temple of Leah, but overall a solid trip." },
  ];

  setFilter(filter: PackageCategorySlug): void {
    this.activeFilter.set(filter);
  }
}
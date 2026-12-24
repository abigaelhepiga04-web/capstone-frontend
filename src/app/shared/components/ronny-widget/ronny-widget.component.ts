import { Component, EventEmitter, HostListener, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

type FlowKey =
  | 'find-tour'
  | 'compare-tours'
  | 'check-availability'
  | 'payment-help'
  | 'my-booking'
  | 'other-questions';

interface TourPackageRef {
  name: string;
  category: string;
  price: number;
  highlights: string;
  interests: string[];
  url: string;
}

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  html: string;
  tag?: string;
  choices?: string[];
  primaryChoice?: string;
  showDateInput?: boolean;
  comparison?: { name: string; price: string; category: string; highlights: string }[];
  recommendations?: TourPackageRef[];
  showSupport?: boolean;
  openLookupAction?: boolean;
}

@Component({
  selector: 'app-ronny-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './ronny-widget.component.html',
  styleUrl: './ronny-widget.component.css',
})
export class RonnyWidgetComponent {
  @Output() readonly openBookingLookup = new EventEmitter<void>();

  private nextId = 2;
  private activeFlow: FlowKey | null = null;
  private answers: Record<string, string> = {};
  private selectedTours: string[] = [];

  readonly isOpen = signal(false);
  readonly showScrollTop = signal(false);
  readonly draft = signal('');
  readonly dateDraft = signal('');
  readonly isThinking = signal(false);
  readonly showWelcomeGrid = signal(true);
  readonly todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

  readonly messages = signal<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      html: "<strong>Hello! 👋 I'm Ronny, your travel guide!</strong><br>I can help you explore tour packages, check availability, compare tours, and answer booking or payment questions. Choose a topic below, or type your own question anytime.",
    },
  ]);

  readonly quickCards: { key: FlowKey; title: string; subtitle: string; icon: string; tone: string }[] = [
    { key: 'find-tour', title: 'Find a Tour', subtitle: 'Get personalized recommendations', icon: 'fa-solid fa-compass', tone: 'blue' },
    { key: 'check-availability', title: 'Check Availability', subtitle: 'Explore available tour dates', icon: 'fa-solid fa-map-location-dot', tone: 'navy' },
    { key: 'payment-help', title: 'Payment Help', subtitle: 'Get payment assistance', icon: 'fa-solid fa-calendar-check', tone: 'blue' },
    { key: 'compare-tours', title: 'Compare Tours', subtitle: 'Compare package details', icon: 'fa-solid fa-scale-balanced', tone: 'gold' },
    { key: 'my-booking', title: 'My Booking', subtitle: 'Find your booking details', icon: 'fa-solid fa-ticket', tone: 'gold' },
    { key: 'other-questions', title: 'Other Questions', subtitle: 'Ask Ronny anything', icon: 'fa-solid fa-comments', tone: 'navy' },
  ];

  readonly suggestions = [
    { title: '1D Oslob-Simala Tour', price: '5,998', badge: 'Popular', image: '/assets/images/tours/whale.jpg' },
    { title: '1D Bohol Countryside', price: '5,098', badge: 'Popular', image: '/assets/images/tours/kawasan.jpg' },
    { title: '3D2N Cebu-Bohol Tour', price: '7,598', badge: 'Best Value', image: '/assets/images/tours/10k.jpg' },
  ];

  readonly packages: TourPackageRef[] = [
    { name: '1D Bohol Countryside Tour', category: 'Bohol • 1 Day', price: 5098, highlights: 'Chocolate Hills, Tarsier Sanctuary, Loboc River Cruise', interests: ['sightseeing', 'nature', 'countryside', 'bohol'], url: '/packages' },
    { name: '1D Cebu Oslob-Simala Tour', category: 'Cebu • 1 Day', price: 5998, highlights: 'Oslob Whale Shark Encounter, Tumalog Falls, Simala Shrine', interests: ['whale shark', 'oslob', 'simala', 'beach', 'cebu'], url: '/packages' },
    { name: '1D Cebu Moalboal-Badian Tour', category: 'Cebu • 1 Day', price: 5998, highlights: 'Kawasan Falls, Moalboal Sardine Run and Turtle Snorkeling', interests: ['canyoneering', 'kawasan', 'moalboal', 'badian', 'adventure'], url: '/packages' },
    { name: '4D3N Cebu - Bohol Tour', category: 'Cebu-Bohol • 4 Days / 3 Nights', price: 7598, highlights: 'Cebu City, Oslob, Simala, Bohol Countryside and Panglao', interests: ['multi-day', 'cebu', 'bohol', 'island hopping'], url: '/packages' },
    { name: '3D2N Cebu - Bohol Tour', category: 'Cebu-Bohol • 3 Days / 2 Nights', price: 7598, highlights: 'Cebu City Highlights, Oslob-Simala and Bohol Countryside', interests: ['multi-day', 'cebu', 'bohol', 'sightseeing'], url: '/packages' },
    { name: '2D1N Cebu - Bohol Tour', category: 'Cebu-Bohol • 2 Days / 1 Night', price: 7598, highlights: 'Cebu City Tour and Bohol Countryside Day Tour', interests: ['weekend', 'cebu', 'bohol'], url: '/packages' },
    { name: '1D Cebu City Tour', category: 'Cebu • 1 Day', price: 10298, highlights: 'Temple of Leah, Sirao Flower Garden, Taoist Temple', interests: ['city', 'heritage', 'sightseeing'], url: '/packages' },
    { name: '5D4N Cebu - Bantayan Tour', category: 'Cebu • 5 Days / 4 Nights', price: 10398, highlights: 'Cebu City, Moalboal-Badian, Oslob-Simala and Bantayan', interests: ['bantayan', 'beach', 'white sand'], url: '/packages' },
  ];

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.showScrollTop.set(window.scrollY > 300);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleOpen(force?: boolean): void {
    this.isOpen.update((v) => (typeof force === 'boolean' ? force : !v));
  }

  restoreWelcome(): void {
    this.activeFlow = null;
    this.answers = {};
    this.selectedTours = [];
    this.showWelcomeGrid.set(true);
  }

  beginFlow(flow: FlowKey): void {
    this.activeFlow = flow;
    this.answers = {};
    this.selectedTours = [];
    this.showWelcomeGrid.set(false);

    const labels: Record<FlowKey, string> = {
      'find-tour': 'Find a Tour',
      'compare-tours': 'Compare Tours',
      'check-availability': 'Check Availability',
      'payment-help': 'Payment Help',
      'my-booking': 'My Booking',
      'other-questions': 'Other Questions',
    };

    this.pushBot({
      tag: labels[flow],
      html: "Let's get started! Choose an option below or type your own question anytime.",
    });
    this.runStep();
  }

  handleChoice(msgId: number, value: string): void {
    this.clearChoices(msgId);
    this.pushUser(value);

    if (this.activeFlow === 'find-tour') {
      if (!this.answers['destination']) this.answers['destination'] = value;
      else if (!this.answers['budget']) this.answers['budget'] = value;
      else if (!this.answers['guests']) this.answers['guests'] = value;
      else if (!this.answers['interest']) {
        this.answers['interest'] = value;
        this.showRecommendations();
        return;
      }
      this.runStep();
      return;
    }

    if (this.activeFlow === 'compare-tours') {
      if (this.selectedTours.length === 0) {
        this.selectedTours.push(value);
        this.pushBot({
          html: 'Great. Choose the second package.',
          choices: this.packages.map((p) => p.name).filter((n) => n !== value),
        });
      } else if (this.selectedTours.length === 1) {
        this.selectedTours.push(value);
        this.pushBot({
          html: 'What would you like to compare?',
          choices: ['Price', 'Duration', 'Destinations and activities', 'Everything'],
        });
      } else {
        this.showComparison(value);
      }
      return;
    }

    if (this.activeFlow === 'check-availability') {
      if (!this.answers['package']) {
        this.answers['package'] = value;
        this.pushBot({ html: 'What is your preferred tour date?', showDateInput: true });
      } else if (!this.answers['guests']) {
        this.answers['guests'] = value;
        this.pushBot({
          html: `Thanks! Here's what you selected:<div class="ur-ai-result-note"><strong>Tour:</strong> ${this.answers['package']}<br><strong>Date:</strong> ${this.answers['date']}<br><strong>Guests:</strong> ${value}</div>Live capacity checks hook up with the backend tracker; continue to Packages to reserve.`,
        });
      }
      return;
    }

    if (this.activeFlow === 'payment-help') {
      if (!this.answers['paymentTopic']) {
        this.answers['paymentTopic'] = value;
        if (value === 'GCash payment' || value === 'PayPal payment') {
          this.pushBot({
            html: 'Select the situation that best describes your concern:',
            choices: ["I'm making a new booking", 'I already made a payment'],
          });
        } else if (value === 'Payment status') {
          this.pushBot({
            html: 'For privacy and accuracy, verify existing transactions via Find My Booking or our staff.',
            showSupport: true,
          });
        } else {
          this.pushBot({
            html: "Sorry about the payment issue. Don't share MPINs, passwords, or card details here.",
            showSupport: true,
          });
        }
      } else {
        this.pushBot({
          html:
            value === "I'm making a new booking"
              ? 'Continue through checkout on the package page; PayMongo supports GCash and Online Banking.'
              : 'Check your booking details via Find My Booking or reach out to our team.',
          showSupport: value !== "I'm making a new booking",
        });
      }
      return;
    }

    if (this.activeFlow === 'other-questions') {
      this.answerGeneral(value);
      return;
    }

    if (/compare/i.test(value)) this.beginFlow('compare-tours');
    else if (/availability/i.test(value)) this.beginFlow('check-availability');
    else if (/booking/i.test(value)) this.openBookingLookup.emit();
    else if (/contact|staff/i.test(value)) this.pushBot({ html: 'Reach our team directly:', showSupport: true });
    else this.answerGeneral(value);
  }

  submitDate(msgId: number, event: Event): void {
    event.preventDefault();
    const date = this.dateDraft().trim();
    if (!date) return;
    this.clearChoices(msgId);
    this.answers['date'] = date;
    this.pushUser(date);
    this.dateDraft.set('');
    this.pushBot({
      html: 'How many guests will be joining?',
      choices: ['1 guest', '2–4 guests', '5–8 guests', '9 or more'],
    });
  }

  sendMessage(event: Event): void {
    event.preventDefault();
    const text = this.draft().trim();
    if (!text) return;
    this.draft.set('');
    this.showWelcomeGrid.set(false);
    this.pushUser(text);

    const q = text.toLowerCase();
    this.isThinking.set(true);
    window.setTimeout(() => {
      this.isThinking.set(false);
      if (/\b(refund|cancel|reschedule|human|staff|agent)\b/.test(q)) {
        this.pushBot({
          html: "I can't modify or approve cancellations in chat, but our team can assist directly.",
          showSupport: true,
        });
      } else if (/\b(booking|reference|lookup|reservation)\b/.test(q)) {
        this.openMyBookingStep();
      } else if (/\b(payment|paid|gcash|paypal|transaction|pending)\b/.test(q)) {
        this.activeFlow = 'payment-help';
        this.pushBot({
          tag: 'PAYMENT HELP',
          html: 'For pending or failed payments, confirm via Find My Booking or contact staff.',
          showSupport: true,
        });
      } else if (/\b(compare|vs)\b/.test(q)) {
        this.beginFlow('compare-tours');
      } else if (/\b(available|availability|dates)\b/.test(q)) {
        this.beginFlow('check-availability');
      } else if (/\b(tour|budget|cheap|oslob|bohol|moalboal|bantayan)\b/.test(q)) {
        const matches = this.packages.filter((p) => q.includes(p.name.toLowerCase()) || p.interests.some((t) => q.includes(t)));
        this.pushBot({
          tag: 'TOUR RECOMMENDATIONS',
          html: matches.length ? 'Here are matching tour packages:' : 'Tell me your destination or budget and I can narrow it down.',
          recommendations: matches.slice(0, 3),
          choices: ['Compare tours', 'Check availability', 'Ask another question'],
        });
      } else {
        this.answerGeneral(text);
      }
    }, 450);
  }

  private runStep(): void {
    if (this.activeFlow === 'find-tour') {
      if (!this.answers['destination']) {
        this.pushBot({ html: 'Do you already have a destination in mind?', choices: ['Cebu', 'Bohol', 'Cebu and Bohol', "I'm open to suggestions", 'Explore all tours'] });
      } else if (!this.answers['budget']) {
        this.pushBot({ html: 'What is your estimated budget per person?', choices: ['Below ₱5,000', '₱5,000–₱7,000', '₱7,001–₱10,000', 'Above ₱10,000', 'No fixed budget'] });
      } else if (!this.answers['guests']) {
        this.pushBot({ html: 'How many guests will be joining?', choices: ['1 guest', '2–4 guests', '5–8 guests', '9 or more'] });
      } else {
        this.pushBot({ html: 'What kind of experience are you interested in?', choices: ['Adventure', 'Nature and sightseeing', 'Beach and island activities', 'Cultural experiences', 'No preference'] });
      }
    } else if (this.activeFlow === 'compare-tours') {
      this.pushBot({ html: 'Choose the first tour package to compare.', choices: this.packages.map((p) => p.name) });
    } else if (this.activeFlow === 'check-availability') {
      this.pushBot({ html: 'Which tour package are you interested in?', choices: this.packages.slice(0, 6).map((p) => p.name) });
    } else if (this.activeFlow === 'payment-help') {
      this.pushBot({ html: 'What do you need help with?', choices: ['GCash payment', 'PayPal payment', 'Payment status', 'Payment problem'] });
    } else if (this.activeFlow === 'my-booking') {
      this.openMyBookingStep();
    } else if (this.activeFlow === 'other-questions') {
      this.pushBot({ html: "What would you like to know about Uncle Ron's Travel and Tours?", choices: ['Tour inclusions', 'Promotions', 'Meeting points and schedules', 'What should I bring?', 'Booking policies'] });
    }
  }

  private openMyBookingStep(): void {
    this.pushBot({
      html: 'Open <strong>Find My Booking</strong> with your booking reference and email to view live status.',
      openLookupAction: true,
    });
  }

  private showRecommendations(): void {
    const dest = this.answers['destination'];
    const budget = this.answers['budget'];
    const maxPrice = budget === 'Below ₱5,000' ? 4999 : budget === '₱5,000–₱7,000' ? 7000 : budget === '₱7,001–₱10,000' ? 10000 : Infinity;
    let matches = this.packages.filter((t) => {
      const okDest = dest === 'Explore all tours' || dest === "I'm open to suggestions" || (dest === 'Cebu' && /Cebu/.test(t.category)) || (dest === 'Bohol' && /Bohol/.test(t.category)) || (dest === 'Cebu and Bohol' && /Cebu-Bohol/.test(t.category));
      return okDest && t.price <= maxPrice;
    });
    if (!matches.length) matches = this.packages.slice(0, 3);
    this.pushBot({
      html: 'Based on your selections, here are packages to explore:',
      recommendations: matches.slice(0, 3),
      choices: ['Compare these tours', 'Check availability', 'Ask another question'],
    });
  }

  private showComparison(criterion: string): void {
    const rows = this.selectedTours
      .map((name) => this.packages.find((p) => p.name === name))
      .filter((p): p is TourPackageRef => Boolean(p))
      .map((p) => ({ name: p.name, price: `₱${p.price.toLocaleString('en-PH')} / person`, category: p.category, highlights: p.highlights }));

    this.pushBot({
      html: `Side-by-side overview (focus: <strong>${criterion}</strong>):`,
      comparison: rows,
      choices: ['Compare tours', 'Check availability', 'Contact staff'],
    });
  }

  private answerGeneral(query: string): void {
    const q = query.toLowerCase();
    const html = /promo|discount/.test(q)
      ? 'Check our published promotions on Packages before booking.'
      : /inclusion|include/.test(q)
        ? 'Inclusions and exclusions vary by package; check the tour details page before reserving.'
        : /pickup|meeting|schedule|time/.test(q)
          ? 'Pickup times and meeting points depend on the tour and your Cebu hotel location.'
          : /bring|pack/.test(q)
            ? 'Bring swimwear, sun protection, reef-safe lotion, dry clothes, and valid ID.'
            : 'I can help recommend tours, compare itineraries, or guide you to Find My Booking and Payment Help.';
    this.pushBot({ html, choices: ['Find a tour', 'Check availability', 'Contact staff'] });
  }

  private pushBot(partial: Omit<ChatMessage, 'id' | 'sender'>): void {
    this.messages.update((list) => [...list, { id: this.nextId++, sender: 'bot', ...partial }]);
  }

  private pushUser(text: string): void {
    this.messages.update((list) => [...list, { id: this.nextId++, sender: 'user', html: text }]);
  }

  private clearChoices(msgId: number): void {
    this.messages.update((list) => list.map((m) => (m.id === msgId ? { ...m, choices: undefined, showDateInput: false } : m)));
  }
}
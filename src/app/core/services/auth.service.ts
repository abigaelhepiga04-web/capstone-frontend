import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type UserRole = 'customer' | 'staff' | 'admin';

export interface AuthUser {
  id: number | string;
  email: string;
  name?: string;
  role: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

interface AuthResponseEnvelope {
  token?: string;
  access_token?: string;
  user?: AuthUser;
  data?: {
    token?: string;
    access_token?: string;
    user?: AuthUser;
  };
}

const TOKEN_KEY = 'urtt_auth_token';
const USER_KEY = 'urtt_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  private readonly tokenSignal = signal<string | null>(this.readToken());
  private readonly userSignal = signal<AuthUser | null>(this.readUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));
  readonly role = computed<UserRole | null>(() => this.userSignal()?.role ?? null);
  readonly canManagePackages = computed(() => {
    const r = this.role();
    return r === 'staff' || r === 'admin';
  });

  login(payload: LoginPayload): Observable<AuthUser> {
    return this.http
      .post<AuthResponseEnvelope>(`${this.baseUrl}/auth/login`, {
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      })
      .pipe(
        tap((raw) => {
          const token =
            raw.token ??
            raw.access_token ??
            raw.data?.token ??
            raw.data?.access_token ??
            null;
          const user = raw.user ?? raw.data?.user ?? null;

          if (token) {
            this.writeToken(token);
            this.tokenSignal.set(token);
          }
          if (user) {
            this.writeUser(user);
            this.userSignal.set(user);
          }
        }),
        (source$) =>
          new Observable<AuthUser>((subscriber) => {
            const sub = source$.subscribe({
              next: (raw) => {
                const user = raw.user ?? raw.data?.user;
                if (!user) {
                  subscriber.error(new Error('Invalid login response shape.'));
                  return;
                }
                subscriber.next(user);
              },
              error: (err) => subscriber.error(err),
              complete: () => subscriber.complete(),
            });
            return () => sub.unsubscribe();
          })
      );
  }

  logout(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  authHeaders(): HttpHeaders {
    const t = this.tokenSignal();
    return t
      ? new HttpHeaders({ Authorization: `Bearer ${t}` })
      : new HttpHeaders();
  }

  private readToken(): string | null {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private writeToken(token: string): void {
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private readUser(): AuthUser | null {
    try {
      const raw = sessionStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }

  private writeUser(user: AuthUser): void {
    try {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
}
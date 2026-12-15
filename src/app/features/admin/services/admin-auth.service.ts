import { inject, Injectable, signal } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';
import { AdminCredentials, AdminSession } from '../models/admin-auth.model';

const CREDENTIALS_KEY = 'admin_credentials';
const SESSION_KEY = 'admin_session';

const DEFAULT_CREDENTIALS: AdminCredentials = {
  username: 'admin',
  password: '1234',
};

@Injectable({
  providedIn: 'root',
})
export class AdminAuthService {
  private readonly storage = inject(StorageService);

  private readonly _session = signal<AdminSession>(this.loadSession());
  readonly session = this._session.asReadonly();

  isAuthenticated(): boolean {
    return this._session().isAuthenticated;
  }

  getCredentials(): AdminCredentials {
    return this.storage.get<AdminCredentials>(CREDENTIALS_KEY, DEFAULT_CREDENTIALS);
  }

  login(username: string, password: string): boolean {
    const saved = this.getCredentials();
    if (
      username.trim().toLowerCase() === saved.username.trim().toLowerCase() &&
      password === saved.password
    ) {
      const nextSession: AdminSession = {
        isAuthenticated: true,
        username: saved.username,
        loggedInAt: new Date().toISOString(),
      };
      this._session.set(nextSession);
      this.storage.set(SESSION_KEY, nextSession);
      return true;
    }
    return false;
  }

  quickDemoLogin(): void {
    const saved = this.getCredentials();
    const nextSession: AdminSession = {
      isAuthenticated: true,
      username: saved.username,
      loggedInAt: new Date().toISOString(),
    };
    this._session.set(nextSession);
    this.storage.set(SESSION_KEY, nextSession);
  }

  updateCredentials(next: AdminCredentials): void {
    this.storage.set(CREDENTIALS_KEY, {
      username: next.username.trim() || DEFAULT_CREDENTIALS.username,
      password: next.password || DEFAULT_CREDENTIALS.password,
    });
  }

  logout(): void {
    const empty: AdminSession = {
      isAuthenticated: false,
      username: '',
      loggedInAt: '',
    };
    this._session.set(empty);
    this.storage.remove(SESSION_KEY);
  }

  private loadSession(): AdminSession {
    return this.storage.get<AdminSession>(SESSION_KEY, {
      isAuthenticated: false,
      username: '',
      loggedInAt: '',
    });
  }
}

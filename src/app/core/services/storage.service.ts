import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  readonly prefix = 'restaurant_app_v2_';
  private readonly legacyPrefix = 'asala_restaurant_v1_';

  constructor() {
    this.clearLegacyKeys();
  }

  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      if (!raw) {
        return fallback;
      }
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  set<T>(key: string, value: T): boolean {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(this.prefix + key);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  clearAppKeys(): void {
    this.clearByPrefix(this.prefix);
  }

  private clearLegacyKeys(): void {
    this.clearByPrefix(this.legacyPrefix);
  }

  private clearByPrefix(targetPrefix: string): void {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(targetPrefix)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

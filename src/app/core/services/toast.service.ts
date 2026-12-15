import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  text: string;
  type: ToastType;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private readonly _toasts = signal<ToastMessage[]>([]);
  readonly toasts = this._toasts.asReadonly();

  show(text: string, type: ToastType = 'info', durationMs = 3500): void {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this._toasts.update((list) => [...list, { id, text, type }]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  success(text: string, durationMs = 3200): void {
    this.show(text, 'success', durationMs);
  }

  error(text: string, durationMs = 4500): void {
    this.show(text, 'error', durationMs);
  }

  warning(text: string, durationMs = 4000): void {
    this.show(text, 'warning', durationMs);
  }

  info(text: string, durationMs = 3200): void {
    this.show(text, 'info', durationMs);
  }

  dismiss(id: string): void {
    this._toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}

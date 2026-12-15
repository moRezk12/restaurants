import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AdminAuthService } from './admin-auth.service';

describe('AdminAuthService', () => {
  let auth: AdminAuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    auth = TestBed.inject(AdminAuthService);
  });

  it('authenticates with default credentials and supports logout', () => {
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.login('admin', 'wrong')).toBe(false);
    expect(auth.login('admin', '1234')).toBe(true);
    expect(auth.isAuthenticated()).toBe(true);

    auth.logout();
    expect(auth.isAuthenticated()).toBe(false);
  });
});

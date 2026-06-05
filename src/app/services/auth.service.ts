import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { getKeycloak } from '../services/keycloak.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private keycloak = getKeycloak();
  private readonly ssoEnabledSignal = signal<boolean>(localStorage.getItem('sso_login_enabled') !== 'false');

  constructor(private router: Router) { }

  get ssoEnabled(): boolean {
    return this.ssoEnabledSignal();
  }

  setSsoEnabled(enabled: boolean): void {
    localStorage.setItem('sso_login_enabled', String(enabled));
    this.ssoEnabledSignal.set(enabled);
    if (!enabled) {
      sessionStorage.removeItem('bypass_logged_in');
    }
    // Reload the page to bootstrap Keycloak correctly based on new config state
    window.location.reload();
  }

  get isLoggedIn(): boolean {
    if (!this.ssoEnabled) {
      return sessionStorage.getItem('bypass_logged_in') === 'true';
    }
    return !!(this.keycloak.authenticated && this.keycloak.token && !this.isTokenExpired());
  }

  private isTokenExpired(): boolean {
    if (!this.ssoEnabled) return true;
    if (!this.keycloak.tokenParsed) return true;
    const expiresAt = this.keycloak.tokenParsed['exp'];
    if (!expiresAt) return true;
    return expiresAt * 1000 < Date.now();
  }

  async refreshToken(): Promise<boolean> {
    if (!this.ssoEnabled) return true;
    try {
      const refreshed = await this.keycloak.updateToken(30); // Refresh if expires in 30 seconds
      return refreshed;
    } catch (error) {
      console.error('Token refresh failed', error);
      return false;
    }
  }

  get token(): string | undefined {
    if (!this.ssoEnabled) return undefined;
    return this.keycloak.token;
  }

  get userProfile() {
    if (!this.ssoEnabled) {
      return {
        preferred_username: 'BypassUser',
        given_name: 'Bypass',
        family_name: 'User',
        email: 'bypass@example.com'
      };
    }
    return this.keycloak.tokenParsed;
  }

  login(): void {
    if (!this.ssoEnabled) {
      sessionStorage.setItem('bypass_logged_in', 'true');
      void this.router.navigate(['/dashboard']);
      return;
    }
    this.keycloak.login();
  }

  logout(): void {
    if (!this.ssoEnabled) {
      sessionStorage.removeItem('bypass_logged_in');
      void this.router.navigate(['/']);
      return;
    }
    this.keycloak.logout();
  }

  hasRole(role: string): boolean {
    if (!this.ssoEnabled) return true;
    return this.keycloak.hasRealmRole(role);
  }

  getUserRoles(): string[] {
    if (!this.ssoEnabled) {
      return ['grafana-admin']; // Allow access to admin pages by default when bypass is enabled
    }
    const token = this.token;

    if (!token) return [];

    const payload = JSON.parse(atob(token.split('.')[1]));
    console.log('Decoded token payload:', payload); // Debugging log
    // 🔥 Keycloak roles location
    return payload?.resource_access?.['grafana-dashboard']?.roles || [];
  }
}
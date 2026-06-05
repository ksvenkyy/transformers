import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  constructor(private authService: AuthService, private router: Router) { }

  get isSsoEnabled(): boolean {
    return this.authService.ssoEnabled;
  }

  ngOnInit(): void {
    if (this.authService.isLoggedIn) {
      void this.router.navigate(['/dashboard']);
    }
  }

  toggleSso(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.authService.setSsoEnabled(input.checked);
  }

  login(): void {
    this.authService.login();
  }
}


import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http-error';
import { Logo } from '../../shared/logo';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, Logo],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected email = '';
  protected password = '';
  protected readonly isSubmitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    this.isSubmitting.set(true);
    this.error.set(null);
    this.auth.login(this.email, this.password).subscribe({
      next: () => void this.router.navigate(['/']),
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        const isClient = error instanceof Error && error.message === 'CLIENT_NOT_ALLOWED';
        this.error.set(isClient ? 'Müşteri hesapları dashboard yerine tarayıcı eklentisini kullanır.' : errorMessage(error));
      },
    });
  }
}

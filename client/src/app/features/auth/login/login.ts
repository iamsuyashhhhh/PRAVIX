
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService, AuthResponse } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loading = false;
  errorMessage = '';

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  onSubmit(): void {
    if (this.loginForm.invalid || this.loading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { email, password } = this.loginForm.getRawValue();

    this.authService.login(email, password)
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (response: AuthResponse) => {
          console.log('Login response:', response);

          const destination =
            response.user.role === 'admin'
              ? '/admin/dashboard'
              : '/employee/dashboard';

          this.router.navigateByUrl(destination).then(success => {
            console.log('Navigation successful:', success);
          }).catch(error => {
            console.error('Navigation error:', error);
            this.errorMessage = 'Login successful, but navigation failed.';
          });
        },
        error: (error: HttpErrorResponse) => {
          console.error('Login error:', error);
          this.errorMessage =
            error.error?.message || 'Invalid email or password.';
        }
      });
  }
}

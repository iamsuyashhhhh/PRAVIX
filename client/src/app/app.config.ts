
import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { firstValueFrom, catchError, of } from 'rxjs';

import { routes } from './app.routes';
import { AuthService } from './core/services/auth';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    provideAppInitializer(() => {
      const authService = inject(AuthService);

      return firstValueFrom(
        authService.getMe().pipe(
          catchError(() => {
            authService.currentUser = null;
            return of(null);
          })
        )
      );
    })
  ]
};

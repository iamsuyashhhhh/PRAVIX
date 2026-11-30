import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  Subject,
  timer,
  switchMap,
  catchError,
  of,
  takeUntil,
  finalize
} from 'rxjs';

import {
  DashboardService,
  AdminDashboardData
} from '../../../core/services/dashboard';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit, OnDestroy {
  private dashboardService = inject(DashboardService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();

  dashboard: AdminDashboardData | null = null;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadAutomatically();
  }

  loadAutomatically(): void {
    timer(0, 30000)
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          if (!this.dashboard) {
            this.loading = true;
          }

          return this.dashboardService.getAdminDashboard().pipe(
            catchError(error => {
              this.errorMessage =
                error.error?.message || 'Unable to load dashboard data.';

              return of(null);
            })
          );
        })
      )
      .subscribe(response => {
        if (response) {
          this.dashboard = response.dashboard;
          this.errorMessage = '';
        }

        this.loading = false;
        this.cdr.detectChanges();
      });
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    this.dashboardService.getAdminDashboard()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {
          this.dashboard = response.dashboard;
          this.cdr.detectChanges();
        },
        error: error => {
          this.errorMessage =
            error.error?.message || 'Unable to load dashboard data.';
          this.cdr.detectChanges();
        }
      });
  }

  getCompletionPercentage(): number {
    if (!this.dashboard || this.dashboard.overview.totalTasks === 0) {
      return 0;
    }

    return Math.round(
      (this.dashboard.overview.completedTasks /
        this.dashboard.overview.totalTasks) * 100
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

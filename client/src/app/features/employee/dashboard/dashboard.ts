
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  EmployeeDashboardService,
  EmployeeDashboardData
} from '../../../core/services/employee-dashboard';

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {
  private dashboardService = inject(EmployeeDashboardService);
  private cdr = inject(ChangeDetectorRef);

  dashboard: EmployeeDashboardData | null = null;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    this.dashboardService.getEmployeeDashboard().subscribe({
      next: (response) => {
        this.dashboard = response.dashboard;
        this.loading = false;

        this.cdr.markForCheck();
      },

      error: (error) => {
        console.error('Dashboard API error:', error);

        this.errorMessage =
          error.error?.message || 'Unable to load dashboard.';

        this.loading = false;

        this.cdr.markForCheck();
      }
    });
  }

  getStatusClass(status: string): string {
    return (status || '').toLowerCase().replace(/\s+/g, '-');
  }

  formatHours(hours: number): string {
    return `${Number(hours || 0).toFixed(1)} hrs`;
  }
}

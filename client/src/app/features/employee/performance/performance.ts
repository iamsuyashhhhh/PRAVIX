
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  EmployeeDashboardService,
  EmployeeDashboardData
} from '../../../core/services/employee-dashboard';

@Component({
  selector: 'app-employee-performance',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './performance.html',
  styleUrl: './performance.scss'
})
export class Performance implements OnInit {
  private dashboardService = inject(EmployeeDashboardService);
  private cdr = inject(ChangeDetectorRef);

  dashboard: EmployeeDashboardData | null = null;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadPerformance();
  }

  loadPerformance(): void {
    this.loading = true;
    this.errorMessage = '';

    this.dashboardService.getEmployeeDashboard().subscribe({
      next: (response) => {
        this.dashboard = response.dashboard;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Performance API error:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load performance data.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  get totalProjects(): number {
    return this.dashboard?.overview.totalProjects || 0;
  }

  get totalTasks(): number {
    return this.dashboard?.overview.totalTasks || 0;
  }

  get completedTasks(): number {
    return this.dashboard?.overview.completedTasks || 0;
  }

  get pendingTasks(): number {
    return this.dashboard?.overview.pendingTasks || 0;
  }

  get inProgressTasks(): number {
    return this.dashboard?.recentTasks.filter(
      task => task.status === 'in-progress'
    ).length || 0;
  }

  get completionPercentage(): number {
    if (!this.totalTasks) {
      return 0;
    }

    return Math.round((this.completedTasks / this.totalTasks) * 100);
  }

  get totalHours(): number {
    return this.dashboard?.timeTracking.totalHours || 0;
  }

  get totalSessions(): number {
    return this.dashboard?.timeTracking.totalSessions || 0;
  }

  get projects() {
    return this.dashboard?.projects || [];
  }

  get recentTasks() {
    return this.dashboard?.recentTasks || [];
  }

  get completedRecentTasks() {
    return this.recentTasks.filter(
      task => task.status === 'completed'
    );
  }

  getStatusClass(status: string): string {
    return (status || '').toLowerCase().replace(/\s+/g, '-');
  }

  getPriorityClass(priority: string): string {
    return (priority || '').toLowerCase();
  }

  formatHours(hours: number): string {
    return `${Number(hours || 0).toFixed(2)} hrs`;
  }

  formatDate(date: string | undefined): string {
    if (!date) {
      return 'Not specified';
    }

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
}

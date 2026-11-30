
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  TimeLog,
  TimeTrackingService,
  EmployeeTimeSummary,
  ProjectCostSummary
} from '../../../core/services/time-tracking';

@Component({
  selector: 'app-admin-time-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './time-tracking.html',
  styleUrl: './time-tracking.scss'
})
export class TimeTracking implements OnInit {
  private readonly timeService = inject(TimeTrackingService);
  private readonly cdr = inject(ChangeDetectorRef);

  timeLogs: TimeLog[] = [];
  employees: EmployeeTimeSummary[] = [];
  projects: ProjectCostSummary[] = [];

  loading = true;
  errorMessage = '';
  lastUpdated: Date | null = null;

  selectedStatus = 'all';
  searchTerm = '';

  totalHours = 0;
  totalCost = 0;
  totalSessions = 0;

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    let completedRequests = 0;
    let failedRequests = false;

    const finishRequest = (): void => {
      completedRequests++;

      if (completedRequests === 3) {
        this.loading = false;
        this.lastUpdated = new Date();

        if (failedRequests) {
          this.errorMessage =
            'Some time tracking information could not be loaded.';
        }

        this.cdr.detectChanges();
      }
    };

    this.timeService.getHistory().subscribe({
      next: response => {
        this.timeLogs = response.timeLogs || [];
        finishRequest();
      },
      error: () => {
        failedRequests = true;
        finishRequest();
      }
    });

    this.timeService.getEmployeeSummary().subscribe({
      next: response => {
        this.employees = response.employees || [];
        this.totalHours = response.totalHours || 0;
        this.totalCost = response.totalCost || 0;
        this.totalSessions = response.totalSessions || 0;
        finishRequest();
      },
      error: () => {
        failedRequests = true;
        finishRequest();
      }
    });

    this.timeService.getProjectSummary().subscribe({
      next: response => {
        this.projects = response.projects || [];
        finishRequest();
      },
      error: () => {
        failedRequests = true;
        finishRequest();
      }
    });
  }

  get runningCount(): number {
    return this.timeLogs.filter(log => log.status === 'running').length;
  }

  get pausedCount(): number {
    return this.timeLogs.filter(log => log.status === 'paused').length;
  }

  get stoppedCount(): number {
    return this.timeLogs.filter(log => log.status === 'stopped').length;
  }

  get filteredLogs(): TimeLog[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.timeLogs.filter(log => {
      const matchesSearch =
        !search ||
        log.employee?.name?.toLowerCase().includes(search) ||
        log.employee?.employeeId?.toLowerCase().includes(search) ||
        log.project?.name?.toLowerCase().includes(search) ||
        log.task?.title?.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'all' ||
        log.status === this.selectedStatus;

      return Boolean(matchesSearch) && matchesStatus;
    });
  }

  formatDuration(seconds: number): string {
    const safeSeconds = Math.max(0, seconds || 0);
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);

    return `${hours}h ${minutes}m`;
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      running: 'Running',
      paused: 'Paused',
      stopped: 'Stopped'
    };

    return labels[status] || status;
  }

  refresh(): void {
    this.loadDashboard();
  }
}


import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  TimeTrackingService,
  ProjectCostSummary
} from '../../../core/services/time-tracking';

@Component({
  selector: 'app-admin-project-costs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-costs.html',
  styleUrl: './project-costs.scss'
})
export class ProjectCosts implements OnInit {
  private readonly timeService = inject(TimeTrackingService);
  private readonly cdr = inject(ChangeDetectorRef);

  projects: ProjectCostSummary[] = [];

  loading = true;
  errorMessage = '';
  lastUpdated: Date | null = null;

  totalHours = 0;
  totalCost = 0;
  totalSessions = 0;

  searchTerm = '';

  ngOnInit(): void {
    this.loadProjectCosts();
  }

  loadProjectCosts(): void {
    this.loading = true;
    this.errorMessage = '';

    this.timeService.getProjectSummary().subscribe({
      next: response => {
        this.projects = response.projects || [];
        this.totalHours = response.totalHours || 0;
        this.totalCost = response.totalCost || 0;
        this.totalSessions = response.totalSessions || 0;

        this.lastUpdated = new Date();
        this.loading = false;

        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage =
          'Unable to load project cost information. Please try again.';

        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get filteredProjects(): ProjectCostSummary[] {
    const search = this.searchTerm.trim().toLowerCase();

    if (!search) {
      return this.projects;
    }

    return this.projects.filter(project =>
      project.projectName?.toLowerCase().includes(search) ||
      project.projectId?.toLowerCase().includes(search)
    );
  }

  get averageCostPerProject(): number {
    return this.projects.length > 0
      ? this.totalCost / this.projects.length
      : 0;
  }

  formatDuration(seconds: number): string {
    const safeSeconds = Math.max(0, seconds || 0);
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);

    return `${hours}h ${minutes}m`;
  }

  refresh(): void {
    this.loadProjectCosts();
  }
}

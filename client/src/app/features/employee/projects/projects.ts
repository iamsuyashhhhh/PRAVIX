import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  Project,
  ProjectService
} from '../../../core/services/project';

@Component({
  selector: 'app-employee-projects',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './projects.html',
  styleUrl: './projects.scss'
})
export class Projects implements OnInit {
  private projectService = inject(ProjectService);
  private cdr = inject(ChangeDetectorRef);

  projects: Project[] = [];
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.loading = true;
    this.errorMessage = '';

    this.projectService.getProjects().subscribe({
      next: (response) => {
        this.projects = response.projects || [];
        this.loading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        console.error('Projects loading error:', error);

        this.errorMessage =
          error.error?.message || 'Unable to load your projects.';

        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  getStatusClass(status: string): string {
    return (status || '').toLowerCase().replace(/\s+/g, '-');
  }

  getProgress(progress: number): number {
    return Math.min(100, Math.max(0, Number(progress) || 0));
  }

  get activeProjects(): number {
  return this.projects.filter(project => project.status === 'active').length;
}

get completedProjects(): number {
  return this.projects.filter(project => project.status === 'completed').length;
}
}

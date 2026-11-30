
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition
} from '@angular/cdk/overlay';
import { Project, ProjectService } from '../../../core/services/project';
import { Employee, EmployeeService } from '../../../core/services/employee';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CdkConnectedOverlay,
    CdkOverlayOrigin
  ],
  templateUrl: './projects.html',
  styleUrl: './projects.scss'
})
export class Projects implements OnInit {
  private projectService = inject(ProjectService);
  private employeeService = inject(EmployeeService);
  private cdr = inject(ChangeDetectorRef);

  projects: Project[] = [];
  employees: Employee[] = [];
  editingProject: Project | null = null;

  loading = true;
  employeesLoading = false;
  submitting = false;
  updatingStatus = false;

  errorMessage = '';
  formError = '';
  successMessage = '';

  searchTerm = '';
  selectedStatus = 'all';

  showCreateProject = false;
  selectedEmployeeIds: string[] = [];
  openActionsId: string | null = null;
  editingProjectId: string | null = null;

  actionMenuPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 8
    },
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: -8
    },
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 8
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -8
    }
  ];

  projectForm = {
    name: '',
    description: '',
    startDate: '',
    deadline: '',
    budget: 0,
    projectManager: ''
  };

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
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to load projects.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  openCreateProject(): void {
    this.resetProjectForm();
    this.editingProjectId = null;
    this.editingProject = null;
    this.showCreateProject = true;
    this.formError = '';
    this.successMessage = '';
    this.loadEmployees();
  }

  closeCreateProject(): void {
    if (this.submitting) return;

    this.showCreateProject = false;
    this.editingProjectId = null;
    this.editingProject = null;
    this.formError = '';
    this.resetProjectForm();
  }

  loadEmployees(): void {
    this.employeesLoading = true;

    this.employeeService.getEmployees().subscribe({
      next: (response) => {
        this.employees = (response.employees || []).filter(
          (employee) =>
            employee.role === 'employee' && employee.isActive
        );

        this.employeesLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.formError =
          error.error?.message || 'Unable to load employees.';
        this.employeesLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  toggleEmployee(employeeId: string): void {
    if (this.selectedEmployeeIds.includes(employeeId)) {
      this.selectedEmployeeIds = this.selectedEmployeeIds.filter(
        (id) => id !== employeeId
      );

      if (this.projectForm.projectManager === employeeId) {
        this.projectForm.projectManager = '';
      }
    } else {
      this.selectedEmployeeIds = [
        ...this.selectedEmployeeIds,
        employeeId
      ];
    }
  }

  isEmployeeSelected(employeeId: string): boolean {
    return this.selectedEmployeeIds.includes(employeeId);
  }

  get selectedEmployees(): Employee[] {
    return this.employees.filter((employee) =>
      this.selectedEmployeeIds.includes(employee._id)
    );
  }

  resetProjectForm(): void {
    this.projectForm = {
      name: '',
      description: '',
      startDate: '',
      deadline: '',
      budget: 0,
      projectManager: ''
    };

    this.selectedEmployeeIds = [];
    this.formError = '';
  }

  submitProject(): void {
    this.formError = '';

    const {
      name,
      description,
      startDate,
      deadline,
      budget,
      projectManager
    } = this.projectForm;

    if (!name.trim() || !description.trim() || !startDate || !deadline) {
      this.formError = 'Please complete all required fields.';
      return;
    }

    if (deadline < startDate) {
      this.formError = 'Deadline cannot be before the start date.';
      return;
    }

    if (!Number.isFinite(Number(budget)) || Number(budget) < 0) {
      this.formError = 'Please enter a valid non-negative budget.';
      return;
    }

    if (
      projectManager &&
      !this.selectedEmployeeIds.includes(projectManager)
    ) {
      this.formError =
        'The project manager must be assigned to the project.';
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      startDate,
      deadline,
      budget: Number(budget),
      assignedEmployees: this.selectedEmployeeIds,
      projectManager: projectManager || null
    };

    this.submitting = true;

    const request = this.editingProjectId
      ? this.projectService.updateProject(
          this.editingProjectId,
          payload
        )
      : this.projectService.createProject(payload);

    request.subscribe({
      next: (response) => {
        const wasEditing = !!this.editingProjectId;

        this.submitting = false;
        this.showCreateProject = false;

        this.successMessage =
          response.message ||
          (wasEditing
            ? 'Project updated successfully.'
            : 'Project created successfully.');

        this.editingProjectId = null;
        this.editingProject = null;

        this.resetProjectForm();
        this.loadProjects();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.submitting = false;
        this.formError =
          error.error?.message || 'Unable to save project.';
        this.cdr.detectChanges();
      }
    });
  }

  toggleActions(projectId: string): void {
    this.openActionsId =
      this.openActionsId === projectId ? null : projectId;
  }

  closeActions(): void {
    this.openActionsId = null;
  }

  editProject(project: Project): void {
    this.closeActions();

    this.editingProjectId = project._id;
    this.editingProject = project;

    this.selectedEmployeeIds = (
      project.assignedEmployees || []
    ).map((employee: any) =>
      typeof employee === 'string'
        ? employee
        : employee._id
    );

    this.projectForm = {
      name: project.name,
      description: project.description || '',
      startDate: this.formatDate(project.startDate),
      deadline: this.formatDate(project.deadline),
      budget: project.budget,
      projectManager:
        typeof project.projectManager === 'string'
          ? project.projectManager
          : project.projectManager?._id || ''
    };

    this.showCreateProject = true;
    this.formError = '';

    this.loadEmployees();
    this.cdr.detectChanges();
  }

  formatDate(date: string): string {
    return new Date(date).toISOString().split('T')[0];
  }

  changeProjectStatus(
    project: Project,
    status: 'planning' | 'active' | 'on-hold' | 'completed'
  ): void {
    if (this.updatingStatus || project.status === status) return;

    this.closeActions();
    this.updatingStatus = true;

    this.projectService.updateProject(project._id, { status }).subscribe({
      next: (response) => {
        const updatedProject = response.project;

        this.projects = this.projects.map((item) =>
          item._id === project._id ? updatedProject : item
        );

        this.successMessage =
          response.message || 'Project status updated successfully.';

        this.updatingStatus = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to update project status.';
        this.updatingStatus = false;
        this.cdr.detectChanges();
      }
    });
  }

  deleteProject(project: Project): void {
    this.closeActions();

    window.alert(
      'Project deletion is not available yet. We need to implement a safe delete API on the backend first.'
    );
  }

  get filteredProjects(): Project[] {
    return this.projects.filter((project) => {
      const search = this.searchTerm.toLowerCase();

      const matchesSearch =
        project.name.toLowerCase().includes(search) ||
        project.projectId.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'all' ||
        project.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      planning: 'Planning',
      active: 'Active',
      'on-hold': 'On Hold',
      completed: 'Completed'
    };

    return labels[status] || status;
  }
}

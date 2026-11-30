
import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskItem, TaskService, TaskStatus, TaskPriority } from '../../../core/services/task';
import { Project, ProjectService } from '../../../core/services/project';
import { Employee, EmployeeService } from '../../../core/services/employee';

@Component({
  selector: 'app-admin-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tasks.html',
  styleUrl: './tasks.scss'
})
export class Tasks implements OnInit {
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);
  private employeeService = inject(EmployeeService);
  private cdr = inject(ChangeDetectorRef);

  tasks: TaskItem[] = [];
  projects: Project[] = [];
  employees: Employee[] = [];

  loading = true;
  submitting = false;
  updatingTaskId: string | null = null;

  errorMessage = '';
  successMessage = '';

  searchTerm = '';
  selectedStatus = 'all';
  selectedPriority = 'all';

  showCreateModal = false;

  taskForm = {
    title: '',
    description: '',
    projectId: '',
    assignedTo: '',
    priority: 'medium' as TaskPriority,
    dueDate: '',
    estimatedHours: 0
  };

  ngOnInit(): void {
    this.loadTasks();
    this.loadProjects();
    this.loadEmployees();
  }

  loadTasks(): void {
    this.loading = true;

    this.taskService.getTasks().subscribe({
      next: response => {
        this.tasks = response.tasks || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage = error.error?.message || 'Unable to load tasks.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects().subscribe({
      next: response => {
        this.projects = (response.projects || []).filter(
          project => project.status === 'active'
        );
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Unable to load projects.';
        this.cdr.detectChanges();
      }
    });
  }

  loadEmployees(): void {
    this.employeeService.getEmployees().subscribe({
      next: response => {
        this.employees = (response.employees || []).filter(
          employee => employee.role === 'employee' && employee.isActive
        );
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Unable to load employees.';
        this.cdr.detectChanges();
      }
    });
  }

  openCreateModal(): void {
    this.resetForm();
    this.showCreateModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeCreateModal(): void {
    if (this.submitting) return;

    this.showCreateModal = false;
    this.resetForm();
  }

  resetForm(): void {
    this.taskForm = {
      title: '',
      description: '',
      projectId: '',
      assignedTo: '',
      priority: 'medium',
      dueDate: '',
      estimatedHours: 0
    };
  }

  createTask(): void {
    this.errorMessage = '';

    const form = this.taskForm;

    if (!form.title.trim() || !form.projectId || !form.assignedTo) {
      this.errorMessage = 'Please complete the title, project and assignee fields.';
      return;
    }

    if (
      !Number.isFinite(Number(form.estimatedHours)) ||
      Number(form.estimatedHours) < 0
    ) {
      this.errorMessage = 'Estimated hours must be a non-negative number.';
      return;
    }

    this.submitting = true;

    this.taskService.createTask({
      title: form.title.trim(),
      description: form.description.trim(),
      projectId: form.projectId,
      assignedTo: form.assignedTo,
      priority: form.priority,
      dueDate: form.dueDate || null,
      estimatedHours: Number(form.estimatedHours)
    }).subscribe({
      next: response => {
        this.submitting = false;
        this.showCreateModal = false;
        this.successMessage = response.message || 'Task created successfully.';
        this.resetForm();
        this.loadTasks();
        this.cdr.detectChanges();
      },
      error: error => {
        this.submitting = false;
        this.errorMessage = error.error?.message || 'Unable to create task.';
        this.cdr.detectChanges();
      }
    });
  }

  updateStatus(task: TaskItem, status: TaskStatus): void {
    if (task.status === status || this.updatingTaskId) return;

    this.updatingTaskId = task._id;
    this.errorMessage = '';

    this.taskService.updateTaskStatus(task._id, status).subscribe({
      next: response => {
        this.tasks = this.tasks.map(item =>
          item._id === task._id
            ? {
                ...item,
                status: response.task.status,
                completedAt: response.task.completedAt
              }
            : item
        );

        this.successMessage = response.message || 'Task status updated.';
        this.updatingTaskId = null;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage = error.error?.message || 'Unable to update task status.';
        this.updatingTaskId = null;
        this.cdr.detectChanges();
      }
    });
  }

  get filteredTasks(): TaskItem[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.tasks.filter(task => {
      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        task.taskId.toLowerCase().includes(search) ||
        task.project?.name?.toLowerCase().includes(search) ||
        task.assignedTo?.name?.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'all' ||
        task.status === this.selectedStatus;

      const matchesPriority =
        this.selectedPriority === 'all' ||
        task.priority === this.selectedPriority;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }

  get completedCount(): number {
    return this.tasks.filter(task => task.status === 'completed').length;
  }

  get pendingCount(): number {
    return this.tasks.filter(task => task.status !== 'completed').length;
  }

  get todoCount(): number {
    return this.tasks.filter(task => task.status === 'todo').length;
  }

  get inProgressCount(): number {
    return this.tasks.filter(task => task.status === 'in-progress').length;
  }

  getPriorityLabel(priority: string): string {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      todo: 'To Do',
      'in-progress': 'In Progress',
      review: 'In Review',
      completed: 'Completed'
    };

    return labels[status] || status;
  }
}

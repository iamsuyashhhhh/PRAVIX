import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  TaskService,
  TaskItem,
  TaskStatus,
  TaskPriority
} from '../../../core/services/task';
import {
  ProjectService,
  Project
} from '../../../core/services/project';

@Component({
  selector: 'app-employee-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tasks.html',
  styleUrl: './tasks.scss'
})
export class Tasks implements OnInit {
  private taskService = inject(TaskService);
  private projectService = inject(ProjectService);
  private cdr = inject(ChangeDetectorRef);

  tasks: TaskItem[] = [];
  projects: Project[] = [];

  loading = true;
  projectsLoading = false;
  savingTask = false;

  errorMessage = '';
  successMessage = '';
  updatingTaskId: string | null = null;

  showTaskForm = false;
  editingTaskId: string | null = null;

  selectedStatus = 'all';
  selectedPriority = 'all';

  taskForm = {
    title: '',
    description: '',
    projectId: '',
    priority: 'medium' as TaskPriority,
    dueDate: '',
    estimatedHours: 0
  };

  readonly statusOptions: { label: string; value: TaskStatus }[] = [
    { label: 'To Do', value: 'todo' },
    { label: 'In Progress', value: 'in-progress' },
    { label: 'In Review', value: 'review' },
    { label: 'Completed', value: 'completed' }
  ];

  ngOnInit(): void {
    this.loadTasks();
    this.loadProjects();
  }

  loadTasks(): void {
    this.loading = true;
    this.errorMessage = '';

    this.taskService.getTasks().subscribe({
      next: (response) => {
        this.tasks = response.tasks || [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load your tasks. Please try again.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  loadProjects(): void {
    this.projectsLoading = true;

    this.projectService.getProjects().subscribe({
      next: (response) => {
        this.projects = (response.projects || []).filter(
          project => project.status === 'active'
        );
        this.projectsLoading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading projects:', error);
        this.projectsLoading = false;
        this.errorMessage =
          error.error?.message || 'Unable to load your assigned projects.';
        this.cdr.markForCheck();
      }
    });
  }

  get filteredTasks(): TaskItem[] {
    return this.tasks.filter((task) => {
      const matchesStatus =
        this.selectedStatus === 'all' ||
        task.status === this.selectedStatus;

      const matchesPriority =
        this.selectedPriority === 'all' ||
        task.priority === this.selectedPriority;

      return matchesStatus && matchesPriority;
    });
  }

  get totalTasks(): number {
    return this.tasks.length;
  }

  get completedTasks(): number {
    return this.tasks.filter(task => task.status === 'completed').length;
  }

  get pendingTasks(): number {
    return this.tasks.filter(task => task.status !== 'completed').length;
  }

  get inProgressTasks(): number {
    return this.tasks.filter(task => task.status === 'in-progress').length;
  }

  openCreateForm(): void {
    this.resetTaskForm();
    this.editingTaskId = null;
    this.showTaskForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openEditForm(task: TaskItem): void {
    this.editingTaskId = task._id;
    this.taskForm = {
      title: task.title,
      description: task.description || '',
      projectId: task.project?._id || '',
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.substring(0, 10) : '',
      estimatedHours: task.estimatedHours || 0
    };

    this.showTaskForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeTaskForm(): void {
    if (this.savingTask) {
      return;
    }

    this.showTaskForm = false;
    this.editingTaskId = null;
    this.resetTaskForm();
  }

  resetTaskForm(): void {
    this.taskForm = {
      title: '',
      description: '',
      projectId: '',
      priority: 'medium',
      dueDate: '',
      estimatedHours: 0
    };
  }

  saveTask(): void {
    const title = this.taskForm.title.trim();

    if (!title) {
      this.errorMessage = 'Please enter a task title.';
      return;
    }

    if (!this.editingTaskId && !this.taskForm.projectId) {
      this.errorMessage = 'Please select a project.';
      return;
    }

    if (
      !Number.isFinite(this.taskForm.estimatedHours) ||
      this.taskForm.estimatedHours < 0
    ) {
      this.errorMessage = 'Estimated hours must be zero or greater.';
      return;
    }

    this.savingTask = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.editingTaskId) {
      const payload = {
        title,
        description: this.taskForm.description.trim(),
        priority: this.taskForm.priority,
        dueDate: this.taskForm.dueDate || null,
        estimatedHours: Number(this.taskForm.estimatedHours)
      };

      this.taskService.updateTask(this.editingTaskId, payload).subscribe({
        next: (response) => {
          this.tasks = this.tasks.map(task =>
            task._id === this.editingTaskId ? response.task : task
          );

          this.successMessage = 'Task updated successfully.';
          this.savingTask = false;
          this.showTaskForm = false;
          this.editingTaskId = null;
          this.resetTaskForm();
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Error updating task:', error);
          this.errorMessage =
            error.error?.message || 'Unable to update task.';
          this.savingTask = false;
          this.cdr.markForCheck();
        }
      });

      return;
    }

    const payload = {
      title,
      description: this.taskForm.description.trim(),
      projectId: this.taskForm.projectId,
      priority: this.taskForm.priority,
      dueDate: this.taskForm.dueDate || null,
      estimatedHours: Number(this.taskForm.estimatedHours)
    };

    this.taskService.createTask(payload).subscribe({
      next: (response) => {
        this.tasks = [response.task, ...this.tasks];
        this.successMessage = 'Task created successfully.';
        this.savingTask = false;
        this.showTaskForm = false;
        this.resetTaskForm();
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error creating task:', error);
        this.errorMessage =
          error.error?.message || 'Unable to create task.';
        this.savingTask = false;
        this.cdr.markForCheck();
      }
    });
  }

  updateTaskStatus(task: TaskItem, newStatus: TaskStatus): void {
    if (task.status === newStatus || this.updatingTaskId !== null) {
      return;
    }

    this.updatingTaskId = task._id;
    this.errorMessage = '';
    this.successMessage = '';

    this.taskService.updateTaskStatus(task._id, newStatus).subscribe({
      next: (response) => {
        this.tasks = this.tasks.map(item =>
          item._id === task._id ? response.task : item
        );

        this.successMessage = 'Task status updated successfully.';
        this.updatingTaskId = null;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error updating task:', error);
        this.errorMessage =
          error.error?.message || 'Unable to update task status.';
        this.updatingTaskId = null;
        this.cdr.markForCheck();
      }
    });
  }

  onStatusChange(task: TaskItem, event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const newStatus = selectElement.value as TaskStatus;
    this.updateTaskStatus(task, newStatus);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'todo':
        return 'status-todo';
      case 'in-progress':
        return 'status-progress';
      case 'review':
        return 'status-review';
      case 'completed':
        return 'status-completed';
      default:
        return '';
    }
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'low':
        return 'priority-low';
      case 'medium':
        return 'priority-medium';
      case 'high':
        return 'priority-high';
      case 'urgent':
        return 'priority-urgent';
      default:
        return '';
    }
  }

  formatDate(date: string | null): string {
    if (!date) {
      return 'No due date';
    }

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  trackByTaskId(index: number, task: TaskItem): string {
    return task._id;
  }
}

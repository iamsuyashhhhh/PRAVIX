
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService, TaskItem } from '../../../core/services/task';
import {
  TimeTrackingService,
  TimeLog
} from '../../../core/services/time-tracking';

interface ActiveTimeLog extends TimeLog {
  activeSegmentStartedAt?: string | null;
  segments?: {
    startedAt: string;
    endedAt: string | null;
    durationSeconds: number;
  }[];
}

@Component({
  selector: 'app-employee-time-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './time-tracking.html',
  styleUrl: './time-tracking.scss'
})
export class TimeTracking implements OnInit, OnDestroy {
  private taskService = inject(TaskService);
  private timeTrackingService = inject(TimeTrackingService);
  private cdr = inject(ChangeDetectorRef);

  tasks: TaskItem[] = [];
  currentTimer: ActiveTimeLog | null = null;

  selectedTaskId = '';
  elapsedSeconds = 0;
  lastSessionSeconds = 0;

  loading = true;
  actionLoading = false;
  errorMessage = '';
  successMessage = '';

  private clockInterval: ReturnType<typeof setInterval> | null = null;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.loadTasks();
    this.loadCurrentTimer();
  }

  ngOnDestroy(): void {
    this.clearIntervals();
  }

  loadTasks(): void {
    this.taskService.getTasks().subscribe({
      next: (response) => {
        this.tasks = response.tasks || [];
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
        this.errorMessage =
          error.error?.message || 'Unable to load assigned tasks.';
        this.cdr.markForCheck();
      }
    });
  }

  loadCurrentTimer(): void {
    this.loading = true;

    this.timeTrackingService.getCurrentTimer().subscribe({
      next: (response) => {
        this.currentTimer = response.timeLog as ActiveTimeLog | null;
        this.loading = false;

        if (this.currentTimer) {
          this.selectedTaskId =
            typeof this.currentTimer.task === 'object' &&
            this.currentTimer.task !== null
              ? this.currentTimer.task._id || ''
              : '';

          this.updateElapsedTime();
          this.startIntervals();
        } else {
          this.elapsedSeconds = 0;
          this.clearIntervals();
        }

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading current timer:', error);
        this.loading = false;
        this.errorMessage =
          error.error?.message || 'Unable to retrieve your current timer.';
        this.cdr.markForCheck();
      }
    });
  }

  startTimer(): void {
    if (!this.selectedTaskId || this.actionLoading) {
      return;
    }

    this.actionLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.timeTrackingService.startTimer(this.selectedTaskId).subscribe({
      next: () => {
        this.actionLoading = false;
        this.successMessage = 'Timer started successfully.';
        this.loadCurrentTimer();
      },
      error: (error) => {
        console.error('Error starting timer:', error);
        this.actionLoading = false;
        this.errorMessage =
          error.error?.message || 'Unable to start the timer.';
        this.cdr.markForCheck();
      }
    });
  }

  pauseTimer(): void {
    if (this.actionLoading) {
      return;
    }

    this.performTimerAction(
      () => this.timeTrackingService.pauseTimer(),
      'Timer paused successfully.'
    );
  }

  resumeTimer(): void {
    if (this.actionLoading) {
      return;
    }

    this.performTimerAction(
      () => this.timeTrackingService.resumeTimer(),
      'Timer resumed successfully.'
    );
  }

  stopTimer(): void {
    if (this.actionLoading) {
      return;
    }

    this.actionLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.timeTrackingService.stopTimer().subscribe({
      next: (response) => {
        this.lastSessionSeconds = response.timeLog.totalSeconds;
        this.elapsedSeconds = 0;
        this.currentTimer = null;
        this.selectedTaskId = '';
        this.actionLoading = false;
        this.successMessage = 'Work session saved successfully.';
        this.clearIntervals();
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error stopping timer:', error);
        this.actionLoading = false;
        this.errorMessage =
          error.error?.message || 'Unable to stop the timer.';
        this.cdr.markForCheck();
      }
    });
  }

  private performTimerAction(
    action: () => ReturnType<TimeTrackingService['pauseTimer']>,
    successMessage: string
  ): void {
    this.actionLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    action().subscribe({
      next: () => {
        this.actionLoading = false;
        this.successMessage = successMessage;
        this.loadCurrentTimer();
      },
      error: (error) => {
        console.error('Timer action failed:', error);
        this.actionLoading = false;
        this.errorMessage =
          error.error?.message || 'Unable to update the timer.';
        this.cdr.markForCheck();
      }
    });
  }

  private updateElapsedTime(): void {
    if (!this.currentTimer) {
      this.elapsedSeconds = 0;
      return;
    }

    this.elapsedSeconds = this.currentTimer.totalSeconds || 0;

    if (this.currentTimer.status === 'running') {
      const segments = this.currentTimer.segments || [];
      const latestSegment = segments[segments.length - 1];

      const segmentStart =
        this.currentTimer.activeSegmentStartedAt ||
        latestSegment?.startedAt;

      if (segmentStart) {
        const elapsed = Math.floor(
          (Date.now() - new Date(segmentStart).getTime()) / 1000
        );

        this.elapsedSeconds += Math.max(0, elapsed);
      }
    }
  }

  private startIntervals(): void {
    this.clearIntervals();

    this.clockInterval = setInterval(() => {
      this.updateElapsedTime();
      this.cdr.markForCheck();
    }, 1000);

    if (this.currentTimer?.status === 'running') {
      this.heartbeatInterval = setInterval(() => {
        this.timeTrackingService.heartbeat().subscribe({
          error: (error) => {
            console.error('Heartbeat failed:', error);
          }
        });
      }, 60000);
    }
  }

  private clearIntervals(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  get formattedTime(): string {
    return this.formatDuration(this.elapsedSeconds);
  }

  get formattedLastSession(): string {
    return this.formatDuration(this.lastSessionSeconds);
  }

  formatDuration(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds]
      .map((value) => String(value).padStart(2, '0'))
      .join(':');
  }

  get availableTasks(): TaskItem[] {
    return this.tasks.filter((task) => task.status !== 'completed');
  }

  get timerStatus(): string {
    return this.currentTimer?.status || 'stopped';
  }

  get currentTaskName(): string {
    const task = this.currentTimer?.task;

    return typeof task === 'object' && task !== null
      ? task.title
      : 'No task selected';
  }

  get currentProjectName(): string {
    const project = this.currentTimer?.project;

    return typeof project === 'object' && project !== null
      ? project.name
      : 'No project selected';
  }
}


import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TimeLog {
  _id: string;
  employee: {
    name: string;
    email: string;
    employeeId: string;
    department?: string;
  } | null;
  project: {
    _id?: string;
    name: string;
    projectId?: string;
  } | null;
  task: {
    _id?: string;
    title: string;
    taskId?: string;
    status?: string;
  } | null;
  status: 'running' | 'paused' | 'stopped';
  isActive: boolean;
  startedAt: string;
  endedAt: string | null;
  totalSeconds: number;
  hourlyRateSnapshot: number;
  totalCost: number;
  createdAt: string;
}

export interface TimeLogsResponse {
  success: boolean;
  count: number;
  timeLogs: TimeLog[];
}

export interface TimerResponse {
  success: boolean;
  message: string;
  timeLog: TimeLog;
}

export interface CurrentTimerResponse {
  success: boolean;
  message: string;
  timeLog: TimeLog | null;
}

export interface HeartbeatResponse {
  success: boolean;
  message: string;
  lastHeartbeatAt: string;
}

export interface EmployeeTimeSummary {
  employeeId: string;
  employeeName: string;
  department?: string;
  totalSeconds: number;
  totalHours: number;
  totalCost: number;
  totalSessions: number;
}

export interface EmployeeSummaryResponse {
  success: boolean;
  employeeCount: number;
  totalHours: number;
  totalCost: number;
  totalSessions: number;
  employees: EmployeeTimeSummary[];
}

export interface ProjectCostSummary {
  projectId: string;
  projectName: string;
  totalSeconds: number;
  totalHours: number;
  totalCost: number;
  totalSessions: number;
  employeeCount: number;
}

export interface ProjectSummaryResponse {
  success: boolean;
  projectCount: number;
  totalHours: number;
  totalCost: number;
  totalSessions: number;
  projects: ProjectCostSummary[];
}

@Injectable({
  providedIn: 'root'
})
export class TimeTrackingService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5000/api/time-logs';

  getHistory(): Observable<TimeLogsResponse> {
    return this.http.get<TimeLogsResponse>(
      `${this.apiUrl}/history`,
      { withCredentials: true }
    );
  }

  getEmployeeSummary(): Observable<EmployeeSummaryResponse> {
    return this.http.get<EmployeeSummaryResponse>(
      `${this.apiUrl}/summary`,
      { withCredentials: true }
    );
  }

  getProjectSummary(): Observable<ProjectSummaryResponse> {
    return this.http.get<ProjectSummaryResponse>(
      `${this.apiUrl}/project-summary`,
      { withCredentials: true }
    );
  }

  getCurrentTimer(): Observable<CurrentTimerResponse> {
    return this.http.get<CurrentTimerResponse>(
      `${this.apiUrl}/current`,
      { withCredentials: true }
    );
  }

  startTimer(taskId: string): Observable<TimerResponse> {
    return this.http.post<TimerResponse>(
      `${this.apiUrl}/start`,
      { taskId },
      { withCredentials: true }
    );
  }

  heartbeat(): Observable<HeartbeatResponse> {
    return this.http.post<HeartbeatResponse>(
      `${this.apiUrl}/heartbeat`,
      {},
      { withCredentials: true }
    );
  }

  pauseTimer(): Observable<TimerResponse> {
    return this.http.post<TimerResponse>(
      `${this.apiUrl}/pause`,
      {},
      { withCredentials: true }
    );
  }

  resumeTimer(): Observable<TimerResponse> {
    return this.http.post<TimerResponse>(
      `${this.apiUrl}/resume`,
      {},
      { withCredentials: true }
    );
  }

  stopTimer(): Observable<TimerResponse> {
    return this.http.post<TimerResponse>(
      `${this.apiUrl}/stop`,
      {},
      { withCredentials: true }
    );
  }
}


import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EmployeeDashboardData {
  overview: {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
  };

  timeTracking: {
    totalSeconds: number;
    totalHours: number;
    totalSessions: number;
  };

  currentTimer: {
    _id: string;
    status: string;
    totalSeconds: number;
    project?: {
      _id: string;
      name: string;
    };
    task?: {
      _id: string;
      title: string;
    };
  } | null;

  projects: {
    _id?: string;
    projectId?: string;
    name: string;
    status: string;
    deadline?: string;
    progress: number;
  }[];

  recentTasks: {
    _id: string;
    title: string;
    status: string;
    priority: string;
    dueDate?: string;
    project?: {
      _id: string;
      name: string;
    };
  }[];
}

interface EmployeeDashboardResponse {
  success: boolean;
  dashboard: EmployeeDashboardData;
}

@Injectable({
  providedIn: 'root'
})
export class EmployeeDashboardService {
  private http = inject(HttpClient);

  private apiUrl = 'http://localhost:5000/api/employee-dashboard';

  getEmployeeDashboard(): Observable<EmployeeDashboardResponse> {
    return this.http.get<EmployeeDashboardResponse>(
      this.apiUrl,
      { withCredentials: true }
    );
  }
}

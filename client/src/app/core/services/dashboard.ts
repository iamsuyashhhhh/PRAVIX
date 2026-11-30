
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AdminDashboardData {
  overview: {
    totalEmployees: number;
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
  };

  timeTracking: {
    totalHours: number;
    totalCost: number;
    totalSessions: number;
  };

  employeePerformance: {
    employeeName: string;
    employeeId?: string;
    department?: string;
    totalTasks: number;
    completedTasks: number;
    totalHours: number;
    totalCost: number;
    totalSessions: number;
  }[];

  projectCosts: {
    projectId: string;
    projectName: string;
    totalHours: number;
    totalCost: number;
    totalSessions: number;
  }[];

  projects: {
    projectId: string;
    name: string;
    status: string;
    deadline: string;
    progress: number;
  }[];
}

interface DashboardResponse {
  success: boolean;
  dashboard: AdminDashboardData;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5000/api/dashboard';

  getAdminDashboard(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(
      `${this.apiUrl}/admin`,
      { withCredentials: true }
    );
  }
}

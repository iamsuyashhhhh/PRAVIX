import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Project {
  _id: string;
  projectId: string;
  name: string;
  description?: string;
  startDate: string;
  deadline: string;
  assignedEmployees: any[];
  projectManager?: any;
  budget: number;
  status: 'planning' | 'active' | 'on-hold' | 'completed';
  progress: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectResponse {
  success: boolean;
  message?: string;
  project: Project;
}

export interface ProjectsResponse {
  success: boolean;
  projects: Project[];
}

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5000/api/projects';

  getProjects(): Observable<ProjectsResponse> {
    return this.http.get<ProjectsResponse>(this.apiUrl, {
      withCredentials: true
    });
  }

  getProjectById(id: string): Observable<ProjectResponse> {
    return this.http.get<ProjectResponse>(`${this.apiUrl}/${id}`, {
      withCredentials: true
    });
  }

  createProject(projectData: Partial<Project>): Observable<ProjectResponse> {
    return this.http.post<ProjectResponse>(this.apiUrl, projectData, {
      withCredentials: true
    });
  }

  updateProject(
    id: string,
    projectData: Partial<Project>
  ): Observable<ProjectResponse> {
    return this.http.put<ProjectResponse>(
      `${this.apiUrl}/${id}`,
      projectData,
      { withCredentials: true }
    );
  }

  assignEmployees(id: string, employeeIds: string[]): Observable<ProjectResponse> {
    return this.http.patch<ProjectResponse>(
      `${this.apiUrl}/${id}/assign`,
      { employeeIds },
      { withCredentials: true }
    );
  }

  removeEmployee(id: string, employeeId: string): Observable<ProjectResponse> {
    return this.http.patch<ProjectResponse>(
      `${this.apiUrl}/${id}/remove-employee`,
      { employeeId },
      { withCredentials: true }
    );
  }
}
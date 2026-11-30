
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface TaskItem {
  _id: string;
  taskId: string;
  title: string;
  description: string;
  project: {
    _id: string;
    projectId: string;
    name: string;
  };
  assignedTo: {
    _id: string;
    name: string;
    email: string;
    employeeId?: string;
  };
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  };
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  estimatedHours: number;
  completedAt: string | null;
  createdAt: string;
}

export interface TaskPayload {
  title: string;
  description: string;
  projectId: string;
  assignedTo?: string;
  priority: TaskPriority;
  dueDate: string | null;
  estimatedHours: number;
}

export interface TaskUpdatePayload {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string | null;
  estimatedHours: number;
}

interface TasksResponse {
  success: boolean;
  count: number;
  tasks: TaskItem[];
}

interface TaskResponse {
  success: boolean;
  message: string;
  task: TaskItem;
  projectProgress?: number;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5000/api/tasks';

  getTasks(): Observable<TasksResponse> {
    return this.http.get<TasksResponse>(this.apiUrl, {
      withCredentials: true
    });
  }

  createTask(payload: TaskPayload): Observable<TaskResponse> {
    return this.http.post<TaskResponse>(this.apiUrl, payload, {
      withCredentials: true
    });
  }

  updateTask(
    id: string,
    payload: TaskUpdatePayload
  ): Observable<TaskResponse> {
    return this.http.put<TaskResponse>(`${this.apiUrl}/${id}`, payload, {
      withCredentials: true
    });
  }

  updateTaskStatus(
    id: string,
    status: TaskStatus
  ): Observable<TaskResponse> {
    return this.http.patch<TaskResponse>(
      `${this.apiUrl}/${id}/status`,
      { status },
      { withCredentials: true }
    );
  }
}

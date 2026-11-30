
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Employee {
  _id: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  role: string;
  hourlyRate: number;
  isActive: boolean;
}

export interface EmployeesResponse {
  success: boolean;
  count: number;
  employees: Employee[];
}

export interface EmployeeResponse {
  success: boolean;
  message: string;
  employee: Employee;
}

export interface InvitationResponse {
  success: boolean;
  message: string;
  invitation: {
    name: string;
    email: string;
    department: string;
    expiresAt: string;
    invitationLink: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5000/api/employees';

  getEmployees(): Observable<EmployeesResponse> {
    return this.http.get<EmployeesResponse>(this.apiUrl, {
      withCredentials: true
    });
  }

  getEmployeeById(
    id: string
  ): Observable<{ success: boolean; employee: Employee }> {
    return this.http.get<{ success: boolean; employee: Employee }>(
      `${this.apiUrl}/${id}`,
      { withCredentials: true }
    );
  }

  inviteEmployee(data: {
    name: string;
    email: string;
    department: string;
  }): Observable<InvitationResponse> {
    return this.http.post<InvitationResponse>(
      `${this.apiUrl}/invite`,
      data,
      { withCredentials: true }
    );
  }

  updateEmployee(
    id: string,
    payload: { name: string; department: string }
  ): Observable<EmployeeResponse> {
    return this.http.put<EmployeeResponse>(
      `${this.apiUrl}/${id}`,
      payload,
      { withCredentials: true }
    );
  }

  toggleEmployeeStatus(
    id: string,
    isActive: boolean
  ): Observable<EmployeeResponse> {
    return this.http.patch<EmployeeResponse>(
      `${this.apiUrl}/${id}/status`,
      { isActive },
      { withCredentials: true }
    );
  }

  setHourlyRate(
    id: string,
    hourlyRate: number
  ): Observable<EmployeeResponse> {
    return this.http.patch<EmployeeResponse>(
      `${this.apiUrl}/${id}/hourly-rate`,
      { hourlyRate },
      { withCredentials: true }
    );
  }
}

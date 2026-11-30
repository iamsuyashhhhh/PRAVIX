import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Employee,
  EmployeeService
} from '../../../core/services/employee';

@Component({
  selector: 'app-admin-employees',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employees.html',
  styleUrl: './employees.scss'
})
export class Employees implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly cdr = inject(ChangeDetectorRef);

  employees: Employee[] = [];

  loading = true;
  submitting = false;

  searchTerm = '';
  selectedStatus = 'all';

  errorMessage = '';
  successMessage = '';
  invitationLink = '';

  modalMode: 'invite' | 'edit' | 'rate' | null = null;
  selectedEmployee: Employee | null = null;

  form = {
    name: '',
    email: '',
    department: '',
    hourlyRate: 0
  };

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;

    this.employeeService.getEmployees().subscribe({
      next: response => {
        this.employees = response.employees || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage =
          error.error?.message || 'Unable to load employees.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get filteredEmployees(): Employee[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.employees.filter(employee => {
      const matchesSearch =
        employee.name?.toLowerCase().includes(search) ||
        employee.email?.toLowerCase().includes(search) ||
        employee.employeeId?.toLowerCase().includes(search) ||
        employee.department?.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'all' ||
        (this.selectedStatus === 'active' && employee.isActive) ||
        (this.selectedStatus === 'inactive' && !employee.isActive);

      return matchesSearch && matchesStatus;
    });
  }

  get activeCount(): number {
    return this.employees.filter(employee => employee.isActive).length;
  }

  get inactiveCount(): number {
    return this.employees.filter(employee => !employee.isActive).length;
  }

  openInviteModal(): void {
    this.resetForm();
    this.clearMessages();
    this.modalMode = 'invite';
  }

  openEditModal(employee: Employee): void {
    this.selectedEmployee = employee;

    this.form.name = employee.name;
    this.form.department = employee.department || '';

    this.clearMessages();
    this.modalMode = 'edit';
  }

  openRateModal(employee: Employee): void {
    this.selectedEmployee = employee;
    this.form.hourlyRate = employee.hourlyRate || 0;

    this.clearMessages();
    this.modalMode = 'rate';
  }

  closeModal(): void {
    if (this.submitting) return;

    this.modalMode = null;
    this.selectedEmployee = null;
    this.resetForm();
    this.clearMessages();
  }

  resetForm(): void {
    this.form = {
      name: '',
      email: '',
      department: '',
      hourlyRate: 0
    };
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.invitationLink = '';
  }

  submitForm(): void {
    if (this.modalMode === 'invite') {
      this.inviteEmployee();
    } else if (this.modalMode === 'edit') {
      this.saveEmployee();
    } else if (this.modalMode === 'rate') {
      this.saveHourlyRate();
    }
  }

  // INVITE EMPLOYEE
  inviteEmployee(): void {
    const name = this.form.name.trim();
    const email = this.form.email.trim();
    const department = this.form.department.trim();

    if (!name || !email || !department) {
      this.errorMessage = 'Name, email and department are required.';
      return;
    }

    if (name.length < 2) {
      this.errorMessage = 'Employee name must contain at least 2 characters.';
      return;
    }

    this.submitting = true;
    this.clearMessages();

    this.employeeService.inviteEmployee({
      name,
      email,
      department
    }).subscribe({
      next: response => {
        this.submitting = false;

        this.invitationLink = response.invitation.invitationLink;
        this.successMessage = response.message;

        // Reload active employees.
        // Pending invitations are not employee accounts yet.
        this.loadEmployees();

        this.cdr.detectChanges();
      },
      error: error => {
        this.submitting = false;

        this.errorMessage =
          error.error?.message || 'Unable to invite employee.';

        this.cdr.detectChanges();
      }
    });
  }

  // EDIT EMPLOYEE
  saveEmployee(): void {
    if (!this.selectedEmployee) return;

    if (!this.form.name.trim() || !this.form.department.trim()) {
      this.errorMessage = 'Name and department are required.';
      return;
    }

    this.submitting = true;

    this.employeeService.updateEmployee(
      this.selectedEmployee._id,
      {
        name: this.form.name.trim(),
        department: this.form.department.trim()
      }
    ).subscribe({
      next: response => {
        this.submitting = false;
        this.successMessage = response.message;
        this.modalMode = null;

        this.loadEmployees();
        this.cdr.detectChanges();
      },
      error: error => {
        this.submitting = false;

        this.errorMessage =
          error.error?.message || 'Unable to update employee.';

        this.cdr.detectChanges();
      }
    });
  }

  // UPDATE HOURLY RATE
  saveHourlyRate(): void {
    if (!this.selectedEmployee) return;

    const rate = Number(this.form.hourlyRate);

    if (!Number.isFinite(rate) || rate < 0) {
      this.errorMessage = 'Enter a valid non-negative hourly rate.';
      return;
    }

    this.submitting = true;

    this.employeeService.setHourlyRate(
      this.selectedEmployee._id,
      rate
    ).subscribe({
      next: response => {
        this.submitting = false;
        this.successMessage = response.message;
        this.modalMode = null;

        this.loadEmployees();
        this.cdr.detectChanges();
      },
      error: error => {
        this.submitting = false;

        this.errorMessage =
          error.error?.message || 'Unable to update hourly rate.';

        this.cdr.detectChanges();
      }
    });
  }

  // ACTIVATE / DEACTIVATE EMPLOYEE
  toggleStatus(employee: Employee): void {
    const newStatus = !employee.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? 'activate' : 'deactivate'
      } ${employee.name}?`
    );

    if (!confirmed) return;

    this.employeeService.toggleEmployeeStatus(
      employee._id,
      newStatus
    ).subscribe({
      next: response => {
        this.successMessage = response.message;
        this.loadEmployees();
        this.cdr.detectChanges();
      },
      error: error => {
        this.errorMessage =
          error.error?.message || 'Unable to update employee status.';

        this.cdr.detectChanges();
      }
    });
  }

  // COPY INVITATION LINK
  copyInvitationLink(): void {
    if (!this.invitationLink) return;

    navigator.clipboard.writeText(this.invitationLink)
      .then(() => {
        this.successMessage = 'Invitation link copied.';
        this.cdr.detectChanges();
      })
      .catch(() => {
        this.errorMessage = 'Unable to copy invitation link.';
        this.cdr.detectChanges();
      });
  }
}

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router} from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../services/auth';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.scss'
})
export class AdminComponent implements OnInit {
  Math = Math;

  users: any[] = [];
  editingBalance: { [userId: number]: number } = {};
  errorMsg = '';
  successMsg = '';
  confirmDeleteId: number | null = null;

  private api = 'http://localhost:5029/api/admin';

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  loadUsers() {
    this.http.get<any[]>(`${this.api}/users`, { withCredentials: true }).subscribe({
      next: (users) => {
        this.users = [...users];
        this.users.forEach(u => this.editingBalance[u.id] = Math.floor(u.balance));
        this.cdr.detectChanges();
      },
      error: (e) => {
        console.error('error:', e);
        this.showError('Failed to load users.');
      }
    });
  }
  ngOnInit() {
    this.auth.me().subscribe({
      next: (u: any) => {
        if (u.role !== 'admin') this.router.navigate(['/game']);
        else this.loadUsers();
      },
      error: () => this.router.navigate(['/login'])
    });
  }

  setBalance(user: any) {
    const newBalance = this.editingBalance[user.id];
    if (newBalance === undefined || newBalance < 0) {
      this.showError('Invalid balance.');
      return;
    }
    this.http.put(`${this.api}/users/${user.id}/balance`, newBalance, {
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' }
    }).subscribe({
      next: () => {
        user.balance = newBalance;
        this.showSuccess(`Balance updated for ${user.username}.`);
      },
      error: (e) => this.showError(e.error ?? 'Failed to update balance.')
    });
  }

  confirmDelete(id: number) {
    this.confirmDeleteId = id;
  }

  cancelDelete() {
    this.confirmDeleteId = null;
  }

  deleteUser(id: number) {
    this.http.delete(`${this.api}/users/${id}`, { withCredentials: true }).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id !== id);
        this.confirmDeleteId = null;
        this.showSuccess('User deleted.');
      },
      error: (e) => this.showError(e.error ?? 'Failed to delete user.')
    });
  }

  viewCity(cityId: number) {
    this.router.navigate(['/city', cityId]);
  }

  logout() {
    this.auth.logout().subscribe(() => this.router.navigate(['/login']));
  }

  showError(msg: string) {
    this.errorMsg = msg; this.successMsg = '';
    setTimeout(() => this.errorMsg = '', 4000);
  }

  showSuccess(msg: string) {
    this.successMsg = msg; this.errorMsg = '';
    setTimeout(() => this.successMsg = '', 4000);
  }
}

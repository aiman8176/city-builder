import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { LeaderboardService } from '../../services/leaderboard';
import { DonationService } from '../../services/donation';
import { AuthService } from '../../services/auth';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './leaderboard.html',
  styleUrl: './leaderboard.scss'
})
export class LeaderboardComponent implements OnInit {
  Math = Math;

  entries: any[] | null = null;
  currentUser: any = null;
  donateTarget: any = null;
  donateAmount = 50;
  donateError = '';
  donateSuccess = '';

  constructor(
    private lb: LeaderboardService,
    private donation: DonationService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // Try to get data passed from game component before navigation
    const state = history.state as any;

    if (state?.entries && Array.isArray(state.entries) && state.entries.length > 0) {
      // Data already loaded before navigation — no flash
      this.entries = state.entries;
      this.auth.me().subscribe({
        next: (u: any) => this.currentUser = u,
        error: () => {}
      });
    } else {
      // Fallback: load both at once
      forkJoin({
        entries: this.lb.getLeaderboard(),
        user: this.auth.me()
      }).subscribe({
        next: ({ entries, user }) => {
          this.entries = entries;
          this.currentUser = user;
        },
        error: () => {
          // me() fails if not logged in — load leaderboard alone
          this.lb.getLeaderboard().subscribe(d => this.entries = d);
        }
      });
    }
  }

  openDonate(entry: any) {
    this.donateTarget = entry;
    this.donateAmount = 50;
    this.donateError = '';
    this.donateSuccess = '';
  }

  closeDonate() { this.donateTarget = null; }

  submitDonate() {
    if (!this.donateTarget) return;
    this.donateError = '';
    this.donation.donate(this.donateTarget.id, this.donateAmount).subscribe({
      next: () => {
        this.donateSuccess = `✅ Donated €${this.donateAmount.toLocaleString()} to ${this.donateTarget.owner}!`;
        this.donateTarget = null;
        this.lb.getLeaderboard().subscribe(d => this.entries = d);
        setTimeout(() => this.donateSuccess = '', 4000);
      },
      error: (e: any) => this.donateError = e.error ?? 'Donation failed.'
    });
  }

  getRank(i: number): string {
    if (i === 0) return '🥇';
    if (i === 1) return '🥈';
    if (i === 2) return '🥉';
    return `#${i + 1}`;
  }
}

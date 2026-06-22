import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LeaderboardService {
  private api = 'http://localhost:5029/api/leaderboard';
  constructor(private http: HttpClient) {}

  getLeaderboard(): Observable<any[]> {
    return this.http.get<any[]>(this.api, { withCredentials: true });
  }

  getCityByUser(userId: number): Observable<any> {
    return this.http.get(`${this.api}/city/${userId}`, { withCredentials: true });
  }
}

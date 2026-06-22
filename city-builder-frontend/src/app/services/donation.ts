import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DonationService {
  private api = 'http://localhost:5029/api/donation';
  constructor(private http: HttpClient) {}

  donate(receiverId: number, amount: number): Observable<any> {
    return this.http.post(this.api, { receiverId, amount }, { withCredentials: true });
  }
}

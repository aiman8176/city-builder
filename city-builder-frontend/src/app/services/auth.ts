import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = 'http://localhost:5029/api/auth';
  constructor(private http: HttpClient) {}

  register(username: string, password: string): Observable<any> {
    return this.http.post(`${this.api}/register`, { username, password }, {
      responseType: 'text'
    });
  }

  login(username: string, password: string): Observable<any> {
    return this.http.post<any>(`${this.api}/login`, { username, password }, {
      withCredentials: true
    });
  }

  logout(): Observable<any> {
    return this.http.post(`${this.api}/logout`, {}, {
      withCredentials: true,
      responseType: 'text'
    });
  }

  me(): Observable<any> {
    return this.http.get<any>(`${this.api}/me`, { withCredentials: true });
  }
}

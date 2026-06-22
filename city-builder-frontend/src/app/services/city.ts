import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CityService {
  private api = 'http://localhost:5029/api';
  constructor(private http: HttpClient) {}

  getMyCity(): Observable<any> {
    return this.http.get(`${this.api}/city`, { withCredentials: true });
  }
  updateBalance(balance: number): Observable<any> {
    return this.http.put(`${this.api}/city/balance`, balance, {
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  placeBuilding(buildingId: number, x: number, y: number): Observable<any> {
    return this.http.post(`${this.api}/city/place`, { buildingId, x, y }, { withCredentials: true });
  }
  removeBuilding(id: number): Observable<any> {
    return this.http.delete(`${this.api}/city/place/${id}`, { withCredentials: true });
  }
  terraform(x: number, y: number, terrainType: string): Observable<any> {
    return this.http.post(`${this.api}/city/terraform`, { x, y, terrainType }, { withCredentials: true });
  }
  getStats(): Observable<any> {
    return this.http.get(`${this.api}/city/stats`, { withCredentials: true });
  }
  getBuildings(): Observable<any> {
    return this.http.get(`${this.api}/building`, { withCredentials: true });
  }
}

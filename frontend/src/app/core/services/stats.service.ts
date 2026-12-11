import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { DashboardStats } from '../models';

/** Statistiques du tableau de bord administrateur. */
@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(apiUrl(API_PATHS.stats.dashboard));
  }
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { toHttpParams } from '../api/http-params';
import { Amende, AmendeFiltres, Page, PageParams } from '../models';

/** Amendes de retard. */
@Injectable({ providedIn: 'root' })
export class AmendeService {
  private readonly http = inject(HttpClient);

  list(filtres?: AmendeFiltres): Observable<Page<Amende>> {
    return this.http.get<Page<Amende>>(apiUrl(API_PATHS.amendes.liste), {
      params: toHttpParams(filtres),
    });
  }

  mesAmendes(filtres?: PageParams): Observable<Page<Amende>> {
    return this.http.get<Page<Amende>>(apiUrl(API_PATHS.amendes.moi), {
      params: toHttpParams(filtres),
    });
  }

  payer(idAmende: number): Observable<Amende> {
    return this.http.patch<Amende>(apiUrl(API_PATHS.amendes.payer, { id: idAmende }), {});
  }
}

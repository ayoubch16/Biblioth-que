import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { langueCourante } from '../i18n/langue.service';

/** Ajoute « Authorization: Bearer <token> » aux requêtes vers l'API (mock compris). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  const token = inject(AuthService).token();
  // Langue de l'interface : le backend renvoie ses messages d'erreur dans cette langue.
  const entetes: Record<string, string> = { 'Accept-Language': langueCourante() };
  if (token) entetes['Authorization'] = `Bearer ${token}`;
  return next(req.clone({ setHeaders: entetes }));
};

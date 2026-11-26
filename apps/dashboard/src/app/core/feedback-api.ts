import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { ApiMessage, ApiPin } from '@pin/shared';
import { Observable } from 'rxjs';
import { API_URL } from './config';

export type ManualStatus = 'OPEN' | 'RESOLVED';
export type NewTask = { title: string; description?: string; assigneeId?: string };

/** Veri okumak httpResource ile bileşenlerde; veri değiştirmek buradan. */
@Injectable({ providedIn: 'root' })
export class FeedbackApi {
  private readonly http = inject(HttpClient);

  reply(pinId: string, body: string): Observable<ApiMessage> {
    return this.http.post<ApiMessage>(`${API_URL}/pins/${pinId}/messages`, { body });
  }

  updateStatus(pinId: string, status: ManualStatus): Observable<ApiPin> {
    return this.http.patch<ApiPin>(`${API_URL}/pins/${pinId}/status`, { status });
  }

  createTask(pinId: string, task: NewTask): Observable<ApiPin> {
    return this.http.post<ApiPin>(`${API_URL}/pins/${pinId}/tasks`, task);
  }
}

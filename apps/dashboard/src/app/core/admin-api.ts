import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { ApiAdminProject, ApiAdminUser, ApiMyTask, Role, TaskStatus } from '@pin/shared';
import type { Observable } from 'rxjs';
import { API_URL } from './config';

export type ProjectForm = { name: string; siteUrl: string; githubRepo: string; jiraProjectKey: string };
export type UserForm = { name: string; email: string; role: Role; password: string };

/** Yönetim ekranı ve "Bana atanan işler" için veri değiştiren istekler. */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  createProject(form: ProjectForm): Observable<ApiAdminProject> {
    return this.http.post<ApiAdminProject>(`${API_URL}/projects`, form);
  }

  updateProject(projectId: string, form: ProjectForm): Observable<ApiAdminProject> {
    return this.http.patch<ApiAdminProject>(`${API_URL}/projects/${projectId}`, form);
  }

  setMembers(projectId: string, userIds: string[]): Observable<ApiAdminProject> {
    return this.http.put<ApiAdminProject>(`${API_URL}/projects/${projectId}/members`, { userIds });
  }

  createUser(form: UserForm): Observable<ApiAdminUser> {
    return this.http.post<ApiAdminUser>(`${API_URL}/users`, form);
  }

  updateTaskStatus(taskId: string, status: TaskStatus): Observable<ApiMyTask> {
    return this.http.patch<ApiMyTask>(`${API_URL}/tasks/${taskId}`, { status });
  }
}

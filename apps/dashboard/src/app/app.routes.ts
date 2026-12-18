import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth.guards';
import { AdminPage } from './features/admin/admin.page';
import { FeedbackPage } from './features/feedback/feedback.page';
import { LoginPage } from './features/login/login.page';
import { MyTasksPage } from './features/my-tasks/my-tasks.page';
import { NoProject } from './features/shell/no-project';
import { Shell } from './features/shell/shell';

export const routes: Routes = [
  { path: 'login', component: LoginPage, canActivate: [guestGuard], title: 'Giriş · Pin Feedback' },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', component: NoProject, title: 'Pin Feedback' },
      { path: 'projects/:projectId', component: FeedbackPage, title: 'Yorumlar · Pin Feedback' },
      { path: 'tasks', component: MyTasksPage, title: 'Bana atanan işler · Pin Feedback' },
      { path: 'admin', component: AdminPage, canActivate: [adminGuard], title: 'Yönetim · Pin Feedback' },
    ],
  },
  { path: '**', redirectTo: '' },
];

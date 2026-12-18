import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guards';
import { FeedbackPage } from './features/feedback/feedback.page';
import { LoginPage } from './features/login/login.page';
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
    ],
  },
  { path: '**', redirectTo: '' },
];

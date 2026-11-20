import type { ApiProject } from '@pin/shared';
import { api } from '../lib/api';
import { getSessionUser, login, logout } from '../lib/session';

export type ToggleMessage = { type: 'pf:toggle'; project: ApiProject };
type OverlayState = { active: boolean };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const loginView = $('login-view');
const mainView = $('main-view');
const loginForm = $<HTMLFormElement>('login-form');
const loginError = $('login-error');
const projectName = $('project-name');
const projectHint = $('project-hint');
const toggleButton = $<HTMLButtonElement>('toggle');
const toggleError = $('toggle-error');
const userName = $('user-name');

let currentProject: ApiProject | null = null;

const getActiveTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

const originOf = (url: string | undefined): string | null => {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
};

/** Madde 4: eklenti sadece kullanıcının projelerinden birinin sitesinde çalışır. */
const findProjectForTab = async (tabUrl: string | undefined): Promise<ApiProject | null> => {
  const tabOrigin = originOf(tabUrl);
  const result = await api<ApiProject[]>('/projects');
  if (!result.ok || !tabOrigin) return null;
  return result.data.find((project) => originOf(project.siteUrl) === tabOrigin) ?? null;
};

const readOverlayState = async (tabId: number): Promise<OverlayState> => {
  try {
    return await chrome.tabs.sendMessage<{ type: string }, OverlayState>(tabId, { type: 'pf:status' });
  } catch {
    return { active: false };
  }
};

const renderToggle = ({ active }: OverlayState) => {
  toggleButton.textContent = active ? 'Yorum modunu kapat' : 'Yorum modunu aç';
  toggleButton.className = active ? 'secondary' : 'primary';
};

const showLogin = () => {
  mainView.hidden = true;
  loginView.hidden = false;
  $<HTMLInputElement>('email').focus();
};

const showMain = async () => {
  const user = await getSessionUser();
  if (!user) return showLogin();

  loginView.hidden = true;
  mainView.hidden = false;
  userName.textContent = user.name;

  const tab = await getActiveTab();
  currentProject = await findProjectForTab(tab?.url);
  if (!currentProject) {
    // Oturum bu sırada düşmüş olabilir (token süresi doldu).
    if (!(await getSessionUser())) return showLogin();
    projectName.textContent = 'Bu site projelerinde yok';
    projectHint.textContent = 'Yorum yapmak için projene ait sitede olmalısın.';
    toggleButton.disabled = true;
    return;
  }

  projectName.textContent = currentProject.name;
  projectHint.textContent = currentProject.siteUrl;
  toggleButton.disabled = false;
  if (tab?.id !== undefined) renderToggle(await readOverlayState(tab.id));
};

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.textContent = '';
  const error = await login($<HTMLInputElement>('email').value, $<HTMLInputElement>('password').value);
  if (error) {
    loginError.textContent = error;
    return;
  }
  await showMain();
});

toggleButton.addEventListener('click', async () => {
  toggleError.textContent = '';
  const tab = await getActiveTab();
  if (tab?.id === undefined || !currentProject) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    const state = await chrome.tabs.sendMessage<ToggleMessage, OverlayState>(tab.id, {
      type: 'pf:toggle',
      project: currentProject,
    });
    renderToggle(state);
    if (state.active) window.close();
  } catch {
    toggleError.textContent = 'Bu sayfada çalışamıyor.';
  }
});

$('logout').addEventListener('click', async () => {
  await logout();
  showLogin();
});

void showMain();

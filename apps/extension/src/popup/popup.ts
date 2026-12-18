import type { ApiPin, ApiProject, PinStatus } from '@pin/shared';
import { api } from '../lib/api';
import { getSessionUser, login, logout } from '../lib/session';

export type ToggleMessage = { type: 'pf:toggle'; project: ApiProject };
type OverlayState = { active: boolean };
type Tone = 'terra' | 'green' | 'steel' | 'graphite' | 'ghost';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const loginView = $('login-view');
const mainView = $('main-view');
const loginForm = $<HTMLFormElement>('login-form');
const loginError = $('login-error');
const stagePins = $('stage-pins');
const domain = $('domain');
const legend = $('legend');
const toggleButton = $<HTMLButtonElement>('toggle');
const toggleLabel = $('toggle-label');
const toggleError = $('toggle-error');
const userName = $('user-name');

let currentProject: ApiProject | null = null;

/** Sitedeki pinlerle aynı renk dili: toprak = açık, yeşil = AI/önizleme, mavi = PR, gri = task. */
const TONES: Record<PinStatus, Tone> = {
  OPEN: 'terra',
  AI_WORKING: 'green',
  PREVIEW_READY: 'green',
  APPROVED: 'steel',
  PR_OPEN: 'steel',
  WAITING_DEPLOY: 'steel',
  TASK_CREATED: 'graphite',
  RESOLVED: 'green',
};

/** Çizimde pinlerin durabileceği yerler (sayfa parçalarının köşeleri). En fazla bu kadar pin çizilir. */
const SLOTS = [
  { left: 150, top: 22 },
  { left: 278, top: 56 },
  { left: 62, top: 74 },
  { left: 118, top: 44 },
  { left: 214, top: 10 },
  { left: 34, top: 8 },
];

const LOGO = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="2" width="9" height="9" rx="1.5" fill="#fff" />
  <rect x="13" y="2" width="9" height="9" rx="1.5" fill="#fff" opacity="0.6" />
  <rect x="2" y="13" width="9" height="9" rx="1.5" fill="#fff" opacity="0.6" />
  <rect x="13.75" y="13.75" width="7.5" height="7.5" rx="1.25" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 1.6" />
</svg>`;

const makePin = (size: 'sm' | 'md' | 'lg', tone: Tone, label: string, delayMs = 0): HTMLSpanElement => {
  const pin = document.createElement('span');
  pin.className = `pin ${size}`;
  pin.dataset.tone = tone;
  pin.textContent = label;
  pin.style.animationDelay = `${delayMs}ms`;
  return pin;
};

const place = (pin: HTMLElement, slot: { left: number; top: number }) => {
  pin.style.left = `${slot.left}px`;
  pin.style.top = `${slot.top}px`;
  return pin;
};

/** Giriş ekranı: süs pinleri ve ortada logolu büyük pin. */
const drawWelcomeStage = () => {
  const hero = makePin('lg', 'green', '');
  hero.classList.add('hero');
  hero.innerHTML = LOGO;
  stagePins.replaceChildren(
    place(makePin('sm', 'terra', '1', 120), { left: 178, top: 12 }),
    place(makePin('sm', 'steel', '2', 200), { left: 286, top: 66 }),
    place(makePin('sm', 'green', '3', 280), { left: 66, top: 78 }),
    hero,
  );
};

/** Giriş sonrası: bu sayfadaki gerçek pinler, numaraları ve durum renkleriyle. */
const drawPageStage = (pins: ApiPin[]) => {
  if (!pins.length) {
    stagePins.replaceChildren(place(makePin('md', 'ghost', '+'), { left: 146, top: 40 }));
    return;
  }
  stagePins.replaceChildren(
    ...pins.slice(0, SLOTS.length).map((pin, index) =>
      place(makePin('md', TONES[pin.status], String(pin.number), index * 70), SLOTS[index]!),
    ),
  );
};

const legendItem = (count: number, tone: Tone, text: string) => {
  const item = document.createElement('span');
  item.className = 'legend-item';
  const label = document.createElement('b');
  label.textContent = text;
  item.append(makePin('sm', tone, String(count)), label);
  return item;
};

const drawLegend = (pins: ApiPin[]) => {
  const waiting = pins.filter((pin) => pin.status === 'PREVIEW_READY').length;
  if (!pins.length) {
    legend.textContent = 'Bu sayfada açık yorum yok.';
    return;
  }
  legend.replaceChildren(legendItem(pins.length, 'terra', 'açık yorum'));
  if (waiting) legend.append(legendItem(waiting, 'green', 'önizleme hazır'));
};

const getActiveTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

const urlOf = (value: string | undefined): URL | null => {
  try {
    const url = value ? new URL(value) : null;
    return url && /^https?:$/.test(url.protocol) ? url : null;
  } catch {
    return null;
  }
};

/** Madde 4: eklenti sadece kullanıcının projelerinden birinin sitesinde çalışır. */
const findProjectForTab = async (tabUrl: URL | null): Promise<ApiProject | null> => {
  const result = await api<ApiProject[]>('/projects');
  if (!result.ok || !tabUrl) return null;
  return result.data.find((project) => urlOf(project.siteUrl)?.origin === tabUrl.origin) ?? null;
};

const readOverlayState = async (tabId: number): Promise<OverlayState> => {
  try {
    return await chrome.tabs.sendMessage<{ type: string }, OverlayState>(tabId, { type: 'pf:status' });
  } catch {
    return { active: false };
  }
};

const renderToggle = ({ active }: OverlayState) => {
  toggleLabel.textContent = active ? 'Pin modunu kapat' : 'Pin bırak';
  toggleButton.classList.toggle('is-active', active);
};

const showLogin = async () => {
  mainView.hidden = true;
  loginView.hidden = false;
  const tabUrl = urlOf((await getActiveTab())?.url);
  domain.textContent = tabUrl?.host ?? '';
  drawWelcomeStage();
  $<HTMLInputElement>('email').focus();
};

const showMain = async () => {
  const user = await getSessionUser();
  if (!user) return showLogin();

  loginView.hidden = true;
  mainView.hidden = false;
  userName.textContent = user.name;

  const tab = await getActiveTab();
  const tabUrl = urlOf(tab?.url);
  currentProject = await findProjectForTab(tabUrl);

  if (!currentProject) {
    // Oturum bu sırada düşmüş olabilir (token süresi doldu).
    if (!(await getSessionUser())) return showLogin();
    domain.textContent = tabUrl?.host ?? 'Bu sayfa';
    stagePins.replaceChildren(place(makePin('md', 'ghost', '?'), { left: 146, top: 40 }));
    legend.textContent = 'Bu site projelerinden birine bağlı değil.';
    toggleButton.disabled = true;
    return;
  }

  domain.textContent = `${currentProject.name} · ${tabUrl?.host ?? ''}`;
  toggleButton.disabled = false;

  const pins = await api<ApiPin[]>(
    `/projects/${currentProject.id}/pins?pageUrl=${encodeURIComponent(tabUrl?.href ?? '')}`,
  );
  const openPins = pins.ok ? pins.data : [];
  drawPageStage(openPins);
  drawLegend(openPins);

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
  await showLogin();
});

void showMain();
